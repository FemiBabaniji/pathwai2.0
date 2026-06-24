import { describe, expect, it } from "vitest";
import {
  buildAcceleratorObjectProjectionRecord,
  buildAcceleratorPortalObjectCandidate,
  buildAcceleratorPortalObjectEvent,
  buildAcceleratorSourceEvent,
} from "@/lib/accelerator/object-system";
import {
  createAcceleratorTemporalActivities,
  type AcceleratorSourceEventIngestionTemporalInput,
} from "@/lib/accelerator/orchestration";
import {
  buildMemberIntakeWidgetProjectionKey,
  buildMemberIntakeWidgetProjectionOutputRef,
} from "@/lib/accelerator/app-runtime/member-intake-widget-projections";
import { materializeMemberIntakeWidgetRequirementProjections } from "@/lib/accelerator/orchestration/temporal/member-intake-widget-projection-activity";
import { createInMemoryAcceleratorStateEngineStore } from "@/lib/accelerator/state-engine";

const sourceInput: AcceleratorSourceEventIngestionTemporalInput = {
  tenantId: "tenant-1",
  portalId: "portal-1",
  releaseId: "release-1",
  sourceKind: "portal_form",
  objectClass: "member",
  externalId: "member-intake-source-1",
  rawPayloadRef: null,
  normalizedPayload: {
    email: "founder@example.com",
    name: "Founder Example",
  },
  businessFunctionIds: ["function.member.compute_readiness"],
  inputHash: "source-input-hash",
  actorId: "member-1",
  occurredAt: "2026-05-16T12:00:00.000Z",
};

describe("accelerator member intake Temporal completion", () => {
  it("requires active attempt ownership and projection lineage for every expected source event", async () => {
    const stateEngineStore = createInMemoryAcceleratorStateEngineStore();
    const activities = createAcceleratorTemporalActivities({
      db: null,
      localHarness: true,
      stateEngineStore,
      now: () => "2026-05-16T12:00:00.000Z",
    });
    await stateEngineStore.recordPortalMemberSetupSession({
      schema: "accelerator.portal_member_setup_session_record",
      version: 1,
      setupSessionId: "setup-1",
      tenantId: "tenant-1",
      portalId: "portal-1",
      releaseId: "release-1",
      appId: "app-1",
      targetUserId: "member-1",
      intakePlanId: "plan-1",
      questionnaireId: "questionnaire-1",
      status: "waiting_for_answers",
      createdAt: "2026-05-16T12:00:00.000Z",
    });
    await stateEngineStore.recordPortalMemberIntakeRequest({
      schema: "accelerator.portal_member_intake_request_record",
      version: 1,
      intakeRequestId: "request-1",
      setupSessionId: "setup-1",
      tenantId: "tenant-1",
      portalId: "portal-1",
      releaseId: "release-1",
      appId: "app-1",
      targetUserId: "member-1",
      intakePlanId: "plan-1",
      questionnaireId: "questionnaire-1",
      questionnaireSlug: "questionnaire",
      blockStringHash: "block-hash",
      requestBlockIds: ["block-1", "block-2"],
      contractIds: ["contract-1", "contract-2"],
      sourceMappingIds: ["mapping-1", "mapping-2"],
      activeSubmissionId: "attempt-new",
      status: "submitting",
      createdAt: "2026-05-16T12:00:00.000Z",
    });

    const staleInput = { ...sourceInput, sourceIntake: memberSourceIntake("attempt-old") };
    const context = await activities.load_state_engine_runtime_context(staleInput);
    const sourceEvent = await activities.ingest_portal_source_event(context, staleInput);
    const object = await activities.advance_portal_object_state(context, sourceEvent.sourceEventId, staleInput);
    await activities.run_portal_business_functions(context, sourceEvent.sourceEventId, object.objectId, staleInput);
    const projection = await activities.materialize_projection_outbox(
      context,
      staleInput,
      sourceEvent.sourceEventId,
      object.objectId,
    );
    const snapshot = await activities.read_runtime_snapshot(context);
    await stateEngineStore.recordPortalMemberIntakeSubmission(memberSubmission("attempt-old", [sourceEvent.sourceEventId]));
    await activities.write_metric_snapshot(context, staleInput, projection, snapshot);
    await expectSetupStatus(stateEngineStore, "waiting_for_answers");

    const secondSourceEvent = buildAcceleratorSourceEvent({
      sourceKind: "portal_form",
      tenantId: "tenant-1",
      portalId: "portal-1",
      externalId: "member-intake-source-2",
      normalizedPayload: { email: "founder@example.com", name: "Founder Example" },
      sourceEventId: "source_event_second",
    });
    await stateEngineStore.recordSourceEvent(secondSourceEvent);
    await stateEngineStore.recordPortalMemberIntakeSubmission(memberSubmission("attempt-new", [
      sourceEvent.sourceEventId,
      secondSourceEvent.sourceEventId,
    ]));
    const activeInput = { ...sourceInput, sourceIntake: memberSourceIntake("attempt-new") };
    await activities.write_metric_snapshot(context, activeInput, projection, snapshot);
    await expectRequestStatus(stateEngineStore, "submitting");

    const secondObject = buildAcceleratorPortalObjectCandidate({ sourceEvent: secondSourceEvent, objectClass: "member" });
    await stateEngineStore.recordPortalObject(secondObject);
    await stateEngineStore.recordPortalObjectEvent(buildAcceleratorPortalObjectEvent({
      eventType: "instantiated",
      nextObject: secondObject,
      sourceEventId: secondSourceEvent.sourceEventId,
      releaseId: "release-1",
    }));
    await stateEngineStore.recordObjectProjection(buildAcceleratorObjectProjectionRecord({
      channel: "object_projection.widget",
      tenantId: "tenant-1",
      portalId: "portal-1",
      sourceEventId: secondSourceEvent.sourceEventId,
      objectId: secondObject.objectId,
      primitiveRunId: "primitive-failed",
      releaseId: "release-1",
      status: "failed",
      outputRef: buildMemberIntakeWidgetProjectionOutputRef(widgetKey(secondSourceEvent.sourceEventId, "profile")),
    }));
    await activities.write_metric_snapshot(context, activeInput, projection, snapshot);
    await expectRequestStatus(stateEngineStore, "submitting");

    await stateEngineStore.recordObjectProjection(buildAcceleratorObjectProjectionRecord({
      channel: "object_projection.widget",
      tenantId: "tenant-1",
      portalId: "portal-1",
      sourceEventId: secondSourceEvent.sourceEventId,
      objectId: secondObject.objectId,
      primitiveRunId: "primitive-second",
      releaseId: "release-1",
      status: "succeeded",
      outputRef: buildMemberIntakeWidgetProjectionOutputRef(widgetKey(secondSourceEvent.sourceEventId, "profile")),
    }));
    await activities.write_metric_snapshot(context, activeInput, projection, snapshot);
    await expectRequestStatus(stateEngineStore, "submitting");

    await stateEngineStore.recordObjectProjection(buildAcceleratorObjectProjectionRecord({
      channel: "object_projection.widget",
      tenantId: "tenant-1",
      portalId: "portal-1",
      sourceEventId: secondSourceEvent.sourceEventId,
      objectId: secondObject.objectId,
      primitiveRunId: "primitive-second",
      releaseId: "release-1",
      status: "succeeded",
      outputRef: buildMemberIntakeWidgetProjectionOutputRef(widgetKey(secondSourceEvent.sourceEventId, "sidebar")),
    }));
    await activities.write_metric_snapshot(context, activeInput, projection, snapshot);
    await expectSetupStatus(stateEngineStore, "ready");
  });

  it("writes member widget projections when the lineage projection was materialized by another workflow", async () => {
    const stateEngineStore = createInMemoryAcceleratorStateEngineStore();
    await stateEngineStore.recordObjectProjection(buildAcceleratorObjectProjectionRecord({
      channel: "object_projection.widget",
      tenantId: "tenant-1",
      portalId: "portal-1",
      sourceEventId: "source-event-concurrent",
      objectId: "object-1",
      primitiveRunId: "primitive-1",
      releaseId: "release-1",
      status: "succeeded",
      outputRef: "widget://existing/object-1",
    }));
    const projections = await materializeMemberIntakeWidgetRequirementProjections({
      context: {
        schema: "accelerator.temporal.source_event_runtime_context",
        version: 1,
        workflowId: "workflow-1",
        workflowRunId: null,
        workflowRunRecordId: "workflow-record-1",
        inputHash: "hash",
        stateEngineContext: { tenantId: "tenant-1", portalId: "portal-1", releaseId: "release-1", surface: "worker" } as never,
      },
      input: { ...sourceInput, sourceIntake: memberSourceIntake("attempt-new") },
      materializedAt: "2026-05-16T12:00:00.000Z",
      objectId: "object-1",
      projections: [],
      sourceEventId: "source-event-concurrent",
      stateEngineStore,
    });
    expect(projections.map((projection) => projection.outputRef)).toEqual(expect.arrayContaining([
      buildMemberIntakeWidgetProjectionOutputRef(widgetKey("source-event-concurrent", "profile")),
      buildMemberIntakeWidgetProjectionOutputRef(widgetKey("source-event-concurrent", "sidebar")),
    ]));
  });

  it("reopens the active member intake attempt when a real Temporal workflow fails after start", async () => {
    const stateEngineStore = createInMemoryAcceleratorStateEngineStore();
    const activities = createAcceleratorTemporalActivities({
      db: null,
      localHarness: true,
      stateEngineStore,
      now: () => "2026-05-16T12:00:00.000Z",
    });
    await stateEngineStore.recordPortalMemberSetupSession({
      schema: "accelerator.portal_member_setup_session_record",
      version: 1,
      setupSessionId: "setup-1",
      tenantId: "tenant-1",
      portalId: "portal-1",
      releaseId: "release-1",
      appId: "app-1",
      targetUserId: "member-1",
      intakePlanId: "plan-1",
      questionnaireId: "questionnaire-1",
      status: "waiting_for_answers",
      createdAt: "2026-05-16T12:00:00.000Z",
    });
    await stateEngineStore.recordPortalMemberIntakeRequest({
      schema: "accelerator.portal_member_intake_request_record",
      version: 1,
      intakeRequestId: "request-1",
      setupSessionId: "setup-1",
      tenantId: "tenant-1",
      portalId: "portal-1",
      releaseId: "release-1",
      appId: "app-1",
      targetUserId: "member-1",
      intakePlanId: "plan-1",
      questionnaireId: "questionnaire-1",
      questionnaireSlug: "questionnaire",
      blockStringHash: "block-hash",
      requestBlockIds: ["block-1"],
      contractIds: ["contract-1"],
      sourceMappingIds: ["mapping-1"],
      activeSubmissionId: "attempt-new",
      status: "submitting",
      createdAt: "2026-05-16T12:00:00.000Z",
    });

    await expect(activities.mark_member_intake_workflow_failed({
      ...sourceInput,
      sourceIntake: memberSourceIntake("attempt-old"),
    })).resolves.toMatchObject({ status: "stale_attempt" });
    await expectRequestStatus(stateEngineStore, "submitting");
    await expect(activities.mark_member_intake_workflow_failed({
      ...sourceInput,
      sourceIntake: memberSourceIntake("attempt-new"),
    })).resolves.toMatchObject({ status: "reopened" });
    const [request] = await stateEngineStore.listPortalMemberIntakeRequests({
      tenantId: "tenant-1",
      portalId: "portal-1",
      releaseId: "release-1",
    });
    expect(request).toMatchObject({ activeSubmissionId: null, status: "open" });
  });
});

function memberSourceIntake(intakeSubmissionId: string) {
  return {
    actor: "registered_member" as const,
    blockStringHash: "block-hash",
    contractId: "contract-1",
    intakeRequestId: "request-1",
    intakeSubmissionId,
    memberEmail: "member@example.com",
    memberUserId: "member-1",
    questionnaireId: "questionnaire-1",
    requestBlockId: "block-1",
    sourceIntakePlanId: "plan-1",
    sourceMappingId: "mapping-1",
    submittedAt: "2026-05-16T12:00:00.000Z",
    submissionId: intakeSubmissionId,
    widgetRequirements: [widgetRequirement("profile"), widgetRequirement("sidebar")],
  };
}

function memberSubmission(intakeSubmissionId: string, sourceEventIds: readonly string[]) {
  return {
    schema: "accelerator.portal_member_intake_submission_record" as const,
    version: 1 as const,
    intakeSubmissionId,
    intakeRequestId: "request-1",
    tenantId: "tenant-1",
    portalId: "portal-1",
    releaseId: "release-1",
    appId: "app-1",
    targetUserId: "member-1",
    sourceEventIds,
    widgetProjectionKeys: sourceEventIds.flatMap((sourceEventId) => [
      widgetKey(sourceEventId, "profile"),
      widgetKey(sourceEventId, "sidebar"),
    ]),
    workflowIds: sourceEventIds.map((sourceEventId) => `workflow-${sourceEventId}`),
    submittedAt: "2026-05-16T12:00:00.000Z",
  };
}

function widgetRequirement(kind: "profile" | "sidebar") {
  return {
    blockId: `block-widget-${kind}`,
    instanceId: `widget-instance-${kind}`,
    mappingId: "mapping-1",
    projectionPrimitiveId: `projection-widget-${kind}`,
    sourceKind: "portal_form",
    widgetId: kind === "profile" ? "profile_summary" : "sidebar_summary",
  };
}

function widgetKey(sourceEventId: string, kind: "profile" | "sidebar") {
  return buildMemberIntakeWidgetProjectionKey({ requirement: widgetRequirement(kind), sourceEventId });
}

async function expectSetupStatus(
  stateEngineStore: ReturnType<typeof createInMemoryAcceleratorStateEngineStore>,
  status: string,
) {
  const sessions = await stateEngineStore.listPortalMemberSetupSessions({
    tenantId: "tenant-1",
    portalId: "portal-1",
    releaseId: "release-1",
  });
  expect(sessions[0]?.status).toBe(status);
}

async function expectRequestStatus(
  stateEngineStore: ReturnType<typeof createInMemoryAcceleratorStateEngineStore>,
  status: string,
) {
  const requests = await stateEngineStore.listPortalMemberIntakeRequests({
    tenantId: "tenant-1",
    portalId: "portal-1",
    releaseId: "release-1",
  });
  expect(requests[0]?.status).toBe(status);
}
