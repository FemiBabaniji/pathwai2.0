import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildPortalSourceMapping,
} from "@/lib/accelerator/portal-builder/source-mappings";
import {
  buildPortalBuilderQuestionField,
} from "@/lib/accelerator/portal-builder/question-contracts";
import {
  readGeneratedMemberPortalRuntimeState,
} from "@/lib/accelerator/app-runtime/member-portal-runtime-state";
import {
  type AcceleratorSourceEventIngestionTemporalInput,
} from "@/lib/accelerator/orchestration";
import { createAcceleratorSourceEventTemporalActivities } from "@/lib/accelerator/orchestration/temporal/source-event-activities";
import {
  buildSolutionSourceIntakePlan,
} from "@/lib/accelerator/solutions/source-intake-contracts";
import {
  buildTenantPortalMemberSetupRecords,
  createSupabaseAcceleratorStateEngineStore,
  type AcceleratorTenantPortalAppRuntime,
} from "@/lib/accelerator/state-engine";
import { createStatefulSupabaseStateEngineDb } from "../helpers/accelerator-state-engine-supabase-memory";

const mocks = vi.hoisted(() => ({
  currentUser: { id: "member-1", email: "member-1@example.com" },
  db: { current: null as ReturnType<typeof createStatefulSupabaseStateEngineDb> | null },
  getDemoAdminClient: vi.fn(),
  getTemporalClient: vi.fn(),
  resolveSession: vi.fn(),
  signal: vi.fn(),
  start: vi.fn(),
}));

vi.mock("@/lib/auth/requireAuth", () => ({
  requireAuth: () => Promise.resolve({ success: true, context: { user: mocks.currentUser } }),
}));
vi.mock("@/lib/supabase/admin", () => ({ getDemoAdminClient: mocks.getDemoAdminClient }));
vi.mock("@/lib/accelerator/app-runtime", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/accelerator/app-runtime")>();
  return { ...actual, resolveTenantPortalAppSession: mocks.resolveSession };
});
vi.mock("@/lib/accelerator/orchestration/temporal/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/accelerator/orchestration/temporal/client")>();
  return { ...actual, getAcceleratorTemporalClient: mocks.getTemporalClient };
});

describe("generated member portal runtime end to end", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-16T12:00:00.000Z"));
    vi.clearAllMocks();
    mocks.currentUser = { id: "member-1", email: "member-1@example.com" };
    mocks.db.current = createStatefulSupabaseStateEngineDb();
    mocks.getDemoAdminClient.mockReturnValue(mocks.db.current.db);
    mocks.getTemporalClient.mockResolvedValue({
      workflow: {
        getHandle: () => ({ signal: mocks.signal, workflowId: "source-workflow" }),
        start: mocks.start,
      },
    });
    mocks.start.mockImplementation(async (_workflowType: string, options: { workflowId: string }) => ({
      workflowId: options.workflowId,
      firstExecutionRunId: `run-${mocks.start.mock.calls.length}`,
    }));
  });

  it("logs in members, accepts form answers, runs Temporal ingestion, and saves multiple ready portals", async () => {
    const portalApps = [portalApp("portal-1", "member-1"), portalApp("portal-2", "member-2")];
    for (const app of portalApps) await seedSetup(app);
    mocks.resolveSession.mockImplementation(({ portalId }: { portalId: string }) => (
      Promise.resolve({ allowed: true, portalApp: portalApps.find((app) => app.hierarchy.portalId === portalId), sessionId: "session" })
    ));

    const { POST } = await import("@/app/api/app/portal/[portalId]/member-intake/route");
    await submitAnswers(POST, "portal-1", "member-1", "member-1@example.com", {
      bio: "Founder building patient navigation tools.",
      company: "Kina Health",
      displayName: "Amara Okafor",
      email: "member-1@example.com",
    });
    await submitAnswers(POST, "portal-2", "member-2", "member-2@example.com", {
      bio: "Founder building supply-chain intelligence.",
      company: "Atlas Grid",
      displayName: "Jon Bell",
      email: "member-2@example.com",
    });

    const temporalInputs = mocks.start.mock.calls.map((call) => call[1].args[0] as AcceleratorSourceEventIngestionTemporalInput);
    expect(temporalInputs).toHaveLength(2);
    for (const input of temporalInputs) await runTemporalSourceWorkflow(input);
    // DEBUG
    console.log("runtime debug", {
      submissions: mocks.db.current!.rows("accelerator_portal_member_intake_submissions"),
      sourceEvents: mocks.db.current!.rows("accelerator_source_events"),
      projections: mocks.db.current!.rows("accelerator_object_projections"),
      objects: mocks.db.current!.rows("accelerator_portal_objects"),
      state: await readRuntimeState(portalApps[0]!, "member-1"),
    });

    await expect(readRuntimeState(portalApps[0]!, "member-1")).resolves.toMatchObject({
      fields: { company: "Kina Health", displayName: "Amara Okafor" },
      projectedWidgets: expect.arrayContaining([expect.objectContaining({ requirement: expect.objectContaining({ widgetId: "profile_summary" }) })]),
      status: "ready",
    });
    await expect(readRuntimeState(portalApps[1]!, "member-2")).resolves.toMatchObject({
      fields: { company: "Atlas Grid", displayName: "Jon Bell" },
      projectedWidgets: expect.arrayContaining([expect.objectContaining({ projection: expect.objectContaining({ status: "succeeded" }) })]),
      status: "ready",
    });
    expect(mocks.db.current!.rows("accelerator_portal_member_intake_submissions")).toHaveLength(2);
    expect(mocks.db.current!.rows("accelerator_source_events")).toHaveLength(2);
    expect(mocks.db.current!.rows("accelerator_portal_objects")).toHaveLength(2);
    expect(mocks.db.current!.rows("accelerator_object_projections")
      .filter((row) => String(row.output_ref ?? "").startsWith("member_intake_widget_requirement://")))
      .toHaveLength(2);
  });
});

async function submitAnswers(
  POST: typeof import("@/app/api/app/portal/[portalId]/member-intake/route").POST,
  portalId: string,
  userId: string,
  email: string,
  answers: Record<string, unknown>,
) {
  mocks.currentUser = { id: userId, email };
  const response = await POST(new NextRequest(`http://localhost/api/app/portal/${portalId}/member-intake?releaseId=release-1`, {
    method: "POST",
    body: JSON.stringify({ answers }),
  }), { params: Promise.resolve({ portalId }) });
  expect(response.status).toBe(200);
}

async function runTemporalSourceWorkflow(input: AcceleratorSourceEventIngestionTemporalInput) {
  const activities = createAcceleratorSourceEventTemporalActivities({
    db: mocks.db.current!.db as never,
    now: () => "2026-05-16T12:00:00.000Z",
  });
  const context = await activities.load_state_engine_runtime_context(input);
  const sourceEvent = await activities.ingest_portal_source_event(context, input);
  const object = await activities.advance_portal_object_state(context, sourceEvent.sourceEventId, input);
  await activities.run_portal_business_functions(context, sourceEvent.sourceEventId, object.objectId, input);
  const projection = await activities.materialize_projection_outbox(context, input, sourceEvent.sourceEventId, object.objectId);
  const snapshot = await activities.read_runtime_snapshot(context);
  await activities.write_metric_snapshot(context, input, projection, snapshot);
}

function readRuntimeState(portalApp: AcceleratorTenantPortalAppRuntime, userId: string) {
  return readGeneratedMemberPortalRuntimeState({
    portalApp,
    stateEngineStore: createSupabaseAcceleratorStateEngineStore(mocks.db.current!.db as never),
    userId,
  });
}

async function seedSetup(portalApp: AcceleratorTenantPortalAppRuntime) {
  const store = createSupabaseAcceleratorStateEngineStore(mocks.db.current!.db as never);
  const records = buildTenantPortalMemberSetupRecords({
    accessPlan: { membershipJobs: [{ targetUserId: portalApp.login.accessPolicy.selectedUserIds[0] }] } as never,
    createdAt: "2026-05-16T12:00:00.000Z",
    portalApp,
  });
  for (const session of records.sessions) await store.recordPortalMemberSetupSession(session);
  for (const request of records.intakeRequests) await store.recordPortalMemberIntakeRequest(request);
}

function portalApp(portalId: string, memberId: string): AcceleratorTenantPortalAppRuntime {
  const mapping = buildPortalSourceMapping({
    tenantId: "tenant-1",
    portalId,
    sourceKind: "portal_form",
    objectClass: "member",
    fieldMappings: [
      { sourceField: "displayName", objectField: "displayName", required: true, identity: true },
      { sourceField: "email", objectField: "email", required: true, identity: true },
      { sourceField: "company", objectField: "company", required: true, identity: false },
      { sourceField: "bio", objectField: "bio", required: true, identity: false },
    ],
  });
  const plan = buildSolutionSourceIntakePlan({
    objectClass: "member",
    portalId,
    solutionSlug: "member-portal",
    sourceMappings: [mapping],
    tenantId: "tenant-1",
    widgetContracts: [widgetContract()],
  });
  return {
    appId: `app-${portalId}`,
    tenantId: "tenant-1",
    blueprintId: "blueprint-1",
    blueprintReleaseId: "release-1",
    contractLanguage: { manifestHash: "language-hash", blockLanguageCount: 1, requiredSurfaces: ["compact", "sidebar", "workspace"] },
    hierarchy: { portalId, pages: [], schema: "accelerator.tenant_portal_app_hierarchy", version: 1 } as never,
    login: {
      accessPolicy: { selectedUserIds: [memberId] },
      selectedUserCount: 1,
      surface: "member_portal",
    } as never,
    memberSetup: {
      formPrimitive: "accelerator.request.create",
      ingestionPrimitive: "accelerator.source.capture",
      portalSetupPrimitive: "accelerator.portal.instantiate_solution",
      sourceIntake: {
        actor: "registered_member",
        blockStringHash: plan.blockStringHash,
        businessFunctionIds: ["function.member.compute_readiness"],
        intakePlanId: plan.intakePlanId,
        plan,
        questionnaireId: plan.questionnaireId,
        questionnaireSlug: plan.questionnaireSlug,
        requiredBeforePortalObjectActivation: true,
        schema: "accelerator.tenant_portal_member_instantiation_source_intake",
        sourceKinds: ["portal_form"],
        sourceMappingIds: [mapping.mappingId],
        submissionPrimitive: "accelerator.source.capture",
        submitMethod: "POST",
        submitRoute: `/api/app/portal/${portalId}/member-intake?releaseId=release-1`,
        temporalWorkflow: "accelerator.workflow.source_event_ingestion",
        version: 1,
      },
      steps: ["login", "profile_form", "source_ingestion", "portal_setup"],
    },
    provisioning: { supportsManyPortalInstances: true } as never,
    schema: "accelerator.tenant_portal_app_runtime",
    security: {} as never,
    sharedWidgets: {} as never,
    solutionId: "solution-1",
    solutionSlug: "member-portal",
    version: 1,
  };
}

function widgetContract() {
  return {
    blockId: "block-profile-summary",
    dataMappingPaths: ["member.displayName", "member.email", "member.company", "member.bio"],
    instanceId: "instance-profile-summary",
    instantiationQuestionGroups: [{
      fields: [
        questionField("displayName", "displayName", "Display name"),
        questionField("email", "email", "Email"),
        questionField("company", "company", "Company"),
        questionField("bio", "bio", "Bio"),
      ],
      groupId: "profile_summary.instantiation.primary",
      surface: "workspace",
      title: "Profile summary intake",
    }],
    mappingMode: "direct",
    projectionPrimitiveId: "projection-profile-summary",
    runtimeContractHash: "runtime-profile-summary",
    runtimeFieldPaths: ["member.displayName", "member.email", "member.company", "member.bio"],
    runtimeSubblocks: [
      { id: "identity", tokenRoot: "member" },
      { id: "identity.displayName", tokenRoot: "member.displayName" },
      { id: "identity.email", tokenRoot: "member.email" },
      { id: "identity.company", tokenRoot: "member.company" },
      { id: "identity.bio", tokenRoot: "member.bio" },
    ],
    runtimeKind: "profile_summary",
    sourceBindingKind: "manual",
    widgetId: "profile_summary",
  };
}

function questionField(objectField: string, sourceField: string, label: string) {
  return buildPortalBuilderQuestionField({
    field: {
      copy: {
        helper: `${label} used by the generated member portal.`,
        prompt: label,
      },
      label,
      objectField,
      questionType: "short_text",
      required: true,
      sourceField,
      validation: { format: "text", required: true },
    },
  });
}
