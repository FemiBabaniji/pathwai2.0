import { describe, expect, it } from "vitest";
import {
  buildAcceleratorObjectProjectionRecord,
  buildAcceleratorPortalObjectCandidate,
  buildAcceleratorPortalObjectEvent,
  buildAcceleratorSourceEvent,
} from "@/lib/accelerator/object-system";
import { readGeneratedMemberPortalRuntimeState } from "@/lib/accelerator/app-runtime/member-portal-runtime-state";
import {
  createInMemoryAcceleratorStateEngineStore,
  type AcceleratorTenantPortalAppRuntime,
} from "@/lib/accelerator/state-engine";
import {
  buildMemberIntakeWidgetProjectionKey,
  buildMemberIntakeWidgetProjectionOutputRef,
} from "@/lib/accelerator/app-runtime/member-intake-widget-projections";

describe("generated member portal runtime state", () => {
  it("cascades open, submitting, and ready from durable intake lineage", async () => {
    const stateEngineStore = createInMemoryAcceleratorStateEngineStore();
    const portalApp = testPortalApp();

    await expect(readState(portalApp, stateEngineStore)).resolves.toMatchObject({
      status: "missing_request",
    });

    await stateEngineStore.recordPortalMemberSetupSession(memberSetupSession());
    await stateEngineStore.recordPortalMemberIntakeRequest(memberRequest("open"));
    await expect(readState(portalApp, stateEngineStore)).resolves.toMatchObject({
      status: "waiting_for_answers",
    });

    const sourceEvent = buildAcceleratorSourceEvent({
      sourceEventId: "source_event_member_1",
      sourceKind: "portal_form",
      tenantId: "tenant-1",
      portalId: "portal-1",
      externalId: "member-intake-1",
      normalizedPayload: { bio: "Founder building intake infrastructure.", name: "Ada Founder" },
    });
    await stateEngineStore.recordSourceEvent(sourceEvent);
    await stateEngineStore.recordPortalMemberIntakeRequest(memberRequest("submitting", "submission-1"));
    await stateEngineStore.recordPortalMemberIntakeSubmission(memberSubmission([sourceEvent.sourceEventId]));
    await expect(readState(portalApp, stateEngineStore)).resolves.toMatchObject({
      capturedCount: 1,
      status: "submitting",
    });

    const object = buildAcceleratorPortalObjectCandidate({
      sourceEvent,
      objectClass: "member",
      canonicalFields: sourceEvent.normalizedPayload,
    });
    await stateEngineStore.recordPortalObject(object);
    await stateEngineStore.recordPortalObjectEvent(buildAcceleratorPortalObjectEvent({
      eventType: "instantiated",
      nextObject: object,
      releaseId: "release-1",
      sourceEventId: sourceEvent.sourceEventId,
    }));
    await stateEngineStore.recordObjectProjection(buildAcceleratorObjectProjectionRecord({
      channel: "object_projection.widget",
      tenantId: "tenant-1",
      portalId: "portal-1",
      sourceEventId: sourceEvent.sourceEventId,
      objectId: object.objectId,
      primitiveRunId: "primitive-1",
      releaseId: "release-1",
      status: "succeeded",
      outputRef: buildMemberIntakeWidgetProjectionOutputRef(widgetKey(sourceEvent.sourceEventId, "profile")),
    }));
    await stateEngineStore.recordPortalMemberIntakeRequest(memberRequest("submitted", "submission-1"));
    await expect(readState(portalApp, stateEngineStore)).resolves.toMatchObject({ status: "submitting" });

    await stateEngineStore.recordObjectProjection(buildAcceleratorObjectProjectionRecord({
      channel: "object_projection.widget",
      tenantId: "tenant-1",
      portalId: "portal-1",
      sourceEventId: sourceEvent.sourceEventId,
      objectId: object.objectId,
      primitiveRunId: "primitive-2",
      releaseId: "release-1",
      status: "succeeded",
      outputRef: buildMemberIntakeWidgetProjectionOutputRef(widgetKey(sourceEvent.sourceEventId, "sidebar")),
    }));

    await expect(readState(portalApp, stateEngineStore)).resolves.toMatchObject({
      fields: { bio: "Founder building intake infrastructure.", name: "Ada Founder" },
      projectedWidgets: expect.arrayContaining([
        expect.objectContaining({ outputRef: buildMemberIntakeWidgetProjectionOutputRef(widgetKey(sourceEvent.sourceEventId, "profile")) }),
        expect.objectContaining({ outputRef: buildMemberIntakeWidgetProjectionOutputRef(widgetKey(sourceEvent.sourceEventId, "sidebar")) }),
      ]),
      projections: expect.arrayContaining([expect.objectContaining({ status: "succeeded" })]),
      status: "ready",
    });
  });

  it("loads submitted source events through the exact portal release scope", async () => {
    const stateEngineStore = createInMemoryAcceleratorStateEngineStore();
    const sourceEvent = buildAcceleratorSourceEvent({
      sourceEventId: "source_event_member_1",
      sourceKind: "portal_form",
      tenantId: "tenant-1",
      portalId: "portal-1",
      externalId: "member-intake-1",
      normalizedPayload: { name: "Scoped Founder" },
    });
    const scopes: unknown[] = [];
    await stateEngineStore.recordPortalMemberIntakeRequest(memberRequest("submitted", "submission-1"));
    await stateEngineStore.recordPortalMemberIntakeSubmission(memberSubmission([sourceEvent.sourceEventId]));
    await stateEngineStore.recordSourceEvent(sourceEvent);

    const scopedStore = {
      ...stateEngineStore,
      readSourceEvent: (sourceEventId: string, scope?: unknown) => {
        scopes.push(scope);
        return stateEngineStore.readSourceEvent(sourceEventId, scope as never);
      },
    };

    await readGeneratedMemberPortalRuntimeState({
      portalApp: testPortalApp(),
      stateEngineStore: scopedStore,
      userId: "member-1",
    });

    expect(scopes).toEqual([{
      tenantId: "tenant-1",
      portalId: "portal-1",
      releaseId: "release-1",
    }]);
  });
});

function readState(
  portalApp: AcceleratorTenantPortalAppRuntime,
  stateEngineStore: ReturnType<typeof createInMemoryAcceleratorStateEngineStore>,
) {
  return readGeneratedMemberPortalRuntimeState({ portalApp, stateEngineStore, userId: "member-1" });
}

function testPortalApp() {
  return {
    tenantId: "tenant-1",
    blueprintReleaseId: "release-1",
    hierarchy: { portalId: "portal-1" },
    memberSetup: {
      sourceIntake: {
        intakePlanId: "plan-1",
        plan: { widgetDataRequirements: [widgetRequirement("profile"), widgetRequirement("sidebar")] },
        sourceMappingIds: ["mapping-1"],
      },
    },
  } as unknown as AcceleratorTenantPortalAppRuntime;
}

function memberSetupSession() {
  return {
    schema: "accelerator.portal_member_setup_session_record" as const,
    version: 1 as const,
    setupSessionId: "setup-1",
    tenantId: "tenant-1",
    portalId: "portal-1",
    releaseId: "release-1",
    appId: "app-1",
    targetUserId: "member-1",
    intakePlanId: "plan-1",
    questionnaireId: "questionnaire-1",
    status: "waiting_for_answers" as const,
    createdAt: "2026-05-16T12:00:00.000Z",
  };
}

function memberRequest(status: "open" | "submitting" | "submitted", activeSubmissionId: string | null = null) {
  return {
    schema: "accelerator.portal_member_intake_request_record" as const,
    version: 1 as const,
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
    activeSubmissionId,
    status,
    createdAt: "2026-05-16T12:00:00.000Z",
  };
}

function memberSubmission(sourceEventIds: readonly string[]) {
  return {
    schema: "accelerator.portal_member_intake_submission_record" as const,
    version: 1 as const,
    intakeSubmissionId: "submission-1",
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
    workflowIds: ["workflow-1"],
    submittedAt: "2026-05-16T12:00:00.000Z",
  };
}

function widgetRequirement(kind: "profile" | "sidebar") {
  return {
    blockId: `block-${kind}`,
    consumesObjectFields: kind === "profile" ? ["name", "bio"] : ["bio"],
    dataMappingPaths: [],
    instanceId: `instance-${kind}`,
    mappingId: "mapping-1",
    mappingMode: "direct",
    projectionPrimitiveId: `projection-${kind}`,
    questionBlockContracts: [],
    questionContracts: [],
    questionGroupContracts: [],
    runtimeContractHash: null,
    runtimeFieldPaths: [],
    runtimeKind: `${kind}_read_model`,
    sourceKind: "portal_form",
    widgetId: kind === "profile" ? "profile_summary" : "sidebar_summary",
  };
}

function widgetKey(sourceEventId: string, kind: "profile" | "sidebar") {
  return buildMemberIntakeWidgetProjectionKey({ requirement: widgetRequirement(kind), sourceEventId });
}
