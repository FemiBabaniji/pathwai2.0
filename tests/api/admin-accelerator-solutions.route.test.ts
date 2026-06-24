import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildClientPortalSolutionDraft,
  updateClientPortalSolutionDraftFromEditor,
} from "@/lib/accelerator/solutions";
import { buildSolutionSourceIntakePlan } from "@/lib/accelerator/solutions/source-intake-contracts";
import { buildPortalSourceMapping, type PortalSourceFieldMapping } from "@/lib/accelerator/portal-builder";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

const {
  createTenantPortalMock,
  getDemoAdminClientMock,
  getAcceleratorTemporalClientMock,
  loadTenantPortalMock,
  requirePlatformAdminRequestMock,
  resolveTenantBySlugMock,
  temporalStartMock,
} = vi.hoisted(() => ({
  createTenantPortalMock: vi.fn(),
  getDemoAdminClientMock: vi.fn(),
  getAcceleratorTemporalClientMock: vi.fn(),
  loadTenantPortalMock: vi.fn(),
  requirePlatformAdminRequestMock: vi.fn(),
  resolveTenantBySlugMock: vi.fn(),
  temporalStartMock: vi.fn(),
}));

vi.mock("@/lib/platform-admin", () => ({
  requirePlatformAdminRequest: requirePlatformAdminRequestMock,
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/tenant/resolve", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/tenant/resolve")>();
  return {
    ...actual,
    resolveTenantBySlug: resolveTenantBySlugMock,
  };
});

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
const ADMIN_ID = "22222222-2222-4222-8222-222222222222";
const PORTAL_ID = "33333333-3333-4333-8333-333333333333";
const MEMBER_ID = "member-live-1";
const VENTURE_SUMMARY_AIRTABLE_FIELDS = [
  { sourceField: "startup_name", objectField: "startup.name", required: true, identity: true },
  { sourceField: "startup_one_liner", objectField: "startup.oneLiner", required: true, identity: false },
] as const satisfies readonly PortalSourceFieldMapping[];

describe("admin accelerator solutions API", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    process.env.ACCELERATOR_PUBLISH_INTENT_SECRET = "test-publish-intent-secret-0000000000000000";
    requirePlatformAdminRequestMock.mockResolvedValue({
      success: true,
      context: {
        user: {
          id: ADMIN_ID,
          email: "ops@coarray.com",
        },
        supabase: {},
        isPlatformAdmin: true,
        employeeEmail: "ops@coarray.com",
      },
    });
    resolveTenantBySlugMock.mockResolvedValue({
      id: TENANT_ID,
      slug: "bfn-uoft",
      name: "BFN UofT",
      ownerUserId: ADMIN_ID,
      status: "active",
      hostname: "bfn-uoft.lvh.me",
      domainKind: "subdomain",
      isPrimary: true,
    });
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

  it("requires a platform admin and creates an editor-grade client portal draft", async () => {
    const db = createSolutionsDb();
    getDemoAdminClientMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/admin/accelerator/solutions/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        title: "Investor room",
        solutionSlug: "investor-room",
        selectedWidgetIds: ["venture_summary", "documents"],
        sourceKinds: ["manual", "airtable"],
      }),
    }));
    const json = await response.json();

    expect(response.status, JSON.stringify(json)).toBe(201);
    expect(requirePlatformAdminRequestMock).toHaveBeenCalledTimes(1);
    expect(json).toMatchObject({
      tenant: { slug: "bfn-uoft" },
      solution: {
        solutionSlug: "investor-room",
        solutionType: "client_portal",
        objectClass: "client",
        blueprint: {
          portalKind: "client_portal",
          objectClass: "client",
        },
        sourceMappings: expect.any(Array),
        functionBindings: expect.any(Array),
        connectorBindings: expect.any(Array),
      },
    });
    expect(json.solution.sourceMappings.length).toBe(2);
    expect(findQuery(db.queries, "accelerator_solution_design_sessions", "upsert")).toBeTruthy();
  });

  it("creates a template-backed honoree member portal draft for the instantiation primitive", async () => {
    const db = createSolutionsDb();
    getDemoAdminClientMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/admin/accelerator/solutions/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        title: "Honoree member portal",
        solutionSlug: "honoree-member-portal",
        solutionType: "member_portal",
        objectClass: "honoree_member",
        selectedWidgetIds: ["founder_snapshot", "metric_strip", "documents", "latest_activity"],
        sourceKinds: ["manual", "csv", "portal_upload"],
        metadata: {
          portalTemplateKey: "accelerator.honoree_member_portfolio",
          templateIntent: "honoree_member_portfolio",
        },
      }),
    }));
    const json = await response.json();

    expect(response.status, JSON.stringify(json)).toBe(201);
    expect(json.solution).toMatchObject({
      solutionSlug: "honoree-member-portal",
      solutionType: "member_portal",
      objectClass: "honoree_member",
      blueprint: {
        portalKind: "member_portal",
        objectClass: "honoree_member",
      },
      metadata: {
        portalTemplateKey: "accelerator.honoree_member_portfolio",
        templateIntent: "honoree_member_portfolio",
      },
    });
    expect(json.solution.validation.ok).toBe(true);
    expect(json.solution.validation.routePlan.instantiate.primitiveId).toBe("accelerator.portal.instantiate_solution");
    expect(json.solution.sourceMappings.every((mapping: { objectClass: string }) => mapping.objectClass === "honoree_member")).toBe(true);
    expect(findQuery(db.queries, "accelerator_solution_design_sessions", "upsert", (query) => (
      (query.values as Record<string, unknown>).solution_type === "member_portal"
        && (query.values as Record<string, unknown>).object_class === "honoree_member"
    ))).toBeTruthy();
  });

  it("persists dev super-admin solution drafts without fake auth user foreign keys", async () => {
    requirePlatformAdminRequestMock.mockResolvedValueOnce({
      success: true,
      context: {
        user: {
          id: "00000000-0000-4000-8000-000000000099",
          email: "dev-super-admin@coarray.com",
          app_metadata: { provider: "coarray_dev_super_admin" },
        },
        supabase: {},
        isPlatformAdmin: true,
        employeeEmail: "dev-super-admin@coarray.com",
      },
    });
    const db = createSolutionsDb();
    getDemoAdminClientMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/admin/accelerator/solutions/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        title: "Demo tenant member portfolio",
        solutionSlug: "demo-tenant-member-portfolio",
        solutionType: "member_portal",
        objectClass: "member",
        selectedWidgetIds: ["founder_snapshot", "documents"],
        sourceKinds: ["manual"],
      }),
    }));

    expect(response.status).toBe(201);
    expect(findQuery(db.queries, "accelerator_solution_design_sessions", "upsert", (query) => {
      const values = query.values as Record<string, unknown>;
      return values.created_by === null && values.updated_by === null;
    })).toBeTruthy();
  });

  it("creates a real demo accelerator tenant for the solution draft dropdown", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "tenants" && state.action === "insert") {
        const values = state.values as Record<string, unknown>;
        return {
          data: {
            id: "44444444-4444-4444-8444-444444444444",
            name: values.name,
            slug: values.slug,
          },
        };
      }
      return { data: state.values ?? null };
    });
    getDemoAdminClientMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/admin/accelerator/tenants/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/tenants", {
      method: "POST",
      body: JSON.stringify({
        generatedAt: "2026-05-16T13:00:00.000Z",
        name: "Demo Tenant",
      }),
    }));
    const json = await response.json();

    expect(response.status, JSON.stringify(json)).toBe(201);
    expect(requirePlatformAdminRequestMock).toHaveBeenCalledTimes(1);
    expect(json).toMatchObject({
      productionReady: false,
      tenant: {
        initials: "DT",
        tenantEnvironment: "demo",
        tenantId: "44444444-4444-4444-8444-444444444444",
        tenantName: "Demo Tenant",
        tenantSlug: expect.stringMatching(/^demo-tenant-/),
        domains: [expect.objectContaining({
          dnsTarget: null,
          hostname: expect.stringMatching(/^demo-tenant-.+\.coarray\.com$/),
          kind: "subdomain",
          sslStatus: "active",
          verificationToken: null,
        })],
      },
      tenantEnvironment: "demo",
    });
    expect(findQuery(db.queries, "tenants", "insert", (query) => {
      const values = query.values as Record<string, unknown>;
      const metadata = values.metadata as Record<string, unknown>;
      return values.status === "active"
        && values.owner_user_id === null
        && metadata.vertical === "accelerator"
        && metadata.demo === true;
    })).toBeTruthy();
    expect(findQuery(db.queries, "tenant_domains", "insert", (query) => {
      const values = Array.isArray(query.values)
        ? query.values[0] as Record<string, unknown>
        : query.values as Record<string, unknown>;
      return values.hostname === `${json.tenant.tenantSlug}.coarray.com`
        && values.tenant_id === json.tenant.tenantId;
    })).toBeTruthy();
    expect(findQuery(db.queries, "fleets", "insert")).toBeTruthy();
    expect(findQuery(db.queries, "portal_templates", "insert")).toBeTruthy();
  });

  it("lets super admins provision explicit demo tenant domains through the tenant API", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "tenants" && state.action === "insert") {
        const values = state.values as Record<string, unknown>;
        return {
          data: {
            id: "55555555-5555-4555-8555-555555555555",
            name: values.name,
            slug: values.slug,
          },
        };
      }
      return { data: state.values ?? null };
    });
    getDemoAdminClientMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/admin/accelerator/tenants/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/tenants", {
      method: "POST",
      body: JSON.stringify({
        name: "Community Tenant",
        slug: "community-tenant",
        primaryHostname: "community.example.com",
        additionalHostnames: ["operators.example.com"],
      }),
    }));
    const json = await response.json();

    expect(response.status, JSON.stringify(json)).toBe(201);
    const domainInsert = findQuery(db.queries, "tenant_domains", "insert");
    expect(domainInsert?.values).toEqual(expect.arrayContaining([
      expect.objectContaining({
        hostname: "community.example.com",
        is_primary: true,
        kind: "custom",
        ssl_status: "pending",
        tenant_id: "55555555-5555-4555-8555-555555555555",
        dns_target: "community-tenant.coarray.com",
        verification_token: expect.stringMatching(/^coarray-domain-verification=community-tenant-/),
        verified_at: null,
      }),
      expect.objectContaining({
        hostname: "community-tenant.coarray.com",
        is_primary: false,
        kind: "subdomain",
        ssl_status: "active",
        tenant_id: "55555555-5555-4555-8555-555555555555",
        dns_target: null,
        verification_token: null,
      }),
      expect.objectContaining({
        hostname: "operators.example.com",
        is_primary: false,
        kind: "custom",
        ssl_status: "pending",
        tenant_id: "55555555-5555-4555-8555-555555555555",
        dns_target: "community-tenant.coarray.com",
        verification_token: expect.stringMatching(/^coarray-domain-verification=community-tenant-/),
      }),
    ]));
    expect(json.tenant.domains).toEqual(expect.arrayContaining([
      expect.objectContaining({
        dnsTarget: "community-tenant.coarray.com",
        hostname: "community.example.com",
        kind: "custom",
        sslStatus: "pending",
      }),
      expect.objectContaining({
        hostname: "community-tenant.coarray.com",
        kind: "subdomain",
        sslStatus: "active",
      }),
    ]));
  });

  it("persists full draft editor updates including layout, source mappings, and connector bindings", async () => {
    const draft = buildClientPortalSolutionDraft({
      tenantId: TENANT_ID,
      actorUserId: ADMIN_ID,
      solutionSlug: "client-portal",
      sourceKinds: ["manual"],
      generatedAt: "2026-05-16T13:00:00.000Z",
    });
    const db = createSolutionsDb(toRow(draft));
    getDemoAdminClientMock.mockReturnValue(db);
    const airtableMapping = buildPortalSourceMapping({
      tenantId: TENANT_ID,
      portalId: null,
      sourceKind: "airtable",
      objectClass: "client",
      fieldMappings: [{
        sourceField: "Company Name",
        objectField: "company",
        required: true,
        identity: false,
      }],
    });

    const { PATCH } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/route");
    const response = await PATCH(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal", {
      method: "PATCH",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        expectedUpdatedAt: draft.updatedAt,
        title: "Client portal configured",
        selectedWidgetIds: ["venture_summary", "documents"],
        sourceMappings: [airtableMapping],
        connectorBindings: [{
          bindingId: "connector_binding_airtable_clients",
          sourceKind: "airtable",
          displayName: "Clients Airtable",
          connectionState: "needs_credentials",
          primitiveRoute: "accelerator.source.capture",
          metadata: { credentialsRef: "vault://airtable/client-base" },
        }],
        layout: {
          kind: "grid_v1",
          columns: 12,
          rowHeight: 32,
          breakpoints: {
            desktop: [],
            tablet: [],
            mobile: [],
          },
        },
        metadata: { designSystem: "super_admin_v1" },
        updatedAt: draft.updatedAt,
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status, JSON.stringify(json)).toBe(200);
    expect(json.solution).toMatchObject({
      title: "Client portal configured",
      selectedWidgetIds: ["venture_summary", "documents"],
      sourceKinds: ["airtable"],
      metadata: {
        designSystem: "super_admin_v1",
      },
      connectorBindings: [{
        bindingId: "connector_binding_airtable_clients",
        metadata: { credentialsRef: "vault://airtable/client-base" },
      }],
    });
    expect(json.solution.blueprint.pages[0].layout.kind).toBe("grid_v1");
    const update = findQuery(db.queries, "accelerator_solution_design_sessions", "update");
    expect(update?.values).toMatchObject({
      status: "validated",
      updated_by: ADMIN_ID,
    });
    expect((update?.values as Record<string, unknown> | undefined)?.updated_at).not.toBe(draft.updatedAt);
    expect(update?.filters).toEqual(expect.arrayContaining([
      expect.objectContaining({ column: "status", value: draft.status }),
      expect.objectContaining({ column: "updated_at", value: draft.updatedAt }),
    ]));
  });

  it("rejects stale super admin editor saves with a status and updatedAt CAS guard", async () => {
    const draft = buildClientPortalSolutionDraft({
      tenantId: TENANT_ID,
      actorUserId: ADMIN_ID,
      solutionSlug: "client-portal",
      sourceKinds: ["manual"],
      generatedAt: "2026-05-16T13:02:00.000Z",
    });
    const db = createSolutionsDb(toRow(draft), { designSessionUpdateNoRows: true });
    getDemoAdminClientMock.mockReturnValue(db);

    const { PATCH } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/route");
    const response = await PATCH(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal", {
      method: "PATCH",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        expectedUpdatedAt: "2026-05-16T00:00:00.000Z",
        title: "Stale editor write",
        updatedAt: "2026-05-16T13:02:30.000Z",
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status).toBe(409);
    expect(json.error).toContain("expectedUpdatedAt");
    expect(findQuery(db.queries, "accelerator_solution_design_sessions", "update")).toBeFalsy();
  });

  it("validates a candidate draft without creating portals, releases, or primitive runs", async () => {
    const draft = buildClientPortalSolutionDraft({
      tenantId: TENANT_ID,
      actorUserId: ADMIN_ID,
      solutionSlug: "client-portal",
      sourceKinds: ["manual"],
      generatedAt: "2026-05-16T13:10:00.000Z",
    });
    const db = createSolutionsDb(toRow(draft));
    getDemoAdminClientMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/validate/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/validate", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        selectedWidgetIds: ["venture_summary", "documents", "latest_activity"],
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.preview).toEqual({
      createsPortal: false,
      persistsDraft: false,
      publishesRelease: false,
      runsPrimitive: false,
    });
    expect(json.validation.ok).toBe(true);
    expect(createTenantPortalMock).not.toHaveBeenCalled();
    expect(findQuery(db.queries, "accelerator_solution_design_sessions", "upsert")).toBeFalsy();
    expect(findQuery(db.queries, "accelerator_primitive_runs", "upsert")).toBeFalsy();
  });

  it("updates connector bindings through a dedicated super admin endpoint", async () => {
    const draft = buildClientPortalSolutionDraft({
      tenantId: TENANT_ID,
      actorUserId: ADMIN_ID,
      solutionSlug: "client-portal",
      sourceKinds: ["airtable"],
      generatedAt: "2026-05-16T13:15:00.000Z",
    });
    const db = createSolutionsDb(toRow(draft));
    getDemoAdminClientMock.mockReturnValue(db);

    const { PATCH } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/connectors/route");
    const response = await PATCH(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/connectors", {
      method: "PATCH",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        expectedUpdatedAt: draft.updatedAt,
        updatedAt: draft.updatedAt,
        connectorBindings: [{
          bindingId: "connector_binding_airtable_clients",
          sourceKind: "airtable",
          displayName: "Clients Airtable",
          connectionState: "connected",
          primitiveRoute: "accelerator.source.capture",
          metadata: { credentialsRef: "vault://airtable/client-base" },
        }],
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.solution.connectorBindings).toEqual([
      expect.objectContaining({
        bindingId: "connector_binding_airtable_clients",
        connectionState: "connected",
        metadata: { credentialsRef: "vault://airtable/client-base" },
      }),
    ]);
    const update = findQuery(db.queries, "accelerator_solution_design_sessions", "update", (query) => (
      query.filters.some((filter) => filter.column === "status" && filter.value === draft.status)
        && query.filters.some((filter) => filter.column === "updated_at" && filter.value === draft.updatedAt)
    ));
    expect(update).toBeTruthy();
    expect((update?.values as Record<string, unknown> | undefined)?.updated_at).not.toBe(draft.updatedAt);
  });

  it("blocks connector binding updates after a draft leaves editable statuses", async () => {
    const draft = {
      ...buildClientPortalSolutionDraft({
        tenantId: TENANT_ID,
        actorUserId: ADMIN_ID,
        solutionSlug: "client-portal",
        sourceKinds: ["airtable"],
        generatedAt: "2026-05-16T13:16:00.000Z",
      }),
      status: "failed" as const,
    };
    const db = createSolutionsDb(toRow(draft));
    getDemoAdminClientMock.mockReturnValue(db);

    const { PATCH } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/connectors/route");
    const response = await PATCH(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/connectors", {
      method: "PATCH",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        connectorBindings: [],
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status).toBe(409);
    expect(json.error).toContain("Only draft or validated solutions can be edited");
    expect(findQuery(db.queries, "accelerator_solution_design_sessions", "upsert")).toBeFalsy();
  });

  it("persists source intake questionnaire metadata back into source mappings", async () => {
    const draft = buildClientPortalSolutionDraft({
      tenantId: TENANT_ID,
      actorUserId: ADMIN_ID,
      solutionSlug: "client-portal",
      sourceKinds: ["manual"],
      selectedWidgetIds: ["venture_summary"],
      generatedAt: "2026-05-16T13:18:00.000Z",
    });
    const plan = buildSolutionSourceIntakePlan({
      objectClass: draft.objectClass,
      portalId: draft.portalId,
      solutionSlug: draft.solutionSlug,
      sourceMappings: draft.sourceMappings,
      tenantId: draft.tenantId,
      title: draft.title,
      widgetContracts: [{
        blockId: "portal_builder.block.venture_summary",
        dataMappingPaths: ["datapack.client.company"],
        instanceId: "client_portal.block.venture_summary",
        mappingMode: "direct",
        projectionPrimitiveId: "accelerator.query.widget.venture_summary",
        runtimeFieldPaths: ["client.company"],
        runtimeKind: "descriptive_read_model",
        sourceBindingKind: "manual",
        widgetId: "venture_summary",
      }],
    });
    const editedSections = plan.questionnaire.sections.map((section) => ({
      ...section,
      blocks: section.blocks.map((block) => block.kind === "request"
        ? {
            ...block,
            fields: block.fields.map((field) => ({
              ...field,
              label: "Legal company name",
              required: true,
              metadata: {
                sourceMapping: {
                  ...field.metadata?.sourceMapping,
                  objectField: "legalName",
                  sourceField: "legal_name",
                },
              },
            })),
          }
        : block),
    }));
    const db = createSolutionsDb(toRow(draft));
    getDemoAdminClientMock.mockReturnValue(db);

    const { PATCH } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/route");
    const response = await PATCH(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal", {
      method: "PATCH",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        expectedUpdatedAt: draft.updatedAt,
        sourceIntakeSections: editedSections,
        sourceMappings: draft.sourceMappings,
        connectorBindings: draft.connectorBindings,
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status, JSON.stringify(json)).toBe(200);
    expect(json.solution.sourceMappings[0].fieldMappings).toEqual(expect.arrayContaining([
      expect.objectContaining({
        objectField: "legalName",
        sourceField: "legal_name",
        required: true,
      }),
    ]));
    expect(json.solution.metadata.solution_source_intake_plan.blockString).toContain("target=\"client.legalName\"");
    expect(json.solution.metadata.solution_source_intake_plan.blockString).toContain("widgets=\"venture_summary\"");
  });

  it("creates and binds a tenant portal before signed publish review", async () => {
    const draft = buildPublishReadyManualDraft("2026-05-16T13:19:00.000Z");
    const db = createSolutionsDb(toRow(draft));
    getDemoAdminClientMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/portal/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/portal", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        expectedUpdatedAt: draft.updatedAt,
        boundAt: draft.updatedAt,
        portalCreateIdempotencyKey: draft.solutionDesignSessionId,
        portalName: "Fresh client portal",
        connectorBindings: draft.connectorBindings,
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status, JSON.stringify(json)).toBe(201);
    expect(createTenantPortalMock).toHaveBeenCalledWith(expect.objectContaining({
      db,
      name: "Fresh client portal",
      source: "super_admin_solution_portal_create",
    }));
    const createAudit = findQuery(db.queries, "admin_audit_events", "insert", (query) => {
      const values = query.values as Record<string, unknown>;
      const metadata = values.metadata_json as Record<string, unknown>;
      return values.action === "accelerator.solution_portal_create.authorized"
        && values.actor_user_id === ADMIN_ID
        && values.target_tenant_id === TENANT_ID
        && metadata.solutionSlug === "client-portal"
        && metadata.portalName === "Fresh client portal";
    });
    const portalCreateIntentInsert = findQuery(db.queries, "accelerator_solution_portal_create_intents", "insert", (query) => (
      (query.values as Record<string, unknown>).idempotency_key === draft.solutionDesignSessionId
    ));
    expect(createAudit).toBeTruthy();
    expect(portalCreateIntentInsert).toBeTruthy();
    expect(db.queries.indexOf(createAudit!)).toBeLessThan(db.queries.indexOf(portalCreateIntentInsert!));
    expect(findQuery(db.queries, "accelerator_solution_portal_create_intents", "update", (query) => (
      (query.values as Record<string, unknown>).portal_id === PORTAL_ID
    ))).toBeTruthy();
    expect(json.solution).toMatchObject({
      portalId: PORTAL_ID,
      status: "validated",
    });
    const portalBindUpdate = findQuery(db.queries, "accelerator_solution_design_sessions", "update", (query) => (
      (query.values as Record<string, unknown>).portal_id === PORTAL_ID
        && query.filters.some((filter) => filter.column === "updated_at" && filter.value === draft.updatedAt)
    ));
    expect(portalBindUpdate).toBeTruthy();
    expect(db.queries.indexOf(createAudit!)).toBeLessThan(db.queries.indexOf(portalBindUpdate!));
    expect((portalBindUpdate?.values as Record<string, unknown> | undefined)?.updated_at).not.toBe(draft.updatedAt);
  });

  it("does not create or bind through the standalone portal route when the create-app audit write fails", async () => {
    const draft = buildPublishReadyManualDraft("2026-05-16T13:19:10.000Z");
    const db = createSolutionsDb(toRow(draft), {
      auditErrorAction: "accelerator.solution_portal_create.authorized",
    });
    getDemoAdminClientMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/portal/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/portal", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        expectedUpdatedAt: draft.updatedAt,
        portalCreateIdempotencyKey: draft.solutionDesignSessionId,
        portalName: "Fresh client portal",
        connectorBindings: draft.connectorBindings,
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status).toBe(500);
    expect(json.error).toContain("forced audit failure");
    expect(createTenantPortalMock).not.toHaveBeenCalled();
    expect(findQuery(db.queries, "accelerator_solution_portal_create_intents", "insert")).toBeFalsy();
    expect(findQuery(db.queries, "accelerator_solution_portal_create_intents", "update")).toBeFalsy();
    expect(findQuery(db.queries, "accelerator_solution_design_sessions", "update", (query) => (
      (query.values as Record<string, unknown>).portal_id === PORTAL_ID
    ))).toBeFalsy();
  });

  it("rejects demo tenants before the standalone portal route can create or bind portal state", async () => {
    resolveTenantBySlugMock.mockResolvedValueOnce({
      id: TENANT_ID,
      slug: "demo-tenant",
      name: "Demo Tenant",
      ownerUserId: ADMIN_ID,
      status: "active",
      hostname: "demo-tenant.lvh.me",
      domainKind: "subdomain",
      isPrimary: true,
      metadata: { demo: true },
    });
    const draft = buildPublishReadyManualDraft("2026-05-16T13:19:20.000Z");
    const db = createSolutionsDb(toRow(draft));
    getDemoAdminClientMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/portal/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/portal", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "demo-tenant",
        expectedUpdatedAt: draft.updatedAt,
        portalCreateIdempotencyKey: draft.solutionDesignSessionId,
        portalName: "Fresh client portal",
        connectorBindings: draft.connectorBindings,
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status).toBe(409);
    expect(json.error).toContain("Demo tenants cannot");
    expect(createTenantPortalMock).not.toHaveBeenCalled();
    expect(findQuery(db.queries, "admin_audit_events", "insert")).toBeFalsy();
    expect(findQuery(db.queries, "accelerator_solution_portal_create_intents", "insert")).toBeFalsy();
    expect(findQuery(db.queries, "accelerator_solution_design_sessions", "update")).toBeFalsy();
  });

  it("recovers a created portal from an existing create intent and binds the draft without creating another portal", async () => {
    const draft = buildPublishReadyManualDraft("2026-05-16T13:19:30.000Z");
    const db = createSolutionsDb(toRow(draft), {
      portalCreateIntent: {
        idempotency_key: draft.solutionDesignSessionId,
        portal_id: PORTAL_ID,
        portal_name: "Fresh client portal",
        portal_slug: "client-portal-retry",
        status: "created",
      },
    });
    getDemoAdminClientMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/portal/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/portal", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        expectedUpdatedAt: draft.updatedAt,
        portalCreateIdempotencyKey: draft.solutionDesignSessionId,
        portalName: "Fresh client portal",
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status, JSON.stringify(json)).toBe(201);
    expect(loadTenantPortalMock).toHaveBeenCalledWith(db, TENANT_ID, PORTAL_ID);
    expect(createTenantPortalMock).not.toHaveBeenCalled();
    expect(json.solution.portalId).toBe(PORTAL_ID);
  });

  it("marks a portal create intent failed when portal creation throws so retries are not stuck creating", async () => {
    const draft = buildPublishReadyManualDraft("2026-05-16T13:19:35.000Z");
    const db = createSolutionsDb(toRow(draft));
    getDemoAdminClientMock.mockReturnValue(db);
    createTenantPortalMock.mockRejectedValueOnce(new Error("seed failed"));

    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/portal/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/portal", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        expectedUpdatedAt: draft.updatedAt,
        portalCreateIdempotencyKey: draft.solutionDesignSessionId,
        portalName: "Fresh client portal",
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status).toBe(409);
    expect(json.error).toContain("seed failed");
    expect(findQuery(db.queries, "accelerator_solution_portal_create_intents", "update", (query) => (
      (query.values as Record<string, unknown>).status === "failed"
        && String((query.values as Record<string, unknown>).error_message).includes("seed failed")
    ))).toBeTruthy();
  });

  it("retries a failed portal create intent with the original idempotency key", async () => {
    const draft = buildPublishReadyManualDraft("2026-05-16T13:19:37.000Z");
    const db = createSolutionsDb(toRow(draft), {
      portalCreateIntent: {
        idempotency_key: draft.solutionDesignSessionId,
        portal_id: null,
        portal_name: "Old failed portal",
        portal_slug: "client-portal-old-failed",
        status: "failed",
        error_message: "seed failed",
      },
    });
    getDemoAdminClientMock.mockReturnValue(db);
    createTenantPortalMock.mockResolvedValueOnce({ id: PORTAL_ID, slug: "client-portal-retry-normalized" });

    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/portal/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/portal", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        expectedUpdatedAt: draft.updatedAt,
        portalCreateIdempotencyKey: draft.solutionDesignSessionId,
        portalName: "Fresh client portal",
        portalSlug: "client-portal-retry",
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status, JSON.stringify(json)).toBe(201);
    expect(createTenantPortalMock).toHaveBeenCalledWith(expect.objectContaining({
      name: "Fresh client portal",
      slug: "client-portal-retry",
    }));
    expect(findQuery(db.queries, "accelerator_solution_portal_create_intents", "update", (query) => (
      (query.values as Record<string, unknown>).status === "creating"
        && (query.values as Record<string, unknown>).error_message === null
        && (query.values as Record<string, unknown>).portal_slug === "client-portal-retry"
    ))).toBeTruthy();
    expect(findQuery(db.queries, "accelerator_solution_portal_create_intents", "update", (query) => (
      (query.values as Record<string, unknown>).status === "created"
        && (query.values as Record<string, unknown>).portal_id === PORTAL_ID
        && (query.values as Record<string, unknown>).portal_slug === "client-portal-retry-normalized"
    ))).toBeTruthy();
  });

  it("does not recover a portal create intent by slug when portal_id is missing", async () => {
    const draft = buildPublishReadyManualDraft("2026-05-16T13:19:37.250Z");
    const db = createSolutionsDb(toRow(draft), {
      engagementBySlug: {
        id: "unrelated-existing-portal",
        tenant_id: TENANT_ID,
        slug: "client-portal-existing",
        source: "manual",
      },
      portalCreateIntent: {
        idempotency_key: draft.solutionDesignSessionId,
        portal_id: null,
        portal_name: "Crashed portal",
        portal_slug: "client-portal-existing",
        status: "failed",
        error_message: "worker crashed before recording portal_id",
      },
    });
    getDemoAdminClientMock.mockReturnValue(db);
    createTenantPortalMock.mockResolvedValueOnce({ id: PORTAL_ID, slug: "client-portal-existing-2" });

    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/portal/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/portal", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        expectedUpdatedAt: draft.updatedAt,
        portalCreateIdempotencyKey: draft.solutionDesignSessionId,
        portalName: "Fresh client portal",
        portalSlug: "client-portal-existing",
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status, JSON.stringify(json)).toBe(201);
    expect(createTenantPortalMock).toHaveBeenCalledWith(expect.objectContaining({
      slug: "client-portal-existing",
    }));
    expect(json.solution.portalId).toBe(PORTAL_ID);
    expect(findQuery(db.queries, "engagements", "select", (query) => (
      query.filters.some((filter) => filter.column === "slug" && filter.value === "client-portal-existing")
    ))).toBeFalsy();
  });

  it("takes over a stale creating portal intent with an updatedAt lease before retrying", async () => {
    const draft = buildPublishReadyManualDraft("2026-05-16T13:19:37.500Z");
    const staleUpdatedAt = "2000-01-01T00:00:00.000Z";
    const db = createSolutionsDb(toRow(draft), {
      portalCreateIntent: {
        idempotency_key: draft.solutionDesignSessionId,
        portal_id: null,
        portal_name: "Stale portal",
        portal_slug: "client-portal-stale",
        status: "creating",
        updated_at: staleUpdatedAt,
      },
    });
    getDemoAdminClientMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/portal/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/portal", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        expectedUpdatedAt: draft.updatedAt,
        portalCreateIdempotencyKey: draft.solutionDesignSessionId,
        portalName: "Fresh client portal",
        portalSlug: "client-portal-stale-retry",
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status, JSON.stringify(json)).toBe(201);
    expect(createTenantPortalMock).toHaveBeenCalledWith(expect.objectContaining({
      slug: "client-portal-stale",
    }));
    expect(findQuery(db.queries, "accelerator_solution_portal_create_intents", "update", (query) => (
      (query.values as Record<string, unknown>).status === "creating"
        && query.filters.some((filter) => filter.column === "status" && filter.value === "creating")
        && query.filters.some((filter) => filter.column === "updated_at" && filter.value === staleUpdatedAt)
    ))).toBeTruthy();
  });

  it("does not let a superseded portal create worker clobber the active intent terminal state", async () => {
    const draft = buildPublishReadyManualDraft("2026-05-16T13:19:37.750Z");
    const db = createSolutionsDb(toRow(draft), { portalCreateIntentCreatedUpdateNoRows: true });
    getDemoAdminClientMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/portal/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/portal", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        expectedUpdatedAt: draft.updatedAt,
        portalCreateIdempotencyKey: draft.solutionDesignSessionId,
        portalName: "Fresh client portal",
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status).toBe(409);
    expect(json.error).toContain("lease changed");
    expect(findQuery(db.queries, "accelerator_solution_portal_create_intents", "update", (query) => (
      (query.values as Record<string, unknown>).status === "created"
        && query.filters.some((filter) => filter.column === "status" && filter.value === "creating")
    ))).toBeTruthy();
    expect(findQuery(db.queries, "engagements", "delete", (query) => (
      query.filters.some((filter) => filter.column === "id" && filter.value === PORTAL_ID)
        && query.filters.some((filter) => filter.column === "source" && filter.value === "super_admin_solution_portal_create")
    ))).toBeTruthy();
  });

  it("reloads a concurrent portal create intent instead of surfacing a raw unique conflict", async () => {
    const draft = buildPublishReadyManualDraft("2026-05-16T13:19:38.000Z");
    const db = createSolutionsDb(toRow(draft), {
      portalCreateIntentInsertError: new Error("duplicate key value violates unique constraint"),
      portalCreateIntentSelects: [
        null,
        {
          idempotency_key: draft.solutionDesignSessionId,
          portal_id: PORTAL_ID,
          portal_name: "Fresh client portal",
          portal_slug: "client-portal-race",
          status: "created",
        },
      ],
    });
    getDemoAdminClientMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/portal/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/portal", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        expectedUpdatedAt: draft.updatedAt,
        portalCreateIdempotencyKey: draft.solutionDesignSessionId,
        portalName: "Fresh client portal",
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status, JSON.stringify(json)).toBe(201);
    expect(createTenantPortalMock).not.toHaveBeenCalled();
    expect(loadTenantPortalMock).toHaveBeenCalledWith(db, TENANT_ID, PORTAL_ID);
    expect(json.solution.portalId).toBe(PORTAL_ID);
  });

  it("guards portal binding with the current draft updatedAt", async () => {
    const draft = buildPublishReadyManualDraft("2026-05-16T13:19:40.000Z");
    const db = createSolutionsDb(toRow(draft));
    getDemoAdminClientMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/portal/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/portal", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        expectedUpdatedAt: "2026-05-16T00:00:00.000Z",
        portalCreateIdempotencyKey: draft.solutionDesignSessionId,
        portalName: "Fresh client portal",
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status).toBe(409);
    expect(json.error).toContain("expectedUpdatedAt");
    expect(createTenantPortalMock).not.toHaveBeenCalled();
  });

  it("uses a CAS save after portal creation so a concurrent draft edit cannot be overwritten", async () => {
    const draft = buildPublishReadyManualDraft("2026-05-16T13:19:42.000Z");
    const db = createSolutionsDb(toRow(draft), { designSessionUpdateNoRows: true });
    getDemoAdminClientMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/portal/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/portal", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        expectedUpdatedAt: draft.updatedAt,
        portalCreateIdempotencyKey: draft.solutionDesignSessionId,
        portalName: "Fresh client portal",
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status).toBe(409);
    expect(json.error).toContain("changed before save");
    expect(createTenantPortalMock).toHaveBeenCalled();
    expect(findQuery(db.queries, "accelerator_solution_design_sessions", "update", (query) => (
      (query.values as Record<string, unknown>).portal_id === PORTAL_ID
        && query.filters.some((filter) => filter.column === "updated_at" && filter.value === draft.updatedAt)
    ))).toBeTruthy();
  });

  it("blocks dev super-admin portal creation instead of writing fake auth ids into portal rows", async () => {
    requirePlatformAdminRequestMock.mockResolvedValueOnce({
      success: true,
      context: {
        user: {
          id: "00000000-0000-4000-8000-000000000099",
          email: "dev-super-admin@coarray.com",
          app_metadata: { provider: "coarray_dev_super_admin" },
        },
        supabase: {},
        isPlatformAdmin: true,
        employeeEmail: "dev-super-admin@coarray.com",
      },
    });
    const draft = buildPublishReadyManualDraft("2026-05-16T13:19:45.000Z");
    const db = createSolutionsDb(toRow(draft));
    getDemoAdminClientMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/portal/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/portal", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        expectedUpdatedAt: draft.updatedAt,
        portalCreateIdempotencyKey: draft.solutionDesignSessionId,
        portalName: "Dev portal",
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status).toBe(400);
    expect(json.error).toContain("real platform admin user");
    expect(createTenantPortalMock).not.toHaveBeenCalled();
  });

  it("requires signed production publish intent before super admin publish creates runtime state", async () => {
    const draft = buildPublishReadyAirtableDraft("2026-05-16T13:20:00.000Z");
    const db = createSolutionsDb(toRow(draft));
    getDemoAdminClientMock.mockReturnValue(db);
    temporalStartMock.mockClear();

    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/publish/route");
    const blocked = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/publish", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        expectedUpdatedAt: draft.updatedAt,
        portalId: PORTAL_ID,
        accessMode: "selected_users",
        selectedUserIds: [MEMBER_ID],
        connectorBindings: [{
          bindingId: "connector_binding_airtable_clients",
          sourceKind: "airtable",
          displayName: "Clients Airtable",
          connectionState: "connected",
          primitiveRoute: "accelerator.source.capture",
          metadata: {
            credentialsRef: "vault://airtable/client-base",
            configuredBy: ADMIN_ID,
            sourceMappingId: draft.sourceMappings[0]?.mappingId,
          },
        }],
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });

    expect(blocked.status).toBe(400);
    expect(requirePlatformAdminRequestMock).toHaveBeenCalledTimes(1);
    expect(createTenantPortalMock).not.toHaveBeenCalled();

    const publishBody = await buildSignedPublishRequestBody({
      tenantSlug: "bfn-uoft",
      expectedUpdatedAt: draft.updatedAt,
      portalId: PORTAL_ID,
      accessMode: "selected_users",
      selectedUserIds: [MEMBER_ID],
      publishedAt: "body_timestamp_must_not_control_signed_release",
      connectorBindings: [{
        bindingId: "connector_binding_airtable_clients",
        sourceKind: "airtable",
        displayName: "Clients Airtable",
        connectionState: "connected",
        primitiveRoute: "accelerator.source.capture",
        metadata: {
          credentialsRef: "vault://airtable/client-base",
          configuredBy: ADMIN_ID,
          sourceMappingId: draft.sourceMappings[0]?.mappingId,
        },
      }],
    });
    const signedIntent = publishBody.publishIntent as unknown as {
      evidenceHash: string;
      intentId: string;
      evidence: { release: { generatedAppUrl: string; generatedAppUrlScope: string; publishedAt: string; releaseId: string; releaseProvenanceHash: string } };
    };
    expect(signedIntent.evidence.release.generatedAppUrlScope).toBe("release_scoped_preflight");
    expect(signedIntent.evidence.release.generatedAppUrl).toContain(`?releaseId=${signedIntent.evidence.release.releaseId}`);
    expect(findQuery(db.queries, "admin_audit_events", "insert", (query) => {
      const values = query.values as Record<string, unknown>;
      const metadata = values.metadata_json as Record<string, unknown>;
      return values.action === "accelerator.solution_publish_intent.issued"
        && values.actor_user_id === ADMIN_ID
        && values.target_tenant_id === TENANT_ID
        && metadata.publishIntentId === signedIntent.intentId
        && metadata.releaseId === signedIntent.evidence.release.releaseId
        && metadata.generatedAppUrl === signedIntent.evidence.release.generatedAppUrl;
    })).toBeTruthy();
    const published = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/publish", {
      method: "POST",
      body: JSON.stringify(publishBody),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await published.json();

    expect(published.status, JSON.stringify(json)).toBe(200);
    expect(requirePlatformAdminRequestMock).toHaveBeenCalledTimes(3);
    expect(createTenantPortalMock).not.toHaveBeenCalled();
    expect(loadTenantPortalMock).toHaveBeenCalledWith(db, TENANT_ID, PORTAL_ID);
    expect(findQuery(db.queries, "admin_audit_events", "insert", (query) => {
      const values = query.values as Record<string, unknown>;
      const metadata = values.metadata_json as Record<string, unknown>;
      return values.action === "accelerator.solution_publish_intent.executed"
        && values.actor_user_id === ADMIN_ID
        && values.target_tenant_id === TENANT_ID
        && metadata.publishIntentId === signedIntent.intentId
        && metadata.publishIntentEvidenceHash === signedIntent.evidenceHash
        && metadata.releaseId === signedIntent.evidence.release.releaseId;
    })).toBeTruthy();
    expect(json).toMatchObject({
      solution: {
        status: "published",
        portalId: PORTAL_ID,
      },
      primitiveRunId: expect.any(String),
      temporal: {
        runId: "temporal-run-1",
        workflowType: "accelerator.workflow.portal_app_provisioning",
      },
      generatedAppUrl: expect.stringContaining(`/app/portal/${PORTAL_ID}`),
      portalInstance: {
        portalId: PORTAL_ID,
        runtimeState: "published",
      },
      portalApp: {
        appId: expect.any(String),
        blueprintReleaseId: expect.any(String),
      },
      dataSources: [{
        sourceKind: "airtable",
        connectionState: "connected",
        credentialsRef: "vault://airtable/client-base",
      }],
      packageArtifact: {
        objectStoreKey: expect.stringContaining(".zip"),
        archiveSha256: expect.any(String),
      },
      memberAccess: {
        productionReady: true,
      },
      sharedWidgetSync: {
        status: "queued",
      },
    });
    const workflowOptions = temporalStartMock.mock.calls[0]?.[1] as {
      args: [Record<string, unknown>];
      workflowId: string;
    };
    expect(temporalStartMock).toHaveBeenCalledWith("acceleratorWorkflowPortalAppProvisioning", expect.objectContaining({
      workflowId: expect.stringContaining("accelerator.workflow.portal_app_provisioning"),
    }));
    expect(workflowOptions.workflowId).toContain(signedIntent.evidenceHash.slice(0, 24));
    const workflowInput = workflowOptions.args[0];
    expect(workflowInput.publishIntentEvidenceHash).toBe(signedIntent.evidenceHash);
    expect(workflowInput.publishIntentId).toBe(signedIntent.intentId);
    expect((workflowInput.blueprintRelease as { releaseId?: string; publishedAt?: string; releaseProvenanceHash?: string })).toMatchObject({
      releaseId: signedIntent.evidence.release.releaseId,
      publishedAt: signedIntent.evidence.release.publishedAt,
      releaseProvenanceHash: signedIntent.evidence.release.releaseProvenanceHash,
    });
    expect(workflowInput.accessPolicy).toMatchObject({
      allowTenantAdmins: false,
      mode: "selected_users",
      selectedUserIds: [MEMBER_ID],
      requiredRelationship: { relation: "can_read", objectType: "portal_object" },
    });
    expect(findQuery(db.queries, "accelerator_solution_design_sessions", "update", (query) => (
      (query.values as Record<string, unknown>).status === "publishing"
        && query.filters.some((filter) => filter.column === "updated_at" && filter.value === draft.updatedAt)
    ))).toBeTruthy();
    expect(findQuery(db.queries, "accelerator_solution_design_sessions", "update", (query) => (
      (query.values as Record<string, unknown>).status === "published"
        && query.filters.some((filter) => filter.column === "updated_at" && filter.value === signedIntent.evidence.release.publishedAt)
    ))).toBeTruthy();
    expect(findQuery(db.queries, "accelerator_solution_releases", "upsert")).toBeTruthy();
  });

  it("does not issue a signed publish intent when the durable admin audit write fails", async () => {
    const draft = buildPublishReadyAirtableDraft("2026-05-16T13:22:00.000Z");
    const db = createSolutionsDb(toRow(draft), {
      auditErrorAction: "accelerator.solution_publish_intent.issued",
    });
    getDemoAdminClientMock.mockReturnValue(db);
    temporalStartMock.mockClear();

    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/publish-intent/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/publish-intent", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        expectedUpdatedAt: draft.updatedAt,
        portalId: PORTAL_ID,
        accessMode: "selected_users",
        selectedUserIds: [MEMBER_ID],
        connectorBindings: [{
          bindingId: "connector_binding_airtable_clients",
          sourceKind: "airtable",
          displayName: "Clients Airtable",
          connectionState: "connected",
          primitiveRoute: "accelerator.source.capture",
          metadata: {
            credentialsRef: "vault://airtable/client-base",
            configuredBy: ADMIN_ID,
            sourceMappingId: draft.sourceMappings[0]?.mappingId,
          },
        }],
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status).toBe(500);
    expect(json.error).toContain("forced audit failure");
    expect(json.publishIntent).toBeUndefined();
    expect(findQuery(db.queries, "admin_audit_events", "insert", (query) => (
      (query.values as Record<string, unknown>).action === "accelerator.solution_publish_intent.issued"
    ))).toBeTruthy();
    expect(temporalStartMock).not.toHaveBeenCalled();
  });

  it("does not claim or provision a signed publish when the execution audit write fails", async () => {
    const draft = buildPublishReadyAirtableDraft("2026-05-16T13:22:30.000Z");
    const intentDb = createSolutionsDb(toRow(draft));
    getDemoAdminClientMock.mockReturnValue(intentDb);
    const publishBody = await buildSignedPublishRequestBody({
      tenantSlug: "bfn-uoft",
      expectedUpdatedAt: draft.updatedAt,
      portalId: PORTAL_ID,
      accessMode: "selected_users",
      selectedUserIds: [MEMBER_ID],
      connectorBindings: [{
        bindingId: "connector_binding_airtable_clients",
        sourceKind: "airtable",
        displayName: "Clients Airtable",
        connectionState: "connected",
        primitiveRoute: "accelerator.source.capture",
        metadata: {
          credentialsRef: "vault://airtable/client-base",
          configuredBy: ADMIN_ID,
          sourceMappingId: draft.sourceMappings[0]?.mappingId,
        },
      }],
    });
    const publishDb = createSolutionsDb(toRow(draft), {
      auditErrorAction: "accelerator.solution_publish_intent.executed",
    });
    getDemoAdminClientMock.mockReturnValue(publishDb);
    temporalStartMock.mockClear();

    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/publish/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/publish", {
      method: "POST",
      body: JSON.stringify(publishBody),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status).toBe(500);
    expect(json.error).toContain("forced audit failure");
    expect(findQuery(publishDb.queries, "admin_audit_events", "insert", (query) => (
      (query.values as Record<string, unknown>).action === "accelerator.solution_publish_intent.executed"
    ))).toBeTruthy();
    expect(findQuery(publishDb.queries, "accelerator_solution_design_sessions", "update")).toBeFalsy();
    expect(findQuery(publishDb.queries, "accelerator_solution_releases", "upsert")).toBeFalsy();
    expect(temporalStartMock).not.toHaveBeenCalled();
  });

  it("claims the signed draft version before Temporal so a stale publish cannot create live side effects", async () => {
    const draft = buildPublishReadyAirtableDraft("2026-05-16T13:23:00.000Z");
    const db = createSolutionsDb(toRow(draft), { designSessionUpdateNoRows: true });
    getDemoAdminClientMock.mockReturnValue(db);
    temporalStartMock.mockClear();

    const publishBody = await buildSignedPublishRequestBody({
      tenantSlug: "bfn-uoft",
      expectedUpdatedAt: draft.updatedAt,
      portalId: PORTAL_ID,
      accessMode: "selected_users",
      selectedUserIds: [MEMBER_ID],
      connectorBindings: [{
        bindingId: "connector_binding_airtable_clients",
        sourceKind: "airtable",
        displayName: "Clients Airtable",
        connectionState: "connected",
        primitiveRoute: "accelerator.source.capture",
        metadata: {
          credentialsRef: "vault://airtable/client-base",
          configuredBy: ADMIN_ID,
          sourceMappingId: draft.sourceMappings[0]?.mappingId,
        },
      }],
    });

    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/publish/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/publish", {
      method: "POST",
      body: JSON.stringify(publishBody),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status).toBe(400);
    expect(json.error).toContain("changed before save");
    expect(temporalStartMock).not.toHaveBeenCalled();
    expect(findQuery(db.queries, "accelerator_solution_design_sessions", "update", (query) => (
      (query.values as Record<string, unknown>).status === "publishing"
        && query.filters.some((filter) => filter.column === "updated_at" && filter.value === draft.updatedAt)
    ))).toBeTruthy();
    expect(findQuery(db.queries, "accelerator_solution_releases", "upsert")).toBeFalsy();
  });

  it("publishes a freshly created portal through the signed intent and Temporal path", async () => {
    const draft = buildPublishReadyManualDraft("2026-05-16T13:23:10.000Z");
    const db = createSolutionsDb(toRow(draft));
    getDemoAdminClientMock.mockReturnValue(db);
    temporalStartMock.mockClear();

    const publishBody = await buildSignedPublishRequestBody({
      tenantSlug: "bfn-uoft",
      expectedUpdatedAt: draft.updatedAt,
      createPortal: true,
      portalName: "Fresh client portal",
      accessMode: "selected_users",
      selectedUserIds: [MEMBER_ID],
      connectorBindings: draft.connectorBindings,
    });

    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/publish/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/publish", {
      method: "POST",
      body: JSON.stringify(publishBody),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status, JSON.stringify(json)).toBe(200);
    expect(createTenantPortalMock).toHaveBeenCalledWith(expect.objectContaining({
      name: "Fresh client portal",
      source: "super_admin_solution_portal_create",
    }));
    expect(loadTenantPortalMock).toHaveBeenCalledWith(db, TENANT_ID, PORTAL_ID);
    expect(json).toMatchObject({
      solution: {
        status: "published",
        portalId: PORTAL_ID,
      },
      temporal: {
        workflowType: "accelerator.workflow.portal_app_provisioning",
      },
      generatedAppUrl: expect.stringContaining(`/app/portal/${PORTAL_ID}`),
    });
    const workflowOptions = temporalStartMock.mock.calls[0]?.[1] as {
      args: [Record<string, unknown>];
    };
    expect(workflowOptions.args[0]).toMatchObject({
      portalId: PORTAL_ID,
      publishIntentId: publishBody.publishIntent.intentId,
    });
  });

  it("does not create or bind a portal during publish when the signed createPortal review is not already bound", async () => {
    const draft = buildPublishReadyManualDraft("2026-05-16T13:23:20.000Z");
    const reviewDb = createSolutionsDb(toRow(draft));
    getDemoAdminClientMock.mockReturnValue(reviewDb);

    const publishBody = await buildSignedPublishRequestBody({
      tenantSlug: "bfn-uoft",
      expectedUpdatedAt: draft.updatedAt,
      createPortal: true,
      portalName: "Fresh client portal",
      accessMode: "selected_users",
      selectedUserIds: [MEMBER_ID],
      connectorBindings: draft.connectorBindings,
    });
    createTenantPortalMock.mockClear();
    loadTenantPortalMock.mockClear();
    temporalStartMock.mockClear();

    const publishDb = createSolutionsDb(toRow(draft));
    getDemoAdminClientMock.mockReturnValue(publishDb);
    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/publish/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/publish", {
      method: "POST",
      body: JSON.stringify(publishBody),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status).toBe(400);
    expect(json.error).toContain("already be bound");
    expect(createTenantPortalMock).not.toHaveBeenCalled();
    expect(loadTenantPortalMock).not.toHaveBeenCalled();
    expect(temporalStartMock).not.toHaveBeenCalled();
    expect(findQuery(publishDb.queries, "accelerator_solution_portal_create_intents", "insert")).toBeFalsy();
    expect(findQuery(publishDb.queries, "accelerator_solution_design_sessions", "update")).toBeFalsy();
  });

  it("keeps the signed publish claim when Temporal provisioning has been attempted", async () => {
    const draft = buildPublishReadyAirtableDraft("2026-05-16T13:23:30.000Z");
    const db = createSolutionsDb(toRow(draft));
    getDemoAdminClientMock.mockReturnValue(db);
    temporalStartMock.mockRejectedValueOnce(new Error("temporal unavailable"));

    const publishBody = await buildSignedPublishRequestBody({
      tenantSlug: "bfn-uoft",
      expectedUpdatedAt: draft.updatedAt,
      portalId: PORTAL_ID,
      accessMode: "selected_users",
      selectedUserIds: [MEMBER_ID],
      connectorBindings: [{
        bindingId: "connector_binding_airtable_clients",
        sourceKind: "airtable",
        displayName: "Clients Airtable",
        connectionState: "connected",
        primitiveRoute: "accelerator.source.capture",
        metadata: {
          credentialsRef: "vault://airtable/client-base",
          configuredBy: ADMIN_ID,
          sourceMappingId: draft.sourceMappings[0]?.mappingId,
        },
      }],
    });
    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/publish/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/publish", {
      method: "POST",
      body: JSON.stringify(publishBody),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status).toBe(400);
    expect(json.error).toContain("temporal unavailable");
    expect(temporalStartMock).toHaveBeenCalledTimes(1);
    expect(findQuery(db.queries, "accelerator_solution_design_sessions", "update", (query) => (
      (query.values as Record<string, unknown>).status === "publishing"
        && query.filters.some((filter) => filter.column === "updated_at" && filter.value === draft.updatedAt)
    ))).toBeTruthy();
    expect(findQuery(db.queries, "accelerator_solution_design_sessions", "update", (query) => (
      (query.values as Record<string, unknown>).status === draft.status
    ))).toBeFalsy();
    expect(findQuery(db.queries, "accelerator_solution_releases", "upsert")).toBeFalsy();
  });

  it("does not release a signed publish claim after runtime side effects when final draft persistence fails", async () => {
    const draft = buildPublishReadyAirtableDraft("2026-05-16T13:23:45.000Z");
    const db = createSolutionsDb(toRow(draft), { designSessionPublishedUpdateNoRows: true });
    getDemoAdminClientMock.mockReturnValue(db);
    temporalStartMock.mockClear();

    const publishBody = await buildSignedPublishRequestBody({
      tenantSlug: "bfn-uoft",
      expectedUpdatedAt: draft.updatedAt,
      portalId: PORTAL_ID,
      accessMode: "selected_users",
      selectedUserIds: [MEMBER_ID],
      connectorBindings: [{
        bindingId: "connector_binding_airtable_clients",
        sourceKind: "airtable",
        displayName: "Clients Airtable",
        connectionState: "connected",
        primitiveRoute: "accelerator.source.capture",
        metadata: {
          credentialsRef: "vault://airtable/client-base",
          configuredBy: ADMIN_ID,
          sourceMappingId: draft.sourceMappings[0]?.mappingId,
        },
      }],
    });

    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/publish/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/publish", {
      method: "POST",
      body: JSON.stringify(publishBody),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status).toBe(400);
    expect(json.error).toContain("changed before save");
    expect(temporalStartMock).toHaveBeenCalledTimes(1);
    expect(findQuery(db.queries, "accelerator_solution_releases", "upsert")).toBeTruthy();
    expect(findQuery(db.queries, "accelerator_solution_design_sessions", "update", (query) => (
      (query.values as Record<string, unknown>).status === "published"
        && query.filters.some((filter) => filter.column === "status" && filter.value === "publishing")
    ))).toBeTruthy();
    expect(findQuery(db.queries, "accelerator_solution_design_sessions", "update", (query) => (
      (query.values as Record<string, unknown>).status === draft.status
    ))).toBeFalsy();
  });

  it("creates and binds a fresh portal before minting a signed production publish intent", async () => {
    const draft = buildPublishReadyManualDraft("2026-05-16T13:24:00.000Z");
    const db = createSolutionsDb(toRow(draft));
    getDemoAdminClientMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/publish-intent/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/publish", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        expectedUpdatedAt: draft.updatedAt,
        createPortal: true,
        portalName: "Fresh client portal",
        accessMode: "selected_users",
        selectedUserIds: [MEMBER_ID],
        publishedAt: "2026-05-16T13:25:00.000Z",
        connectorBindings: [{
          bindingId: "connector_binding_manual_clients",
          sourceKind: "manual",
          displayName: "Manual client intake",
          connectionState: "connected",
          primitiveRoute: "accelerator.source.capture",
          metadata: {
            configuredBy: ADMIN_ID,
            sourceRef: "manual://client-intake",
            sourceMappingId: draft.sourceMappings[0]?.mappingId,
          },
        }],
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status, JSON.stringify(json)).toBe(200);
    expect(json.publishIntent).toMatchObject({
      evidence: {
        portal: { portalId: PORTAL_ID },
        solution: { expectedUpdatedAt: expect.any(String) },
      },
    });
    expect(json.solution).toMatchObject({
      portalId: PORTAL_ID,
      status: "validated",
    });
    expect(createTenantPortalMock).toHaveBeenCalledWith(expect.objectContaining({
      db,
      name: "Fresh client portal",
      source: "super_admin_solution_portal_create",
    }));
    const createAudit = findQuery(db.queries, "admin_audit_events", "insert", (query) => {
      const values = query.values as Record<string, unknown>;
      const metadata = values.metadata_json as Record<string, unknown>;
      return values.action === "accelerator.solution_portal_create.authorized"
        && values.actor_user_id === ADMIN_ID
        && values.target_tenant_id === TENANT_ID
        && metadata.solutionSlug === "client-portal"
        && metadata.portalName === "Fresh client portal"
        && metadata.connectorBindingCount === 1;
    });
    const portalCreateIntentInsert = findQuery(db.queries, "accelerator_solution_portal_create_intents", "insert", (query) => (
      (query.values as Record<string, unknown>).idempotency_key === draft.solutionDesignSessionId
    ));
    const portalBindUpdate = findQuery(db.queries, "accelerator_solution_design_sessions", "update", (query) => (
      (query.values as Record<string, unknown>).portal_id === PORTAL_ID
        && query.filters.some((filter) => filter.column === "updated_at" && filter.value === draft.updatedAt)
    ));
    expect(createAudit).toBeTruthy();
    expect(portalCreateIntentInsert).toBeTruthy();
    expect(portalBindUpdate).toBeTruthy();
    expect(db.queries.indexOf(createAudit!)).toBeLessThan(db.queries.indexOf(portalCreateIntentInsert!));
    expect(db.queries.indexOf(createAudit!)).toBeLessThan(db.queries.indexOf(portalBindUpdate!));
    expect(temporalStartMock).not.toHaveBeenCalled();
  });

  it("does not create or bind a portal when the create-app admin audit write fails", async () => {
    const draft = buildPublishReadyManualDraft("2026-05-16T13:25:00.000Z");
    const db = createSolutionsDb(toRow(draft), {
      auditErrorAction: "accelerator.solution_portal_create.authorized",
    });
    getDemoAdminClientMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/publish-intent/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/publish-intent", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        expectedUpdatedAt: draft.updatedAt,
        createPortal: true,
        portalName: "Fresh client portal",
        accessMode: "selected_users",
        selectedUserIds: [MEMBER_ID],
        connectorBindings: draft.connectorBindings,
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status).toBe(500);
    expect(json.error).toContain("forced audit failure");
    expect(json.publishIntent).toBeUndefined();
    expect(findQuery(db.queries, "admin_audit_events", "insert", (query) => (
      (query.values as Record<string, unknown>).action === "accelerator.solution_portal_create.authorized"
    ))).toBeTruthy();
    expect(createTenantPortalMock).not.toHaveBeenCalled();
    expect(findQuery(db.queries, "accelerator_solution_portal_create_intents", "insert")).toBeFalsy();
    expect(findQuery(db.queries, "accelerator_solution_design_sessions", "update", (query) => (
      (query.values as Record<string, unknown>).portal_id === PORTAL_ID
    ))).toBeFalsy();
    expect(temporalStartMock).not.toHaveBeenCalled();
  });

  it("requires the current draft revision before publish-intent createPortal can write portal state", async () => {
    const draft = buildPublishReadyManualDraft("2026-05-16T13:25:30.000Z");
    const db = createSolutionsDb(toRow(draft));
    getDemoAdminClientMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/publish-intent/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/publish-intent", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        expectedUpdatedAt: "2026-05-16T00:00:00.000Z",
        createPortal: true,
        portalName: "Fresh client portal",
        accessMode: "selected_users",
        selectedUserIds: [MEMBER_ID],
        connectorBindings: draft.connectorBindings,
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status).toBe(409);
    expect(json.error).toContain("expectedUpdatedAt");
    expect(createTenantPortalMock).not.toHaveBeenCalled();
    expect(findQuery(db.queries, "accelerator_solution_portal_create_intents", "insert")).toBeFalsy();
    expect(findQuery(db.queries, "accelerator_solution_design_sessions", "update")).toBeFalsy();
  });

  it("mints a strictly newer publish-intent portal bind revision even when the expected token is ahead of the server clock", async () => {
    const draft = buildPublishReadyManualDraft("2999-01-01T00:00:00.000Z");
    const db = createSolutionsDb(toRow(draft));
    getDemoAdminClientMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/publish-intent/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/publish-intent", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        expectedUpdatedAt: draft.updatedAt,
        createPortal: true,
        portalName: "Fresh future portal",
        accessMode: "selected_users",
        selectedUserIds: [MEMBER_ID],
        connectorBindings: draft.connectorBindings,
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status, JSON.stringify(json)).toBe(200);
    const portalBindUpdate = findQuery(db.queries, "accelerator_solution_design_sessions", "update", (query) => (
      (query.values as Record<string, unknown>).portal_id === PORTAL_ID
        && query.filters.some((filter) => filter.column === "updated_at" && filter.value === draft.updatedAt)
    ));
    expect(portalBindUpdate).toBeTruthy();
    const nextToken = (portalBindUpdate?.values as Record<string, unknown> | undefined)?.updated_at;
    expect(typeof nextToken).toBe("string");
    expect(Date.parse(nextToken as string)).toBeGreaterThan(Date.parse(draft.updatedAt ?? ""));
  });

  it("refuses signed publish review when publish has no portalId", async () => {
    const draft = buildPublishReadyAirtableDraft("2026-05-16T13:26:00.000Z");
    const db = createSolutionsDb(toRow(draft));
    getDemoAdminClientMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/publish-intent/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/publish", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        expectedUpdatedAt: draft.updatedAt,
        accessMode: "selected_users",
        selectedUserIds: [MEMBER_ID],
        publishedAt: "2026-05-16T13:27:00.000Z",
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status).toBe(409);
    expect(json.error).toContain("existing selected portal or createPortal");
    expect(createTenantPortalMock).not.toHaveBeenCalled();
    expect(temporalStartMock).not.toHaveBeenCalled();
  });

  it("refuses createPortal before external connector readiness without creating durable portal state", async () => {
    const draft = buildPublishReadyAirtableDraft("2026-05-16T13:28:00.000Z");
    const db = createSolutionsDb(toRow(draft));
    getDemoAdminClientMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/publish-intent/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/publish", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        expectedUpdatedAt: draft.updatedAt,
        createPortal: true,
        portalName: "Fresh external portal",
        accessMode: "selected_users",
        selectedUserIds: [MEMBER_ID],
        publishedAt: "2026-05-16T13:29:00.000Z",
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status).toBe(400);
    expect(json.error).toContain("fake or unconfigured data sources");
    expect(createTenantPortalMock).not.toHaveBeenCalled();
    expect(temporalStartMock).not.toHaveBeenCalled();
  });

  it("treats createPortal as idempotent when a draft is already bound before signed publish review", async () => {
    const draft = {
      ...buildPublishReadyManualDraft("2026-05-16T13:32:00.000Z"),
      portalId: PORTAL_ID,
    };
    const db = createSolutionsDb(toRow(draft));
    getDemoAdminClientMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/publish-intent/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/publish", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        expectedUpdatedAt: draft.updatedAt,
        createPortal: true,
        portalName: "Fresh client portal",
        accessMode: "selected_users",
        selectedUserIds: [MEMBER_ID],
        publishedAt: "2026-05-16T13:33:00.000Z",
        connectorBindings: draft.connectorBindings,
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status, JSON.stringify(json)).toBe(200);
    expect(json.publishIntent).toMatchObject({
      evidence: {
        portal: { portalId: PORTAL_ID },
      },
    });
    expect(loadTenantPortalMock).toHaveBeenCalledWith(db, TENANT_ID, PORTAL_ID);
    expect(createTenantPortalMock).not.toHaveBeenCalled();
    expect(temporalStartMock).not.toHaveBeenCalled();
  });

  it("blocks dev super-admin signed publish intent before it can mint fake provenance", async () => {
    requirePlatformAdminRequestMock.mockResolvedValueOnce({
      success: true,
      context: {
        user: {
          id: "00000000-0000-4000-8000-000000000099",
          email: "dev-super-admin@coarray.com",
          app_metadata: { provider: "coarray_dev_super_admin" },
        },
        supabase: {},
        isPlatformAdmin: true,
        employeeEmail: "dev-super-admin@coarray.com",
      },
    });
    resolveTenantBySlugMock.mockResolvedValueOnce({
      id: TENANT_ID,
      slug: "demo-no-owner",
      name: "Demo No Owner",
      ownerUserId: null,
      status: "active",
      hostname: "demo-no-owner.lvh.me",
      domainKind: "subdomain",
      isPrimary: true,
    });
    const draft = buildPublishReadyManualDraft("2026-05-16T13:34:00.000Z");
    const db = createSolutionsDb(toRow(draft));
    getDemoAdminClientMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/publish-intent/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/publish", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "demo-no-owner",
        portalId: PORTAL_ID,
        accessMode: "selected_users",
        selectedUserIds: [MEMBER_ID],
        connectorBindings: draft.connectorBindings,
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status).toBe(400);
    expect(json.error).toContain("real platform admin user");
    expect(loadTenantPortalMock).not.toHaveBeenCalled();
    expect(createTenantPortalMock).not.toHaveBeenCalled();
    expect(temporalStartMock).not.toHaveBeenCalled();
  });

	  it("blocks dev super-admin signed publish execution before owner fallback can alter provenance", async () => {
    requirePlatformAdminRequestMock.mockResolvedValueOnce({
      success: true,
      context: {
        user: {
          id: "00000000-0000-4000-8000-000000000099",
          email: "dev-super-admin@coarray.com",
          app_metadata: { provider: "coarray_dev_super_admin" },
        },
        supabase: {},
        isPlatformAdmin: true,
        employeeEmail: "dev-super-admin@coarray.com",
      },
    });
    const draft = buildPublishReadyManualDraft("2026-05-16T13:34:10.000Z");
    const db = createSolutionsDb(toRow(draft));
    getDemoAdminClientMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/publish/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/publish", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        expectedUpdatedAt: draft.updatedAt,
        portalId: PORTAL_ID,
        accessMode: "selected_users",
        selectedUserIds: [MEMBER_ID],
        connectorBindings: draft.connectorBindings,
        publishIntent: {
          schema: "accelerator.super_admin.client_portal_publish_intent",
          version: 1,
        },
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status).toBe(400);
    expect(json.error).toContain("real platform admin user");
	    expect(loadTenantPortalMock).not.toHaveBeenCalled();
	    expect(temporalStartMock).not.toHaveBeenCalled();
	  });

  it("blocks demo tenants before signed production publish intent review", async () => {
    resolveTenantBySlugMock.mockResolvedValueOnce({
      id: TENANT_ID,
      slug: "demo-tenant",
      name: "Demo Tenant",
      ownerUserId: ADMIN_ID,
      status: "active",
      hostname: "demo-tenant.lvh.me",
      domainKind: "subdomain",
      isPrimary: true,
      metadata: { demo: true },
    });
    const draft = buildPublishReadyManualDraft("2026-05-16T13:35:00.000Z");
    const db = createSolutionsDb(toRow(draft));
    getDemoAdminClientMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/publish-intent/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/publish-intent", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "demo-tenant",
        portalId: PORTAL_ID,
        accessMode: "selected_users",
        selectedUserIds: [MEMBER_ID],
        connectorBindings: draft.connectorBindings,
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status).toBe(409);
    expect(json.error).toContain("Demo tenants cannot prepare or execute a signed production publish");
    expect(loadTenantPortalMock).not.toHaveBeenCalled();
    expect(temporalStartMock).not.toHaveBeenCalled();
  });

  it("blocks demo tenants before signed production publish execution", async () => {
    resolveTenantBySlugMock.mockResolvedValueOnce({
      id: TENANT_ID,
      slug: "demo-tenant",
      name: "Demo Tenant",
      ownerUserId: ADMIN_ID,
      status: "active",
      hostname: "demo-tenant.lvh.me",
      domainKind: "subdomain",
      isPrimary: true,
      metadata: { demo: true },
    });
    const draft = buildPublishReadyManualDraft("2026-05-16T13:35:30.000Z");
    const db = createSolutionsDb(toRow(draft));
    getDemoAdminClientMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/publish/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/publish", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "demo-tenant",
        portalId: PORTAL_ID,
        accessMode: "selected_users",
        selectedUserIds: [MEMBER_ID],
        connectorBindings: draft.connectorBindings,
        publishIntent: {
          schema: "accelerator.super_admin.client_portal_publish_intent",
          version: 1,
        },
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status).toBe(409);
    expect(json.error).toContain("Demo tenants cannot prepare or execute a signed production publish");
    expect(loadTenantPortalMock).not.toHaveBeenCalled();
    expect(temporalStartMock).not.toHaveBeenCalled();
  });

	  it("blocks signed publish review when data sources are only generated defaults", async () => {
    const draft = buildClientPortalSolutionDraft({
      tenantId: TENANT_ID,
      actorUserId: ADMIN_ID,
      solutionSlug: "client-portal",
      sourceKinds: ["manual"],
      generatedAt: "2026-05-16T13:30:00.000Z",
    });
    const db = createSolutionsDb(toRow(draft));
    getDemoAdminClientMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/publish-intent/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/publish-intent", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        expectedUpdatedAt: draft.updatedAt,
        portalId: PORTAL_ID,
        accessMode: "selected_users",
        selectedUserIds: [MEMBER_ID],
        publishedAt: "2026-05-16T13:31:00.000Z",
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status).toBe(400);
    expect(json.error).toContain("fake or unconfigured data sources");
    expect(json.error).toContain("manual is needs_credentials");
    expect(temporalStartMock).not.toHaveBeenCalled();
    expect(findQuery(db.queries, "accelerator_solution_releases", "upsert")).toBeFalsy();
  });

  it("rejects repair publish attempts for already published solutions", async () => {
    const draft = {
      ...buildPublishReadyAirtableDraft("2026-05-16T13:40:00.000Z"),
      status: "published" as const,
    };
    const db = createSolutionsDb(toRow(draft));
    getDemoAdminClientMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/publish/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/publish", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        portalId: PORTAL_ID,
        accessMode: "selected_users",
        selectedUserIds: [MEMBER_ID],
        publishedAt: "2026-05-16T13:41:00.000Z",
        repairPublish: true,
        expectedStatus: "published",
        expectedUpdatedAt: draft.updatedAt,
        repairReason: "recover failed runtime publish",
      }),
    }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
    const json = await response.json();

    expect(response.status).toBe(409);
    expect(json.error).toContain("Repair publish is not supported");
    expect(temporalStartMock).not.toHaveBeenCalled();
  });
});

async function buildSignedPublishRequestBody(body: Record<string, unknown>) {
  const { POST } = await import("@/app/api/admin/accelerator/solutions/[solutionSlug]/publish-intent/route");
  const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/solutions/client-portal/publish-intent", {
    method: "POST",
    body: JSON.stringify(body),
  }), { params: Promise.resolve({ solutionSlug: "client-portal" }) });
  const json = await response.json() as {
    error?: string;
    publishIntent?: { confirmation: { requiredPhrase: string }; intentId: string };
    solution?: { portalId?: string | null };
  };
  expect(response.status, JSON.stringify(json)).toBe(200);
  const publishIntent = json.publishIntent;
  expect(publishIntent).toBeTruthy();
  return {
    ...body,
    ...(json.solution?.portalId ? { portalId: json.solution.portalId } : {}),
    publishIntent: publishIntent!,
    confirmationPhrase: publishIntent!.confirmation.requiredPhrase,
  };
}

function buildPortalAppProvisioningWorkflowResult(input: Record<string, unknown>) {
  const release = input.blueprintRelease as { releaseId: string; blueprintHash: string };
  const releaseId = release.releaseId;
  const appId = `tenant_portal_app_${PORTAL_ID}`;
  const artifactId = `artifact_${releaseId}`;
  return {
    schema: "accelerator.temporal.portal_app_provisioning_workflow_result",
    version: 1,
    status: "completed",
    workflowType: "accelerator.workflow.portal_app_provisioning",
    portalAppId: appId,
    portalInstanceId: `portal_instance_${PORTAL_ID}`,
    primitiveRunId: "44444444-4444-4444-8444-444444444444",
    publishIntentEvidenceHash: typeof input.publishIntentEvidenceHash === "string" ? input.publishIntentEvidenceHash : null,
    publishIntentId: typeof input.publishIntentId === "string" ? input.publishIntentId : null,
    portalId: PORTAL_ID,
    releaseId,
    runtimeState: "published",
    appPackage: {
      packageId: `package_${releaseId}`,
    },
    negationAudit: {
      schema: "accelerator.tenant_portal_app_negation_audit",
      version: 1,
      packageId: `package_${releaseId}`,
      appId,
      productionReady: true,
      severity: "critical",
      blockingWeaknesses: [],
    },
    durableOutputs: {
      schema: "accelerator.temporal.portal_app_durable_outputs_summary",
      version: 1,
      appId,
      portalId: PORTAL_ID,
      persistedAt: "2026-05-16T13:21:00.000Z",
      artifact: {
        artifactId,
        packageId: `package_${releaseId}`,
        appId,
        tenantId: TENANT_ID,
        portalId: PORTAL_ID,
        releaseId,
      },
      artifactRecord: {
        artifactId,
        packageId: `package_${releaseId}`,
        appId,
        tenantId: TENANT_ID,
        portalId: PORTAL_ID,
        releaseId,
        archiveKind: "zip_object_store_bundle",
        archiveMediaType: "application/zip",
        archiveByteLength: 128,
        archiveSha256: "sha256-test",
        objectStoreBucket: "accelerator-portal-app-artifacts",
        objectStoreKey: `accelerator/${artifactId}.zip`,
        objectStoreUri: `file:///tmp/${artifactId}.zip`,
        storageProvider: "filesystem",
        storageStatus: "stored",
        rollbackPointer: `artifact://${artifactId}@sha256-test`,
      },
      archiveVerification: {
        archiveByteLength: 128,
        archiveSha256: "sha256-test",
        verifiedAssetCount: 0,
      },
      memberAccessActivation: {
        activatedAt: "2026-05-16T13:21:00.000Z",
        entrypointHref: `/app/portal/${PORTAL_ID}?releaseId=${releaseId}`,
        failedCount: 0,
        invitationCount: 1,
        jobResults: [{
          accessJobId: `access-invite-${releaseId}`,
          artifactId,
          jobKind: "invite",
          reason: null,
          status: "completed",
          targetUserId: MEMBER_ID,
        }],
        jobResultsCount: 3,
        membershipCount: 1,
        mode: "activated",
        productionReady: true,
        relationshipTupleCount: 1,
        skippedCount: 0,
      },
      sharedWidgetSync: {
        jobs: [{
          completedAt: null,
          createdAt: "2026-05-16T13:21:00.000Z",
          instanceId: "instance-1",
          routes: ["/"],
          sourceRoots: ["manual://client-intake"],
          status: "pending",
          syncJobId: "sync-1",
          widgetId: "venture_summary",
        }],
        queuedWidgetCount: 1,
      },
      memberAccessPlan: {
        targetCount: 1,
      },
      persistedCounts: {
        artifacts: 1,
        memberAccessJobs: 3,
        memberIntakeRequests: 1,
        memberSetupSessions: 1,
        sharedWidgetSyncJobs: 1,
      },
    },
    publishBarrier: {
      schema: "accelerator.temporal.portal_app_publish_barrier_activity_result",
      version: 1,
      appId,
      portalId: PORTAL_ID,
      releaseId,
      runtimeState: "published",
      publishedAt: "2026-05-16T13:21:00.000Z",
    },
  };
}

function buildPortalAppRuntime(releaseId = "release-test") {
  return {
    schema: "accelerator.tenant_portal_app_runtime",
    version: 1,
    appId: `tenant_portal_app_${PORTAL_ID}`,
    tenantId: TENANT_ID,
    solutionId: "solution-test",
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
  designSessionPublishedUpdateNoRows?: boolean;
  engagementBySlug?: Record<string, unknown> | null;
  portalCreateIntentCreatedUpdateNoRows?: boolean;
  portalCreateIntent?: Record<string, unknown> | null;
  portalCreateIntentInsertError?: Error;
  portalCreateIntentSelects?: Array<Record<string, unknown> | null>;
  auditErrorAction?: string;
} = {}) {
  let portalCreateIntentSelectCount = 0;
  let designSessionRow = existingRow;
  return createSupabaseMock((state) => {
    if (state.table === "accelerator_solution_design_sessions" && state.action === "select") {
      return designSessionRow ? { data: designSessionRow } : { data: [] };
    }
    if (state.table === "accelerator_solution_design_sessions" && state.action === "upsert") {
      designSessionRow = state.values as Record<string, unknown>;
      return { data: state.values };
    }
    if (state.table === "accelerator_solution_design_sessions" && state.action === "update") {
      if (
        options.designSessionPublishedUpdateNoRows
        && (state.values as Record<string, unknown> | undefined)?.status === "published"
      ) {
        return { data: null };
      }
      if (options.designSessionUpdateNoRows) return { data: null };
      designSessionRow = {
        ...(designSessionRow ?? {}),
        ...(state.values as Record<string, unknown>),
      };
      return { data: designSessionRow };
    }
    if (state.table === "engagements" && state.action === "select") {
      const slugFilter = state.filters.find((filter) => filter.column === "slug")?.value;
      return slugFilter && options.engagementBySlug ? { data: options.engagementBySlug } : { data: null };
    }
    if (state.table === "accelerator_primitive_runs" && state.action === "select") {
      return { data: null };
    }
    if (state.table === "accelerator_solution_portal_create_intents" && state.action === "select") {
      if (options.portalCreateIntentSelects) {
        const index = Math.min(portalCreateIntentSelectCount, options.portalCreateIntentSelects.length - 1);
        portalCreateIntentSelectCount += 1;
        return { data: options.portalCreateIntentSelects[index] ?? null };
      }
      return { data: options.portalCreateIntent ?? null };
    }
    if (state.table === "accelerator_solution_portal_create_intents" && state.action === "insert" && options.portalCreateIntentInsertError) {
      return { error: options.portalCreateIntentInsertError };
    }
    if (
      state.table === "accelerator_solution_portal_create_intents"
      && state.action === "update"
      && options.portalCreateIntentCreatedUpdateNoRows
      && (state.values as Record<string, unknown> | undefined)?.status === "created"
    ) {
      return { data: null };
    }
    if (state.table === "accelerator_solution_portal_create_intents" && (state.action === "insert" || state.action === "update")) {
      return { data: state.values ?? null };
    }
    if (state.table === "accelerator_solution_connector_bindings" && state.action === "select") {
      const binding = readFirstConnectorBinding(existingRow);
      if (binding?.sourceKind === "airtable") {
        return { data: [{
          binding_id: binding.bindingId,
          tenant_id: TENANT_ID,
          portal_id: PORTAL_ID,
          solution_id: existingRow?.solution_id ?? "solution-test",
          source_kind: "airtable",
          display_name: binding.displayName,
          connection_state: "connected",
          primitive_route: "accelerator.source.capture",
          credentials_ref: "vault://airtable/client-base",
          health_json: {
            ...(binding.metadata ?? {}),
            status: "healthy",
          },
          readiness_json: {
            productionConnected: true,
            checkedAt: "2026-05-16T13:20:30.000Z",
          },
        }] };
      }
      return { data: [] };
    }
    if (state.table === "accelerator_portal_instances" && state.action === "select") {
      const releaseId = readFilterString(state.filters, "blueprint_release_id") ?? "release-test";
      const runtime = buildPortalAppRuntime(releaseId);
      return { data: {
        portal_instance_id: `portal_instance_${PORTAL_ID}`,
        tenant_id: TENANT_ID,
        portal_id: PORTAL_ID,
        solution_id: "solution-test",
        solution_slug: "client-portal",
        blueprint_id: "blueprint-test",
        blueprint_release_id: runtime.blueprintReleaseId,
        runtime_state: "published",
        access_mode: runtime.login.accessPolicy.mode,
        selected_user_count: 1,
        access_policy_json: runtime.login.accessPolicy,
        app_runtime_json: runtime,
        instantiated_by: ADMIN_ID,
        instantiated_at: "2026-05-16T13:21:00.000Z",
      } };
    }
    if (state.table === "accelerator_release_graph" && state.action === "select") {
      const releaseId = readFilterString(state.filters, "release_id") ?? "release-test";
      return { data: {
        release_graph_id: "release_graph_test",
        tenant_id: TENANT_ID,
        portal_id: PORTAL_ID,
        release_id: releaseId,
        nodes_json: [],
        bound_at: "2026-05-16T13:21:00.000Z",
      } };
    }
    if (state.table === "admin_audit_events" && state.action === "insert") {
      const action = (state.values as Record<string, unknown> | undefined)?.action;
      if (typeof action === "string" && action === options.auditErrorAction) {
        return { error: new Error(`forced audit failure: ${action}`) };
      }
      return { data: state.values ?? null };
    }
    return { data: state.values ?? null };
  });
}

function readFilterString(
  filters: Array<{ column?: string; value?: unknown }>,
  column: string,
) {
  const value = filters.find((filter) => filter.column === column)?.value;
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readFirstConnectorBinding(existingRow?: Record<string, unknown>) {
  const bindings = existingRow?.connector_bindings_json;
  const binding = Array.isArray(bindings) ? bindings[0] : null;
  return binding && typeof binding === "object" && !Array.isArray(binding)
    ? binding as {
      bindingId: string;
      displayName: string;
      metadata?: Record<string, unknown>;
      sourceKind: string;
    }
    : null;
}

function buildPublishReadyAirtableDraft(generatedAt: string) {
  const draft = buildClientPortalSolutionDraft({
    tenantId: TENANT_ID,
    actorUserId: ADMIN_ID,
    solutionSlug: "client-portal",
    sourceKinds: ["airtable"],
    selectedWidgetIds: ["venture_summary"],
    generatedAt,
  });
  const sourceDraft = updateClientPortalSolutionDraftFromEditor({
    draft,
    actorUserId: ADMIN_ID,
    update: {
      sourceMappings: [buildPortalSourceMapping({
        tenantId: TENANT_ID,
        sourceKind: "airtable",
        objectClass: "client",
        fieldMappings: VENTURE_SUMMARY_AIRTABLE_FIELDS,
      })],
      updatedAt: generatedAt,
    },
  });
  return updateClientPortalSolutionDraftFromEditor({
    draft: sourceDraft,
    actorUserId: ADMIN_ID,
    update: {
      connectorBindings: [{
        bindingId: "connector_binding_airtable_clients",
        sourceKind: "airtable",
        displayName: "Clients Airtable",
        connectionState: "connected",
        primitiveRoute: "accelerator.source.capture",
        metadata: {
          credentialsRef: "vault://airtable/client-base",
          configuredBy: ADMIN_ID,
          sourceMappingId: sourceDraft.sourceMappings[0]?.mappingId,
        },
      }],
      updatedAt: generatedAt,
    },
  });
}

function buildPublishReadyManualDraft(generatedAt: string) {
  const draft = buildClientPortalSolutionDraft({
    tenantId: TENANT_ID,
    actorUserId: ADMIN_ID,
    solutionSlug: "client-portal",
    sourceKinds: ["manual"],
    selectedWidgetIds: ["venture_summary"],
    generatedAt,
  });
  const sourceDraft = updateClientPortalSolutionDraftFromEditor({
    draft,
    actorUserId: ADMIN_ID,
    update: {
      sourceMappings: [buildPortalSourceMapping({
        tenantId: TENANT_ID,
        sourceKind: "manual",
        objectClass: "client",
        fieldMappings: VENTURE_SUMMARY_AIRTABLE_FIELDS,
      })],
      updatedAt: generatedAt,
    },
  });
  return updateClientPortalSolutionDraftFromEditor({
    draft: sourceDraft,
    actorUserId: ADMIN_ID,
    update: {
      connectorBindings: [{
        bindingId: "connector_binding_manual_clients",
        sourceKind: "manual",
        displayName: "Manual client intake",
        connectionState: "connected",
        primitiveRoute: "accelerator.source.capture",
        metadata: {
          configuredBy: ADMIN_ID,
          sourceMappingId: sourceDraft.sourceMappings[0]?.mappingId,
          sourceRef: "manual://client-intake",
        },
      }],
      updatedAt: generatedAt,
    },
  });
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
    created_at: "2026-05-16T13:00:00.000Z",
    updated_at: draft.updatedAt,
  };
}
