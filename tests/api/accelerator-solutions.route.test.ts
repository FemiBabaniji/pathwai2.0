import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildClientPortalSolutionDraft,
  updateClientPortalSolutionDraftFromEditor,
} from "@/lib/accelerator/solutions";
import { buildPortalSourceMapping, type PortalSourceFieldMapping } from "@/lib/accelerator/portal-builder";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

const {
  createTenantPortalMock,
  getAcceleratorTemporalClientMock,
  getDemoAdminClientMock,
  loadTenantPortalMock,
  requireAcceleratorReadSlugRequestRoleMock,
  requireAcceleratorWriteSlugRequestRoleMock,
  temporalStartMock,
} = vi.hoisted(() => ({
  createTenantPortalMock: vi.fn(),
  getAcceleratorTemporalClientMock: vi.fn(),
  getDemoAdminClientMock: vi.fn(),
  loadTenantPortalMock: vi.fn(),
  requireAcceleratorReadSlugRequestRoleMock: vi.fn(),
  requireAcceleratorWriteSlugRequestRoleMock: vi.fn(),
  temporalStartMock: vi.fn(),
}));

vi.mock("@/lib/accelerator/access", () => ({
  requireAcceleratorReadRequestRole: requireAcceleratorReadSlugRequestRoleMock,
  requireAcceleratorReadSlugRequestRole: requireAcceleratorReadSlugRequestRoleMock,
  requireAcceleratorWriteRequestRole: requireAcceleratorWriteSlugRequestRoleMock,
  requireAcceleratorWriteSlugRequestRole: requireAcceleratorWriteSlugRequestRoleMock,
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/tenant/crud", () => ({
  createTenantPortal: createTenantPortalMock,
  loadTenantPortal: loadTenantPortalMock,
}));

vi.mock("@/lib/accelerator/orchestration/temporal/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/accelerator/orchestration/temporal/client")>();
  return {
    ...actual,
    getAcceleratorTemporalClient: getAcceleratorTemporalClientMock,
  };
});

const TENANT_ID = "11111111-1111-4111-8111-111111111111";
const USER_ID = "22222222-2222-4222-8222-222222222222";
const PORTAL_ID = "33333333-3333-4333-8333-333333333333";
const MEMBER_ID = "member-live-1";
const VENTURE_SUMMARY_MANUAL_FIELDS = [
  { sourceField: "startup_name", objectField: "startup.name", required: true, identity: true },
  { sourceField: "startup_one_liner", objectField: "startup.oneLiner", required: true, identity: false },
] as const satisfies readonly PortalSourceFieldMapping[];

describe("accelerator solutions API", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    requireAcceleratorReadSlugRequestRoleMock.mockResolvedValue(authResult());
    requireAcceleratorWriteSlugRequestRoleMock.mockResolvedValue(authResult());
    createTenantPortalMock.mockResolvedValue({ id: PORTAL_ID });
    loadTenantPortalMock.mockResolvedValue({ id: PORTAL_ID, tenant_id: TENANT_ID });
    temporalStartMock.mockImplementation(async (_workflowType: string, options: { workflowId: string; args: [Record<string, unknown>] }) => ({
      workflowId: options.workflowId,
      firstExecutionRunId: "temporal-run-1",
      result: async () => buildPortalAppProvisioningWorkflowResult(options.args[0]),
    }));
    getAcceleratorTemporalClientMock.mockResolvedValue({
      workflow: {
        start: temporalStartMock,
      },
    });
  });

  it("creates a durable client portal solution draft for the design UI", async () => {
    const db = createSolutionsDb();
    getDemoAdminClientMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/accelerator/solutions/route");
    const response = await POST(new NextRequest("http://localhost/api/accelerator/solutions", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        title: "Investor readiness room",
        solutionSlug: "investor-readiness-room",
        selectedWidgetIds: ["venture_summary", "documents", "latest_activity"],
        sourceKinds: ["manual", "airtable"],
      }),
    }));

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toMatchObject({
      solution: {
        solutionSlug: "investor-readiness-room",
        solutionType: "client_portal",
        objectClass: "client",
        status: "draft",
        selectedWidgetIds: ["venture_summary", "documents", "latest_activity"],
        sourceKinds: ["manual", "airtable"],
        validation: {
          ok: true,
          routePlan: {
            instantiate: {
              primitiveId: "accelerator.portal.instantiate_solution",
              businessFunctionId: "function.portal.instantiate_solution",
            },
            liveReadsDraft: false,
          },
        },
      },
    });
    expect(findQuery(db.queries, "accelerator_solution_design_sessions", "upsert")).toBeTruthy();
    expect(requireAcceleratorWriteSlugRequestRoleMock).toHaveBeenCalledWith(expect.any(NextRequest), "bfn-uoft");
  });

  it("blocks tenant publish so production releases must use Super Admin signed intent provenance", async () => {
    const draft = buildPublishReadyManualDraft("2026-05-16T12:15:00.000Z");
    const db = createSolutionsDb(toRow(draft));
    getDemoAdminClientMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/accelerator/solutions/[solutionSlug]/publish/route");
    const response = await POST(new NextRequest("http://localhost/api/accelerator/solutions/client-portal/publish", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        portalName: "Client portal",
        clientName: "MiPad",
        portalId: PORTAL_ID,
        accessMode: "selected_users",
        selectedUserIds: [MEMBER_ID],
        publishedAt: "2026-05-16T12:16:00.000Z",
        connectorBindings: [connectedManualBinding(firstSourceMappingId(draft))],
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });

    const json = await response.json();

    expect(response.status, JSON.stringify(json)).toBe(409);
    expect(json.error).toContain("Super Admin signed publish-intent flow");
    expect(createTenantPortalMock).not.toHaveBeenCalled();
    expect(loadTenantPortalMock).not.toHaveBeenCalled();
    expect(temporalStartMock).not.toHaveBeenCalled();
    expect(findQuery(db.queries, "accelerator_solution_releases", "upsert")).toBeFalsy();
  });

  it("guards tenant editor saves with the current draft status and updatedAt", async () => {
    const draft = buildPublishReadyManualDraft("2026-05-16T12:20:00.000Z");
    const db = createSolutionsDb(toRow(draft));
    getDemoAdminClientMock.mockReturnValue(db);

    const { PATCH } = await import("@/app/api/accelerator/solutions/[solutionSlug]/route");
    const response = await PATCH(new NextRequest("http://localhost/api/accelerator/solutions/client-portal", {
      method: "PATCH",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        expectedUpdatedAt: draft.updatedAt,
        title: "Tenant editor update",
        updatedAt: draft.updatedAt,
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status, JSON.stringify(json)).toBe(200);
    const update = findQuery(db.queries, "accelerator_solution_design_sessions", "update", (query) => (
      query.filters.some((filter) => filter.column === "status" && filter.value === draft.status)
        && query.filters.some((filter) => filter.column === "updated_at" && filter.value === draft.updatedAt)
    ));
    expect(update).toBeTruthy();
    expect((update?.values as Record<string, unknown> | undefined)?.updated_at).not.toBe(draft.updatedAt);
  });

  it("rejects stale tenant editor saves before they can overwrite a newer draft revision", async () => {
    const draft = buildPublishReadyManualDraft("2026-05-16T12:22:00.000Z");
    const db = createSolutionsDb(toRow(draft), { designSessionUpdateNoRows: true });
    getDemoAdminClientMock.mockReturnValue(db);

    const { PATCH } = await import("@/app/api/accelerator/solutions/[solutionSlug]/route");
    const response = await PATCH(new NextRequest("http://localhost/api/accelerator/solutions/client-portal", {
      method: "PATCH",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        expectedUpdatedAt: "2026-05-16T00:00:00.000Z",
        title: "Stale tenant editor update",
        updatedAt: "2026-05-16T12:22:30.000Z",
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status).toBe(409);
    expect(json.error).toContain("expectedUpdatedAt");
    expect(findQuery(db.queries, "accelerator_solution_design_sessions", "update")).toBeFalsy();
  });
});

function buildPortalAppProvisioningWorkflowResult(input: Record<string, unknown>) {
  const release = input.blueprintRelease as { releaseId: string; blueprintHash: string };
  const releaseId = release.releaseId;
  const appId = `tenant_portal_app_${PORTAL_ID}`;
  const artifactId = `artifact_${releaseId}`;
  const accessPolicy = input.accessPolicy as Record<string, unknown> | undefined;
  return {
    schema: "accelerator.temporal.portal_app_provisioning_workflow_result",
    version: 1,
    status: "completed",
    workflowType: "accelerator.workflow.portal_app_provisioning",
    portalId: PORTAL_ID,
    releaseId,
    runtimeState: "published",
    portalAppId: appId,
    portalInstanceId: `portal_instance_${PORTAL_ID}`,
    primitiveRunId: "44444444-4444-4444-8444-444444444444",
    publishIntentEvidenceHash: typeof input.publishIntentEvidenceHash === "string" ? input.publishIntentEvidenceHash : null,
    publishIntentId: typeof input.publishIntentId === "string" ? input.publishIntentId : null,
    portalApp: {
      schema: "accelerator.tenant_portal_app_runtime",
      version: 1,
      appId,
      tenantId: TENANT_ID,
      solutionId: input.solutionId,
      solutionSlug: input.solutionSlug,
      blueprintReleaseId: releaseId,
      hierarchy: {
        portalId: PORTAL_ID,
        pages: [],
        blockCount: 0,
        subblockCount: 0,
      },
      login: {
        surface: "member_portal",
        accessPolicy: accessPolicy ?? {
          allowTenantAdmins: false,
          mode: "selected_users",
          selectedUserIds: [MEMBER_ID],
          requiredRelationship: { relation: "can_read", objectType: "portal_object" },
        },
        selectedUserCount: 1,
      },
      sharedWidgets: { widgets: [] },
    },
    portalInstance: {
      schema: "accelerator.portal_instance",
      version: 1,
      portalInstanceId: `portal_instance_${PORTAL_ID}`,
      tenantId: TENANT_ID,
      portalId: PORTAL_ID,
      solutionId: input.solutionId,
      solutionSlug: input.solutionSlug,
      blueprintId: (input.blueprint as { blueprintId: string }).blueprintId,
      blueprintReleaseId: releaseId,
      runtimeState: "instantiated",
      accessPolicy: {
        mode: "selected_users",
        selectedUserIds: ["member-live-1"],
      },
      selectedUserCount: 1,
      appId,
      instantiatedBy: USER_ID,
      instantiatedAt: "2026-05-16T12:16:00.000Z",
    },
    releaseGraph: {
      schema: "accelerator.release_graph",
      version: 1,
      tenantId: TENANT_ID,
      portalId: PORTAL_ID,
      releaseId,
      nodes: [],
      edges: [],
      graphHash: release.blueprintHash,
    },
    hierarchy: { pages: [], blockCount: 0, subblockCount: 0 },
    appPackage: {
      schema: "accelerator.tenant_portal_app_package",
      version: 1,
      packageId: `package_${releaseId}`,
    },
    archivePromotion: null,
    negationAudit: {
      schema: "accelerator.tenant_portal_app_negation_audit",
      version: 1,
      packageId: `package_${releaseId}`,
      appId,
      productionReady: true,
      severity: "critical",
      blockingWeaknesses: [],
    },
    durableOutputs: buildDurableOutputs({ appId, artifactId, releaseId }),
    sharedWidgetSync: buildSharedWidgetSync({ appId, releaseId }),
    publishBarrier: {
      schema: "accelerator.temporal.portal_app_publish_barrier_activity_result",
      version: 1,
      appId,
      portalId: PORTAL_ID,
      releaseId,
      runtimeState: "published",
      publishedAt: "2026-05-16T12:16:00.000Z",
    },
  };
}

function buildDurableOutputs(args: { appId: string; artifactId: string; releaseId: string }) {
  return {
    schema: "accelerator.temporal.portal_app_durable_outputs_activity_result",
    version: 1,
    appId: args.appId,
    portalId: PORTAL_ID,
    persistedAt: "2026-05-16T12:16:00.000Z",
    artifact: {
      artifactId: args.artifactId,
      packageId: `package_${args.releaseId}`,
      appId: args.appId,
      tenantId: TENANT_ID,
      portalId: PORTAL_ID,
      releaseId: args.releaseId,
    },
    archivePromotion: {
      archive: {
        promotedAt: "2026-05-16T12:16:00.000Z",
      },
    },
    archiveVerification: {
      schema: "accelerator.tenant_portal_app_archive_verification_result",
      version: 1,
      valid: true,
      archiveByteLength: 128,
      archiveSha256: "sha256-test",
      bucket: "accelerator-portal-app-artifacts",
      key: `accelerator/${args.artifactId}.zip`,
      manifest: {},
      verifiedAssets: [],
    },
    artifactRecord: {
      artifactId: args.artifactId,
      packageId: `package_${args.releaseId}`,
      appId: args.appId,
      tenantId: TENANT_ID,
      portalId: PORTAL_ID,
      releaseId: args.releaseId,
      archiveKind: "zip_object_store_bundle",
      archiveMediaType: "application/zip",
      archiveByteLength: 128,
      archiveSha256: "sha256-test",
      objectStoreBucket: "accelerator-portal-app-artifacts",
      objectStoreKey: `accelerator/${args.artifactId}.zip`,
      objectStoreUri: `file:///tmp/${args.artifactId}.zip`,
      storageProvider: "filesystem",
      storageStatus: "stored",
      rollbackPointer: `artifact://${args.artifactId}@sha256-test`,
    },
    memberAccessPlan: {},
    memberAccessJobRecords: buildMemberAccessJobRecords(args.releaseId, args.appId),
    memberAccessActivation: {
      schema: "accelerator.tenant_portal_app_member_access_activation_result",
      version: 1,
      appId: args.appId,
      tenantId: TENANT_ID,
      portalId: PORTAL_ID,
      releaseId: args.releaseId,
      mode: "activated",
      activatedAt: "2026-05-16T12:16:00.000Z",
      entrypointHref: `/app/portal/${PORTAL_ID}?releaseId=${args.releaseId}`,
      invitationCount: 1,
      membershipCount: 1,
      relationshipTupleCount: 1,
      skippedCount: 0,
      failedCount: 0,
      jobResults: buildMemberAccessJobResults(args.releaseId, args.artifactId),
      productionReady: true,
    },
    sharedWidgetSyncPlan: {},
    sharedWidgetSyncJobRecords: [{ syncJobId: "sync-1", widgetId: "venture_summary", instanceId: "instance-1", status: "pending" }],
    sharedWidgetSync: buildSharedWidgetSync({ appId: args.appId, releaseId: args.releaseId }),
    persistedCounts: {
      artifacts: 1,
      memberAccessJobs: 3,
      sharedWidgetSyncJobs: 1,
    },
  };
}

function buildSharedWidgetSync(args: { appId: string; releaseId: string }) {
  return {
    schema: "accelerator.temporal.shared_widget_sync_activity_result",
    version: 1,
    appId: args.appId,
    portalId: PORTAL_ID,
    queuedWidgetCount: 1,
    queuedAt: "2026-05-16T12:16:00.000Z",
    syncPolicy: { widgets: [], releaseId: args.releaseId },
  };
}

function buildMemberAccessJobResults(releaseId: string, artifactId: string) {
  return ["invite", "membership", "relationship_tuple"].map((jobKind) => ({
    accessJobId: `access-${jobKind}-${releaseId}`,
    jobKind,
    targetUserId: "member-live-1",
    status: "completed",
    reason: null,
    artifactId,
  }));
}

function buildMemberAccessJobRecords(releaseId: string, appId: string) {
  return buildMemberAccessJobResults(releaseId, "artifact").map((result) => ({
    schema: "accelerator.portal_member_access_job_record",
    version: 1,
    accessJobId: result.accessJobId,
    tenantId: TENANT_ID,
    portalId: PORTAL_ID,
    releaseId,
    appId,
    jobKind: result.jobKind,
    targetUserId: result.targetUserId,
    email: "member-live-1@example.com",
    idempotencyKey: `access:${releaseId}:${result.jobKind}`,
    status: "completed",
    payload: {},
    createdAt: "2026-05-16T12:16:00.000Z",
    completedAt: "2026-05-16T12:16:00.000Z",
  }));
}

function authResult() {
  return {
    success: true,
    context: {
      user: {
        id: USER_ID,
        email: "operator@example.com",
      },
      supabase: {},
      tenant: {
        id: TENANT_ID,
        slug: "bfn-uoft",
        name: "BFN UofT",
        ownerUserId: USER_ID,
        status: "active",
        hostname: "bfn-uoft.lvh.me",
        domainKind: "subdomain",
        isPrimary: true,
      },
      tenantRole: "admin",
      isPlatformAdmin: false,
    },
  };
}

function buildPublishReadyManualDraft(generatedAt: string) {
  const draft = buildClientPortalSolutionDraft({
    tenantId: TENANT_ID,
    actorUserId: USER_ID,
    solutionSlug: "client-portal",
    sourceKinds: ["manual"],
    selectedWidgetIds: ["venture_summary"],
    generatedAt,
  });
  const sourceDraft = updateClientPortalSolutionDraftFromEditor({
    draft,
    actorUserId: USER_ID,
    update: {
      sourceMappings: [buildPortalSourceMapping({
        tenantId: TENANT_ID,
        sourceKind: "manual",
        objectClass: "client",
        fieldMappings: VENTURE_SUMMARY_MANUAL_FIELDS,
      })],
      updatedAt: generatedAt,
    },
  });
  return updateClientPortalSolutionDraftFromEditor({
    draft: sourceDraft,
    actorUserId: USER_ID,
    update: {
      connectorBindings: [connectedManualBinding(firstSourceMappingId(sourceDraft))],
      updatedAt: generatedAt,
    },
  });
}

function firstSourceMappingId(draft: ReturnType<typeof buildClientPortalSolutionDraft>) {
  const sourceMappingId = draft.sourceMappings[0]?.mappingId;
  if (!sourceMappingId) throw new Error("Expected publish-ready draft to include a source mapping.");
  return sourceMappingId;
}

function connectedManualBinding(sourceMappingId: string) {
  return {
    bindingId: "connector_binding_manual_clients",
    sourceKind: "manual" as const,
    displayName: "Manual client intake",
    connectionState: "connected" as const,
    primitiveRoute: "accelerator.source.capture" as const,
    metadata: {
      configuredBy: USER_ID,
      sourceRef: "manual://clients",
      sourceMappingId,
    },
  };
}

function buildPortalAppRuntime(releaseId: string) {
  return {
    schema: "accelerator.tenant_portal_app_runtime",
    version: 1,
    appId: `tenant_portal_app_${PORTAL_ID}`,
    tenantId: TENANT_ID,
    solutionId: "solution_client_portal",
    solutionSlug: "client-portal",
    blueprintReleaseId: releaseId,
    hierarchy: {
      portalId: PORTAL_ID,
      pages: [],
      blockCount: 0,
      subblockCount: 0,
    },
    login: {
      surface: "member_portal",
      accessPolicy: {
        allowTenantAdmins: false,
        mode: "selected_users",
        selectedUserIds: [MEMBER_ID],
        requiredRelationship: { relation: "can_read", objectType: "portal_object" },
      },
      selectedUserCount: 1,
    },
    sharedWidgets: { widgets: [] },
  };
}

function createSolutionsDb(existingRow?: Record<string, unknown>, options: {
  designSessionUpdateNoRows?: boolean;
} = {}) {
  return createSupabaseMock((state) => {
    if (state.table === "accelerator_solution_design_sessions" && state.action === "select") {
      return existingRow ? { data: existingRow } : { data: [] };
    }
    if (state.table === "accelerator_solution_design_sessions" && state.action === "upsert") {
      return { data: state.values };
    }
    if (state.table === "accelerator_solution_design_sessions" && state.action === "update") {
      if (options.designSessionUpdateNoRows) return { data: null };
      return { data: state.values };
    }
    if (state.table === "accelerator_primitive_runs" && state.action === "select") {
      return { data: null };
    }
    if (state.table === "accelerator_portal_instances" && state.action === "select") {
      const releaseId = readEqFilter(state.filters, "blueprint_release_id") ?? "release-test";
      const runtime = buildPortalAppRuntime(releaseId);
      return { data: {
        portal_instance_id: `portal_instance_${PORTAL_ID}`,
        tenant_id: TENANT_ID,
        portal_id: PORTAL_ID,
        solution_id: "solution_client_portal",
        solution_slug: "client-portal",
        blueprint_id: "client_portal.client-portal",
        blueprint_release_id: releaseId,
        runtime_state: "published",
        access_mode: runtime.login.accessPolicy.mode,
        selected_user_count: 1,
        access_policy_json: runtime.login.accessPolicy,
        app_runtime_json: runtime,
        instantiated_by: USER_ID,
        instantiated_at: "2026-05-16T12:16:00.000Z",
      } };
    }
    if (state.table === "accelerator_release_graph" && state.action === "select") {
      const releaseId = readEqFilter(state.filters, "release_id") ?? "release-test";
      return { data: {
        release_graph_id: `release_graph_${releaseId}`,
        tenant_id: TENANT_ID,
        portal_id: PORTAL_ID,
        release_id: releaseId,
        nodes_json: [],
        edges_json: [],
        graph_hash: "graph-hash-test",
        bound_at: "2026-05-16T12:16:00.000Z",
      } };
    }
    return { data: state.values ?? null };
  });
}

function readEqFilter(filters: Array<{ op: string; column?: string; value?: unknown }>, column: string) {
  const value = filters.find((filter) => filter.op === "eq" && filter.column === column)?.value;
  return typeof value === "string" ? value : null;
}

function toRow(draft: ReturnType<typeof buildClientPortalSolutionDraft>) {
  return {
    solution_design_session_id: draft.solutionDesignSessionId,
    tenant_id: draft.tenantId,
    solution_id: draft.solutionId,
    solution_slug: draft.solutionSlug,
    title: draft.title,
    solution_type: draft.solutionType,
    object_class: draft.objectClass,
    status: draft.status,
    portal_id: draft.portalId,
    blueprint_json: draft.blueprint,
    source_mappings_json: draft.sourceMappings,
    function_bindings_json: draft.functionBindings,
    connector_bindings_json: draft.connectorBindings,
    blueprint_release_json: draft.blueprintRelease,
    portal_instance_json: draft.portalInstance,
    release_graph_json: draft.releaseGraph,
    last_validation_json: draft.validation,
    metadata_json: draft.metadata,
    created_by: draft.createdBy,
    updated_by: draft.updatedBy,
    published_at: draft.publishedAt,
    created_at: "2026-05-16T12:15:00.000Z",
    updated_at: draft.updatedAt,
  };
}
