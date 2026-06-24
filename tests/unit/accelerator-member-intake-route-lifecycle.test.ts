import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildDurableMemberIntakeSubmissionId,
  buildMemberIntakeSourceEventMetadata,
  buildMemberIntakeSourceEventPayload,
  buildMemberIntakeSubmissionId,
} from "@/lib/accelerator/app-runtime/member-intake-submission-helpers";
import { buildPortalSourceMapping } from "@/lib/accelerator/portal-builder/source-mappings";
import {
  buildAcceleratorSourceEventIngestionTemporalPlan,
  type AcceleratorSourceEventIngestionTemporalInput,
} from "@/lib/accelerator/orchestration/temporal/source-event-workflow-contracts";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import {
  buildSolutionSourceIntakePlan,
  buildSourceIntakeSubmissionPrimitiveInput,
} from "@/lib/accelerator/solutions/source-intake-contracts";
import {
  createInMemoryAcceleratorStateEngineStore,
  type AcceleratorTenantPortalMemberInstantiationSourceIntake,
} from "@/lib/accelerator/state-engine";
import { createSupabaseMock } from "../helpers/supabase";

const mocks = vi.hoisted(() => ({
  getDemoAdminClient: vi.fn(),
  getTemporalClient: vi.fn(),
  requireAuth: vi.fn(),
  resolveSession: vi.fn(),
  signal: vi.fn(),
  start: vi.fn(),
  store: { current: null as ReturnType<typeof createInMemoryAcceleratorStateEngineStore> | null },
}));

vi.mock("@/lib/auth/requireAuth", () => ({ requireAuth: mocks.requireAuth }));
vi.mock("@/lib/supabase/admin", () => ({ getDemoAdminClient: mocks.getDemoAdminClient }));
vi.mock("@/lib/accelerator/app-runtime", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/accelerator/app-runtime")>();
  return { ...actual, resolveTenantPortalAppSession: mocks.resolveSession };
});
vi.mock("@/lib/accelerator/orchestration/temporal/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/accelerator/orchestration/temporal/client")>();
  return { ...actual, getAcceleratorTemporalClient: mocks.getTemporalClient };
});
vi.mock("@/lib/accelerator/state-engine", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/accelerator/state-engine")>();
  return { ...actual, createSupabaseAcceleratorStateEngineStore: () => mocks.store.current };
});

describe("member intake route lifecycle", () => {
  beforeEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
    mocks.store.current = createInMemoryAcceleratorStateEngineStore();
    mocks.getDemoAdminClient.mockReturnValue(createSupabaseMock(() => ({ data: null, error: null })));
    mocks.getTemporalClient.mockResolvedValue({
      workflow: {
        start: mocks.start,
        getHandle: (workflowId: string) => ({
          workflowId,
          firstExecutionRunId: "existing-run",
          describe: async () => ({ workflowId, runId: "existing-run" }),
          signal: mocks.signal,
        }),
      },
    });
    mocks.requireAuth.mockResolvedValue({
      success: true,
      context: { user: { id: "member-1", email: "member@example.com" } },
    });
    mocks.start.mockImplementation(async (_type: string, options: { workflowId: string }) => ({
      workflowId: options.workflowId,
      firstExecutionRunId: "run-1",
    }));
  });

  it("claims the active submission and retries workflows without treating recorded ids as completed", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-16T12:00:00.000Z"));
    const sourceIntake = sourceIntakeFixture();
    const answers = { bio: "Founder building patient navigation tools." };
    const request = memberRequest(sourceIntake);
    const durableSubmissionId = buildDurableMemberIntakeSubmissionId({
      answerHash: hashAcceleratorPrimitiveValue({ answers, requestedMappingId: null }),
      blockStringHash: sourceIntake.blockStringHash,
      intakeRequestId: request.intakeRequestId,
    });
    const workflowId = expectedWorkflowId(sourceIntake, answers, durableSubmissionId);
    await mocks.store.current?.recordPortalMemberIntakeRequest(request);
    await mocks.store.current?.recordPortalMemberIntakeSubmission(memberSubmission(durableSubmissionId, workflowId));
    mocks.resolveSession.mockResolvedValue({ allowed: true, portalApp: portalApp(sourceIntake), sessionId: "session-1" });

    const { POST } = await import("@/app/api/app/portal/[portalId]/member-intake/route");
    const response = await POST(new NextRequest("http://localhost/api/app/portal/portal-1/member-intake?releaseId=release-1", {
      method: "POST",
      body: JSON.stringify({ answers }),
    }), { params: Promise.resolve({ portalId: "portal-1" }) });

    const payload = await response.json();
    expect({ payload, status: response.status }).toMatchObject({ status: 200 });
    expect(mocks.start).toHaveBeenCalledTimes(1);
    const [storedRequest] = await mocks.store.current!.listPortalMemberIntakeRequests(scope());
    expect(storedRequest).toMatchObject({ activeSubmissionId: durableSubmissionId, status: "submitting" });
  });

  it("keeps ownership when one contract workflow is already running and starts the missing contract", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-16T12:00:00.000Z"));
    const sourceIntake = multiSourceIntakeFixture();
    const answers = { bio: "Founder building patient navigation tools.", stage: "Seed" };
    const request = memberRequest(sourceIntake);
    const durableSubmissionId = buildDurableMemberIntakeSubmissionId({
      answerHash: hashAcceleratorPrimitiveValue({ answers, requestedMappingId: null }),
      blockStringHash: sourceIntake.blockStringHash,
      intakeRequestId: request.intakeRequestId,
    });
    const workflowIds = sourceIntake.plan.contracts.map((contract) => (
      expectedWorkflowId(sourceIntake, answers, durableSubmissionId, contract.mappingId)
    ));
    await mocks.store.current?.recordPortalMemberIntakeRequest(request);
    await mocks.store.current?.recordPortalMemberIntakeSubmission(memberSubmission(durableSubmissionId, workflowIds[0]!));
    mocks.resolveSession.mockResolvedValue({ allowed: true, portalApp: portalApp(sourceIntake), sessionId: "session-1" });
    mocks.start.mockImplementation(async (_type: string, options: { workflowId: string }) => {
      if (options.workflowId === workflowIds[0]) {
        const error = new Error("Workflow execution already started");
        error.name = "WorkflowExecutionAlreadyStartedError";
        throw error;
      }
      return { workflowId: options.workflowId, firstExecutionRunId: "run-missing" };
    });

    const { POST } = await import("@/app/api/app/portal/[portalId]/member-intake/route");
    const response = await POST(new NextRequest("http://localhost/api/app/portal/portal-1/member-intake?releaseId=release-1", {
      method: "POST",
      body: JSON.stringify({ answers }),
    }), { params: Promise.resolve({ portalId: "portal-1" }) });

    expect(response.status).toBe(200);
    expect(mocks.start).toHaveBeenCalledTimes(2);
    const [storedRequest] = await mocks.store.current!.listPortalMemberIntakeRequests(scope());
    const [storedSubmission] = await mocks.store.current!.listPortalMemberIntakeSubmissions(scope());
    expect(storedRequest).toMatchObject({ activeSubmissionId: durableSubmissionId, status: "submitting" });
    expect(storedSubmission?.workflowIds).toEqual(expect.arrayContaining(workflowIds));
  });

  it("rejects partial mapping submissions and retries the same stuck active submission", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-16T12:00:00.000Z"));
    const sourceIntake = sourceIntakeFixture();
    const answers = { bio: "Founder building patient navigation tools." };
    const request = memberRequest(sourceIntake);
    const durableSubmissionId = buildDurableMemberIntakeSubmissionId({
      answerHash: hashAcceleratorPrimitiveValue({ answers, requestedMappingId: null }),
      blockStringHash: sourceIntake.blockStringHash,
      intakeRequestId: request.intakeRequestId,
    });
    await mocks.store.current?.recordPortalMemberIntakeRequest({ ...request, activeSubmissionId: durableSubmissionId, status: "submitting" });
    await mocks.store.current?.recordPortalMemberIntakeSubmission(memberSubmission(durableSubmissionId, "workflow-stuck"));
    mocks.resolveSession.mockResolvedValue({ allowed: true, portalApp: portalApp(sourceIntake), sessionId: "session-1" });
    const { POST } = await import("@/app/api/app/portal/[portalId]/member-intake/route");

    const partial = await POST(new NextRequest("http://localhost/api/app/portal/portal-1/member-intake?releaseId=release-1", {
      method: "POST",
      body: JSON.stringify({ answers, mappingId: sourceIntake.sourceMappingIds[0] }),
    }), { params: Promise.resolve({ portalId: "portal-1" }) });
    expect(partial.status).toBe(400);

    const retry = await POST(new NextRequest("http://localhost/api/app/portal/portal-1/member-intake?releaseId=release-1", {
      method: "POST",
      body: JSON.stringify({ answers }),
    }), { params: Promise.resolve({ portalId: "portal-1" }) });
    expect(retry.status).toBe(200);
    expect(mocks.start).toHaveBeenCalledTimes(1);
  });
});

function sourceIntakeFixture(): AcceleratorTenantPortalMemberInstantiationSourceIntake {
  const mapping = buildPortalSourceMapping({
    tenantId: "tenant-1",
    portalId: "portal-1",
    sourceKind: "portal_form",
    objectClass: "member",
    fieldMappings: [{ sourceField: "bio", objectField: "bio", required: true, identity: false }],
  });
  const plan = buildSolutionSourceIntakePlan({
    tenantId: "tenant-1",
    portalId: "portal-1",
    solutionSlug: "member-portal",
    objectClass: "member",
    sourceMappings: [mapping],
  });
  return {
    actor: "registered_member",
    businessFunctionIds: ["function.member.compute_readiness"],
    blockStringHash: plan.blockStringHash,
    intakePlanId: plan.intakePlanId,
    plan,
    questionnaireId: plan.questionnaireId,
    questionnaireSlug: "questionnaire",
    requiredBeforePortalObjectActivation: true,
    sourceMappingIds: [mapping.mappingId],
    sourceKinds: ["portal_form"],
    schema: "accelerator.tenant_portal_member_instantiation_source_intake",
    submissionPrimitive: "accelerator.source.capture",
    submitMethod: "POST",
    submitRoute: "/api/app/portal/portal-1/member-intake?releaseId=release-1",
    temporalWorkflow: "accelerator.workflow.source_event_ingestion",
    version: 1,
  };
}

function expectedWorkflowId(
  sourceIntake: AcceleratorTenantPortalMemberInstantiationSourceIntake,
  answers: Record<string, unknown>,
  durableSubmissionId: string,
  mappingId = sourceIntake.plan.contracts[0]?.mappingId,
) {
  const contract = sourceIntake.plan.contracts.find((candidate) => candidate.mappingId === mappingId);
  if (!contract) throw new Error("Missing source intake contract.");
  const primitiveInput = buildSourceIntakeSubmissionPrimitiveInput({
    answers,
    mappingId: contract.mappingId,
    plan: sourceIntake.plan,
    submissionId: buildMemberIntakeSubmissionId({ durableSubmissionId, mappingId: contract.mappingId }),
    submittedAt: new Date().toISOString(),
  });
  const metadata = buildMemberIntakeSourceEventMetadata({
    contract,
    durableSubmissionId,
    email: "member@example.com",
    intakeRequestId: "request-1",
    memberUserId: "member-1",
    primitiveInput,
    sourceIntake,
    submittedAt: new Date().toISOString(),
  });
  const temporalInput: AcceleratorSourceEventIngestionTemporalInput = {
    tenantId: "tenant-1",
    portalId: "portal-1",
    releaseId: "release-1",
    sourceKind: primitiveInput.sourceKind as AcceleratorSourceEventIngestionTemporalInput["sourceKind"],
    objectClass: contract.objectClass as AcceleratorSourceEventIngestionTemporalInput["objectClass"],
    externalId: primitiveInput.externalId,
    rawPayloadRef: null,
    normalizedPayload: buildMemberIntakeSourceEventPayload({ primitiveInput }),
    sourceIntake: metadata,
    businessFunctionIds: sourceIntake.businessFunctionIds,
    inputHash: hashAcceleratorPrimitiveValue({
      actorId: "member-1",
      intakePlanId: sourceIntake.intakePlanId,
      primitiveInput,
      sourceIntake: metadata,
    }),
    actorId: "member-1",
    occurredAt: new Date().toISOString(),
  };
  return buildAcceleratorSourceEventIngestionTemporalPlan(temporalInput).workflowId;
}

function multiSourceIntakeFixture(): AcceleratorTenantPortalMemberInstantiationSourceIntake {
  const bio = buildPortalSourceMapping({
    tenantId: "tenant-1",
    portalId: "portal-1",
    sourceKind: "portal_form",
    objectClass: "member",
    fieldMappings: [{ sourceField: "bio", objectField: "bio", required: true, identity: false }],
  });
  const stage = buildPortalSourceMapping({
    tenantId: "tenant-1",
    portalId: "portal-1",
    sourceKind: "portal_form",
    objectClass: "member",
    fieldMappings: [{ sourceField: "stage", objectField: "stage", required: true, identity: false }],
  });
  const plan = buildSolutionSourceIntakePlan({
    tenantId: "tenant-1",
    portalId: "portal-1",
    solutionSlug: "member-portal",
    objectClass: "member",
    sourceMappings: [bio, stage],
  });
  return {
    ...sourceIntakeFixture(),
    blockStringHash: plan.blockStringHash,
    intakePlanId: plan.intakePlanId,
    plan,
    questionnaireId: plan.questionnaireId,
    questionnaireSlug: plan.questionnaireSlug,
    sourceMappingIds: [bio.mappingId, stage.mappingId],
  };
}

function memberRequest(sourceIntake: AcceleratorTenantPortalMemberInstantiationSourceIntake) {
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
    intakePlanId: sourceIntake.intakePlanId,
    questionnaireId: sourceIntake.questionnaireId,
    questionnaireSlug: sourceIntake.questionnaireSlug,
    blockStringHash: sourceIntake.blockStringHash,
    requestBlockIds: sourceIntake.plan.requestBlocks.map((block) => block.id),
    contractIds: sourceIntake.plan.contracts.map((contract) => contract.contractId),
    sourceMappingIds: sourceIntake.sourceMappingIds,
    activeSubmissionId: null,
    status: "open" as const,
    createdAt: "2026-05-16T12:00:00.000Z",
  };
}

function memberSubmission(intakeSubmissionId: string, workflowId: string) {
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
    sourceEventIds: ["source_event_not_persisted"],
    widgetProjectionKeys: [],
    workflowIds: [workflowId],
    submittedAt: "2026-05-16T12:00:00.000Z",
  };
}

function portalApp(sourceIntake: AcceleratorTenantPortalMemberInstantiationSourceIntake) {
  return {
    appId: "app-1",
    tenantId: "tenant-1",
    blueprintId: "blueprint-1",
    blueprintReleaseId: "release-1",
    contractLanguage: { manifestHash: "language-hash" },
    hierarchy: { portalId: "portal-1" },
    memberSetup: { sourceIntake },
  };
}

function scope() {
  return { tenantId: "tenant-1", portalId: "portal-1", releaseId: "release-1" };
}
