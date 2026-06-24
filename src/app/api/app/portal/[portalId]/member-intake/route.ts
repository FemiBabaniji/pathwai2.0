import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/requireAuth";
import { buildTenantPortalAppEntrypoint, ensureCommunitySelfServePortalAccess, resolveTenantPortalAppSession } from "@/lib/accelerator/app-runtime";
import {
  buildDurableMemberIntakeSubmissionId,
  buildMemberIntakeSourceEventMetadata,
  buildMemberIntakeSourceEventPayload,
  buildMemberIntakeSubmissionWidgetProjectionKeys,
  buildMemberIntakeSubmissionId,
  verifyRequestedMemberIntakeContracts,
} from "@/lib/accelerator/app-runtime/member-intake-submission-helpers";
import type { AcceleratorPortalObjectClass, AcceleratorSourceKind } from "@/lib/accelerator/object-system";
import { buildAcceleratorSourceEvent } from "@/lib/accelerator/object-system";
import {
  buildAcceleratorSourceEventIngestionTemporalPlan,
  type AcceleratorSourceEventIngestionTemporalInput,
} from "@/lib/accelerator/orchestration/temporal/source-event-workflow-contracts";
import { getAcceleratorTemporalClient } from "@/lib/accelerator/orchestration/temporal/client";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import { createSupabaseAcceleratorStateEngineStore } from "@/lib/accelerator/state-engine";
import { buildSourceIntakeSubmissionPrimitiveInput } from "@/lib/accelerator/solutions/source-intake-contracts";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import { startOrSignalMemberIntakeTemporalWorkflow } from "@/lib/accelerator/app-runtime/member-intake-temporal-start";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ portalId: string }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  const { portalId } = await context.params;
  const auth = await requireAuth();
  if (!auth.success) return auth.response;

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Service database is unavailable." }, { status: 503 });
  }

  const releaseId = readString(request.nextUrl.searchParams.get("releaseId"));
  if (!releaseId) {
    return NextResponse.json({ error: "releaseId is required for generated portal member intake." }, { status: 400 });
  }
  await ensureCommunitySelfServePortalAccess({
    db,
    portalId,
    releaseId,
    userId: auth.context.user.id,
  });
  const session = await resolveTenantPortalAppSession({
    db,
    portalId,
    releaseId,
    userId: auth.context.user.id,
  });
  if (!session.allowed || !session.portalApp) {
    return NextResponse.json({
      error: "Portal access denied.",
      reason: session.deniedReason,
      loginUrl: `/auth/login?next=${encodeURIComponent(buildTenantPortalAppEntrypoint({ portalId, releaseId }))}`,
    }, { status: 403 });
  }

  const sourceIntake = session.portalApp.memberSetup.sourceIntake;
  if (!sourceIntake) {
    return NextResponse.json({
      error: "This generated portal app has no member instantiation intake packaged in its runtime.",
    }, { status: 409 });
  }
  const stateEngineStore = createSupabaseAcceleratorStateEngineStore(db);
  const runtimeScope = {
    tenantId: session.portalApp.tenantId,
    portalId: session.portalApp.hierarchy.portalId,
    releaseId: session.portalApp.blueprintReleaseId,
  };
  const intakeRequest = (await stateEngineStore.listPortalMemberIntakeRequests(runtimeScope)).find((requestRecord) => (
    requestRecord.targetUserId === auth.context.user.id
      && requestRecord.intakePlanId === sourceIntake.intakePlanId
      && (requestRecord.status === "open" || requestRecord.status === "submitting")
  ));
  if (!intakeRequest) {
    return NextResponse.json({
      error: "No open member intake request exists for this portal release and user.",
      blocked: "Member answers must attach to the Temporal-created intake request for the generated app.",
    }, { status: 409 });
  }
  if (intakeRequest.blockStringHash !== sourceIntake.blockStringHash) {
    return NextResponse.json({
      error: "The packaged member intake contract is stale for this release.",
      blocked: "Republish the solution so the stored request and runtime questionnaire share the same contract hash.",
    }, { status: 409 });
  }

  const body = await readJsonBody(request);
  const answers = readRecord(body.answers);
  const requestedMappingId = readString(body.mappingId);
  if (requestedMappingId) {
    return NextResponse.json({ error: "Member portal instantiation requires the full intake set." }, { status: 400 });
  }
  const contracts = sourceIntake.plan.contracts;
  const contractCheck = verifyRequestedMemberIntakeContracts({ contracts, intakeRequest, sourceIntake });
  if (!contractCheck.ok) {
    return NextResponse.json({ error: contractCheck.error }, { status: 409 });
  }

  const submittedAt = new Date().toISOString();
  const durableSubmissionId = buildDurableMemberIntakeSubmissionId({
    answerHash: hashAcceleratorPrimitiveValue({ answers, requestedMappingId }),
    blockStringHash: sourceIntake.blockStringHash,
    intakeRequestId: intakeRequest.intakeRequestId,
  });
  if (intakeRequest.status === "submitting" && intakeRequest.activeSubmissionId !== durableSubmissionId) {
    return NextResponse.json({ error: "A different member intake submission is already running." }, { status: 409 });
  }
  const preparedSubmissions = [];
  for (const contract of contracts) {
    try {
      const primitiveInput = buildSourceIntakeSubmissionPrimitiveInput({
        answers,
        mappingId: contract.mappingId,
        plan: sourceIntake.plan,
        submissionId: buildMemberIntakeSubmissionId({ durableSubmissionId, mappingId: contract.mappingId }),
        submittedAt,
      });
      const normalizedPayload = buildMemberIntakeSourceEventPayload({ primitiveInput });
      const sourceIntakeRuntime = buildMemberIntakeSourceEventMetadata({
        contract,
        durableSubmissionId,
        email: auth.context.user.email ?? null,
        intakeRequestId: intakeRequest.intakeRequestId,
        memberUserId: auth.context.user.id,
        primitiveInput,
        sourceIntake,
        submittedAt,
      });
      const temporalInput: AcceleratorSourceEventIngestionTemporalInput = {
        tenantId: session.portalApp.tenantId,
        portalId: session.portalApp.hierarchy.portalId,
        releaseId: session.portalApp.blueprintReleaseId,
        blueprintId: session.portalApp.blueprintId,
        blueprintReleaseId: session.portalApp.blueprintReleaseId,
        contractLanguageManifestHash: session.portalApp.contractLanguage.manifestHash,
        sourceKind: primitiveInput.sourceKind as AcceleratorSourceKind,
        objectClass: contract.objectClass as AcceleratorPortalObjectClass,
        externalId: primitiveInput.externalId,
        rawPayloadRef: null,
        normalizedPayload,
        sourceIntake: sourceIntakeRuntime,
        businessFunctionIds: sourceIntake.businessFunctionIds,
        inputHash: hashAcceleratorPrimitiveValue({
          actorId: auth.context.user.id,
          intakePlanId: sourceIntake.intakePlanId,
          primitiveInput,
          sourceIntake: sourceIntakeRuntime,
        }),
        actorId: auth.context.user.id,
        occurredAt: submittedAt,
      };
      const expectedSourceEvent = buildAcceleratorSourceEvent({
        tenantId: session.portalApp.tenantId,
        portalId: session.portalApp.hierarchy.portalId,
        sourceKind: primitiveInput.sourceKind as AcceleratorSourceKind,
        externalId: primitiveInput.externalId,
        rawPayloadRef: null,
        normalizedPayload,
        occurredAt: submittedAt,
        acceptedAt: submittedAt,
      });
      const temporalPlan = buildAcceleratorSourceEventIngestionTemporalPlan(temporalInput);
      preparedSubmissions.push({ contract, expectedSourceEvent, primitiveInput, temporalInput, temporalPlan });
    } catch (error) {
      return NextResponse.json({
        error: error instanceof Error ? error.message : "Member intake answers did not satisfy the source contract.",
      }, { status: 400 });
    }
  }

  const previousSubmission = (await stateEngineStore.listPortalMemberIntakeSubmissions(runtimeScope))
    .find((submission) => submission.intakeSubmissionId === durableSubmissionId);
  const previousWorkflowIds = new Set(previousSubmission?.workflowIds ?? []);
  const widgetProjectionKeys = buildMemberIntakeSubmissionWidgetProjectionKeys({ preparedSubmissions });
  const persistedEvents = await Promise.all(preparedSubmissions.map((submission) => (
    stateEngineStore.readSourceEvent(submission.expectedSourceEvent.sourceEventId)
  )));
  const persistedSourceEvents = new Set(persistedEvents.flatMap((event) => (
    event ? [event.sourceEventId] : []
  )));

  const claimedRequest = intakeRequest.status === "submitting"
    ? intakeRequest
    : await stateEngineStore.claimPortalMemberIntakeRequest(intakeRequest.intakeRequestId, durableSubmissionId);
  if (!claimedRequest) {
    return NextResponse.json({
      error: "This member intake request is no longer open.",
      blocked: "Duplicate or stale submissions cannot start another Temporal ingestion run.",
    }, { status: 409 });
  }

  const temporalClient = await connectTemporalClient();
  if (!temporalClient.ok) {
    await stateEngineStore.recordPortalMemberIntakeRequest({ ...claimedRequest, activeSubmissionId: null, status: "open" });
    return temporalClient.response;
  }
  await stateEngineStore.recordPortalMemberIntakeSubmission({
    schema: "accelerator.portal_member_intake_submission_record",
    version: 1,
    intakeSubmissionId: durableSubmissionId,
    intakeRequestId: claimedRequest.intakeRequestId,
    tenantId: session.portalApp.tenantId,
    portalId: session.portalApp.hierarchy.portalId,
    releaseId: session.portalApp.blueprintReleaseId,
    appId: session.portalApp.appId,
    targetUserId: auth.context.user.id,
    sourceEventIds: preparedSubmissions.map((submission) => submission.expectedSourceEvent.sourceEventId),
    widgetProjectionKeys,
    workflowIds: [...previousWorkflowIds],
    submittedAt,
  });

  const workflows = [];

  for (const { contract, expectedSourceEvent, primitiveInput, temporalInput, temporalPlan } of preparedSubmissions) {
    if (intakeRequest.status === "submitting" && persistedSourceEvents.has(expectedSourceEvent.sourceEventId)) {
      workflows.push({
        contractId: contract.contractId,
        mappingId: contract.mappingId,
        requestBlockId: primitiveInput.normalizedPayload.requestBlockId,
        runId: null,
        sourceEventId: expectedSourceEvent.sourceEventId,
        sourceKind: contract.sourceKind,
        submissionId: primitiveInput.externalId,
        workflowId: temporalPlan.workflowId,
      });
      continue;
    }
    const started = await startOrSignalMemberIntakeTemporalWorkflow({
      client: temporalClient.client,
      input: temporalInput,
      payload: { intakeRequestId: claimedRequest.intakeRequestId, submissionId: primitiveInput.externalId },
    });
    if (!started.ok) {
      const workflowIds = [...new Set([...previousWorkflowIds, ...workflows.map((workflow) => workflow.workflowId)])];
      await stateEngineStore.recordPortalMemberIntakeSubmission({
        schema: "accelerator.portal_member_intake_submission_record",
        version: 1,
        intakeSubmissionId: durableSubmissionId,
        intakeRequestId: claimedRequest.intakeRequestId,
        tenantId: session.portalApp.tenantId,
        portalId: session.portalApp.hierarchy.portalId,
        releaseId: session.portalApp.blueprintReleaseId,
        appId: session.portalApp.appId,
        targetUserId: auth.context.user.id,
        sourceEventIds: preparedSubmissions.map((submission) => submission.expectedSourceEvent.sourceEventId),
        widgetProjectionKeys,
        workflowIds,
        submittedAt,
      });
      await stateEngineStore.recordPortalMemberIntakeRequest({ ...claimedRequest, activeSubmissionId: null, status: "open" });
      return NextResponse.json({
        error: started.error instanceof Error ? started.error.message : "Temporal source ingestion workflow failed to start.",
        blocked: "Member intake remains open so a retry can start missing Temporal workflows without duplicating completed ones.",
      }, { status: 503 });
    }
    workflows.push({
      contractId: contract.contractId,
      mappingId: contract.mappingId,
      requestBlockId: primitiveInput.normalizedPayload.requestBlockId,
      runId: started.runId,
      sourceEventId: expectedSourceEvent.sourceEventId,
      sourceKind: contract.sourceKind,
      submissionId: primitiveInput.externalId,
      workflowId: started.workflowId,
    });
  }
  await stateEngineStore.recordPortalMemberIntakeSubmission({
    schema: "accelerator.portal_member_intake_submission_record",
    version: 1,
    intakeSubmissionId: durableSubmissionId,
    intakeRequestId: claimedRequest.intakeRequestId,
    tenantId: session.portalApp.tenantId,
    portalId: session.portalApp.hierarchy.portalId,
    releaseId: session.portalApp.blueprintReleaseId,
    appId: session.portalApp.appId,
    targetUserId: auth.context.user.id,
    sourceEventIds: workflows.map((workflow) => workflow.sourceEventId),
    widgetProjectionKeys,
    workflowIds: [...new Set([...previousWorkflowIds, ...workflows.map((workflow) => workflow.workflowId)])],
    submittedAt,
  });

  return NextResponse.json({
    acceptedAt: submittedAt,
    intakeRequestId: claimedRequest.intakeRequestId,
    intakePlanId: sourceIntake.intakePlanId,
    submissionCount: preparedSubmissions.length,
    workflows,
  });
}

async function readJsonBody(request: NextRequest) {
  try {
    return await request.json() as Record<string, unknown>;
  } catch {
    return {};
  }
}

async function connectTemporalClient(): Promise<
  | { ok: true; client: Awaited<ReturnType<typeof getAcceleratorTemporalClient>> }
  | { ok: false; response: NextResponse }
> {
  try {
    return { ok: true, client: await getAcceleratorTemporalClient() };
  } catch (error) {
    return {
      ok: false,
      response: NextResponse.json({
        error: error instanceof Error ? error.message : "Temporal client is unavailable.",
        blocked: "Member intake cannot instantiate a portal object without the source ingestion workflow.",
      }, { status: 503 }),
    };
  }
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}
