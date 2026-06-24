import { describe, expect, it } from "vitest";
import {
  ACCELERATOR_DIRECTORY_APP_GENERATE_FUNCTION_ID,
  executeAcceleratorPrimitiveFunction,
} from "@/lib/accelerator/platform/primitive-function-system";
import { buildSuperAdminPrimitivesPageData } from "@/lib/accelerator/platform/super-admin-primitives";
import { listSuperAdminGeneratedAppArtifacts } from "@/lib/accelerator/platform/super-admin-generated-app-artifacts";
import { buildClientPortalSolutionDraft } from "@/lib/accelerator/solutions/client-portal-service";
import { toSolutionDesignRow } from "@/lib/accelerator/solutions/client-portal/row-codec";

const FUNCTION_ROW = {
  function_id: ACCELERATOR_DIRECTORY_APP_GENERATE_FUNCTION_ID,
  function_slug: "directory-app-generate",
  display_name: "Generate directory app",
  description: "Builds a tenant-scoped accelerator directory app artifact.",
  function_family: "directory_app",
  runtime_adapter: "accelerator.directory_app.generator.v1",
  execution_mode: "sync",
  status: "active",
  input_schema_json: {
    properties: {
      appSlug: { type: "string" },
      tenantSlug: { type: "string" },
    },
    required: ["tenantSlug"],
    type: "object",
  },
  output_schema_json: {
    properties: {
      artifactId: { type: "string" },
      operatorRoutePath: { type: "string" },
      profileCount: { type: "integer" },
      routePath: { type: "string" },
    },
    required: ["artifactId", "operatorRoutePath", "routePath", "profileCount"],
    type: "object",
  },
  mcp_delivery_json: {
    legacyToolName: "execute_primitive_function",
    structuredResult: "accelerator.primitive_function.execution_result",
    toolName: "generate_directory_app",
  },
  required_capabilities_json: ["primitive.function.execute", "directory.app.generate"],
  updated_at: "2026-05-21T00:00:00.000Z",
};

const TENANT = {
  tenantId: "tenant_demo_accelerator",
  tenantName: "Demo Accelerator",
  tenantSlug: "demo-accelerator",
};

describe("accelerator primitive function system", () => {
  it("does not synthesize primitive modules when the database is unavailable", async () => {
    const data = await buildSuperAdminPrimitivesPageData({
      db: null,
      generatedAt: "2026-05-21T00:00:00.000Z",
      platformAdminEmail: "admin@coarray.com",
      platformAdminInitials: "AC",
      selectedTenant: {
        domains: [],
        initials: "DA",
        tenantEnvironment: "demo",
        ...TENANT,
      },
      tenantOptions: [],
    });

    expect(data.backendConfigured).toBe(false);
    expect(data.modules).toEqual([]);
    expect(data.error).toMatch(/Database is not configured/);
  });

  it("builds the super-admin primitive catalog from persisted functions and tenant bindings", async () => {
    const db = createMockPrimitiveDb({
      bindings: [{
        binding_id: "primitive_fn_binding_demo",
        connected_at: "2026-05-21T00:02:00.000Z",
        function_id: ACCELERATOR_DIRECTORY_APP_GENERATE_FUNCTION_ID,
        runtime_config_json: { appSlug: "directory" },
        status: "connected",
        tenant_id: TENANT.tenantId,
        tenant_slug: TENANT.tenantSlug,
        updated_at: "2026-05-21T00:02:00.000Z",
      }, {
        binding_id: "primitive_fn_binding_wrong_tenant",
        connected_at: "2026-05-21T00:02:00.000Z",
        function_id: ACCELERATOR_DIRECTORY_APP_GENERATE_FUNCTION_ID,
        runtime_config_json: { appSlug: "directory" },
        status: "connected",
        tenant_id: TENANT.tenantSlug,
        tenant_slug: "wrong-tenant",
        updated_at: "2026-05-21T00:02:00.000Z",
      }],
      functions: [FUNCTION_ROW],
      invocations: [{
        artifact_id: "directory_app_artifact_demo",
        completed_at: "2026-05-21T00:04:00.000Z",
        error_message: null,
        function_id: ACCELERATOR_DIRECTORY_APP_GENERATE_FUNCTION_ID,
        invocation_id: "primitive_fn_invocation_demo",
        mcp_delivery_json: {},
        output_json: {
          operatorRoutePath: "/demo-accelerator/operator",
          profileCount: 1,
          routePath: "/demo-accelerator/directory",
        },
        output_ref: "accelerator_directory_app_artifact://directory_app_artifact_demo",
        started_at: "2026-05-21T00:03:00.000Z",
        status: "succeeded",
        tenant_id: TENANT.tenantId,
        tenant_slug: TENANT.tenantSlug,
      }, {
        artifact_id: "directory_app_artifact_wrong_tenant",
        completed_at: "2026-05-21T00:04:00.000Z",
        error_message: null,
        function_id: ACCELERATOR_DIRECTORY_APP_GENERATE_FUNCTION_ID,
        invocation_id: "primitive_fn_invocation_wrong_tenant",
        mcp_delivery_json: {},
        output_json: {
          profileCount: 99,
          routePath: "/wrong-tenant/directory",
        },
        output_ref: "accelerator_directory_app_artifact://directory_app_artifact_wrong_tenant",
        started_at: "2026-05-21T00:03:00.000Z",
        status: "succeeded",
        tenant_id: TENANT.tenantSlug,
        tenant_slug: "wrong-tenant",
      }],
      managedObjects: [],
      solutionSessions: [buildDirectoryPortalSolutionSessionRow()],
    });

    const data = await buildSuperAdminPrimitivesPageData({
      db: db as never,
      generatedAt: "2026-05-21T00:05:00.000Z",
      platformAdminEmail: "admin@coarray.com",
      platformAdminInitials: "AC",
      selectedTenant: {
        domains: [],
        initials: "DA",
        tenantEnvironment: "demo",
        ...TENANT,
      },
      tenantOptions: [],
    });

    expect(data.modules).toHaveLength(1);
    expect(data.modules.map((module) => module.bindingId)).not.toContain("primitive_fn_binding_wrong_tenant");
    expect(data.modules[0]).toMatchObject({
      bindingId: "primitive_fn_binding_demo",
      bindingStatus: "connected",
      id: ACCELERATOR_DIRECTORY_APP_GENERATE_FUNCTION_ID,
      label: "Generate directory app",
      operatorHref: "/demo-accelerator/operator",
      runtimeAdapter: "accelerator.directory_app.generator.v1",
      status: "ready",
    });
    expect(data.recentRuns[0]).toMatchObject({
      artifactId: "directory_app_artifact_demo",
      operatorRoutePath: "/demo-accelerator/operator",
      profileCount: 1,
      routePath: "/demo-accelerator/directory",
    });
    expect(data.recentRuns.map((run) => run.artifactId)).not.toContain("directory_app_artifact_wrong_tenant");
  });

  it("executes the directory primitive by reading managed objects and recording a directory app artifact", async () => {
    const db = createMockPrimitiveDb({
      bindings: [],
      functions: [FUNCTION_ROW],
      invocations: [],
      managedObjects: [{
        canonical_fields_json: {
          company_name: "Northwind SaaS",
          founder_name: "Ankit Rao",
          role: "COO",
          stage: "Series B",
          links: [{
            href: "https://www.linkedin.com/in/ankit-rao",
            kind: "link",
            label: "LinkedIn",
          }],
        },
        current_state: "ready_for_draft",
        derived_fields_json: {
          ai_summary: "Series B finance ops founder profile.",
          tags: ["finance", "saas"],
        },
        managed_object_id: "managed_object_demo_founder_008",
        member_id: "member_008",
        object_class: "founder/member",
        source_refs_json: [{ sourceId: "src_8f3a" }],
        tenant_id: TENANT.tenantId,
        updated_at: "2026-05-21T00:00:00.000Z",
      }, {
        canonical_fields_json: {
          company_name: "Wrong Tenant Co",
          founder_name: "Wrong Tenant Member",
        },
        current_state: "ready_for_draft",
        derived_fields_json: {},
        managed_object_id: "managed_object_wrong_tenant",
        member_id: "member_wrong",
        object_class: "founder/member",
        source_refs_json: [],
        tenant_id: TENANT.tenantSlug,
        updated_at: "2026-05-21T00:00:00.000Z",
      }],
      solutionSessions: [buildDirectoryPortalSolutionSessionRow()],
    });

    const result = await executeAcceleratorPrimitiveFunction({
      actorId: "admin_user",
      appSlug: "directory",
      db: db as never,
      functionId: ACCELERATOR_DIRECTORY_APP_GENERATE_FUNCTION_ID,
      generatedAt: "2026-05-21T00:10:00.000Z",
      idempotencyKey: "execute-directory-test",
      temporalWorkflowId: "temporal-directory-workflow",
      tenant: TENANT,
    });

    expect(result).toMatchObject({
      functionId: ACCELERATOR_DIRECTORY_APP_GENERATE_FUNCTION_ID,
      operatorRoutePath: "/demo-accelerator/operator",
      profileCount: 1,
      routePath: "/demo-accelerator/directory",
      schema: "accelerator.primitive_function.execution_result",
      status: "succeeded",
      temporalWorkflowId: "temporal-directory-workflow",
    });
    expect(result.artifact.profiles[0]).toMatchObject({
      company: "Northwind SaaS",
      managedObjectId: "managed_object_demo_founder_008",
      name: "Ankit Rao",
      portalBuilderPreview: {
        href: "/admin/accelerator/solutions/directory-portal?preview=portal-builder&previewObjectId=managed_object_demo_founder_008&tenantSlug=demo-accelerator",
        previewObjectId: "managed_object_demo_founder_008",
        scope: "super_admin_portal_builder_preview",
        solutionId: "solution_directory_portal",
        solutionSlug: "directory-portal",
      },
      role: "COO",
      stage: "Series B",
    });
    expect(result.artifact.profiles[0]?.links).toEqual([{
      href: "https://www.linkedin.com/in/ankit-rao",
      kind: "linkedin",
      label: "LinkedIn",
    }]);
    expect(result.artifact.operatorRoutePath).toBe("/demo-accelerator/operator");
    expect(result.artifact.pages).toEqual(expect.arrayContaining([
      expect.objectContaining({
        kind: "directory",
        path: "/demo-accelerator/directory",
      }),
      expect.objectContaining({
        kind: "operator",
        path: "/demo-accelerator/operator",
      }),
    ]));
    expect(result.artifact.dataSource.tenantIdentifiers).toEqual([TENANT.tenantId]);
    expect(result.artifact.portalBuilder).toEqual({
      previewScope: "super_admin_portal_builder_preview",
      solutionId: "solution_directory_portal",
      solutionSlug: "directory-portal",
    });
    expect(result.artifact.profiles.map((profile) => profile.managedObjectId)).not.toContain("managed_object_wrong_tenant");
    expect(db.rpcCalls[0]).toMatchObject({
      name: "record_accelerator_directory_app_generation",
      params: {
        p_actor_id: "admin_user",
        p_function_id: ACCELERATOR_DIRECTORY_APP_GENERATE_FUNCTION_ID,
        p_profile_count: 1,
        p_route_path: "/demo-accelerator/directory",
      },
    });
    expect(db.rpcCalls[0]?.params.p_artifact_json.profiles[0]).toMatchObject({
      sourceRefs: [{ sourceId: "src_8f3a" }],
      tags: ["finance", "saas"],
    });
    expect(db.rpcCalls[0]?.params.p_runtime_config_json).toMatchObject({
      operatorRoutePath: "/demo-accelerator/operator",
      portalBuilderSolutionId: "solution_directory_portal",
      portalBuilderSolutionSlug: "directory-portal",
    });
    expect(db.rpcCalls[0]?.params.p_output_json).toMatchObject({
      operatorRoutePath: "/demo-accelerator/operator",
      routePath: "/demo-accelerator/directory",
      temporalWorkflowId: "temporal-directory-workflow",
    });
    expect(db.updateCalls).toEqual(expect.arrayContaining([
      expect.objectContaining({
        table: "accelerator_primitive_function_invocations",
        value: { temporal_workflow_id: "temporal-directory-workflow" },
      }),
    ]));

    const scopedResult = await executeAcceleratorPrimitiveFunction({
      actorId: "admin_user",
      appSlug: "directory",
      db: db as never,
      functionId: ACCELERATOR_DIRECTORY_APP_GENERATE_FUNCTION_ID,
      generatedAt: "2026-05-21T00:11:00.000Z",
      idempotencyKey: "execute-directory-scoped-test",
      managedObjectId: "managed_object_demo_founder_008",
      memberId: "member_008",
      tenant: TENANT,
      toolName: "generate_directory_app",
    });

    expect(scopedResult).toMatchObject({
      managedObjectId: "managed_object_demo_founder_008",
      memberId: "member_008",
      mcpDelivery: {
        toolName: "generate_directory_app",
      },
      profileCount: 1,
      scope: {
        requestedSurface: "mcp",
        toolName: "generate_directory_app",
      },
    });
    expect(scopedResult.artifact.dataSource.tenantIdentifiers).toEqual([
      TENANT.tenantId,
      "member_008",
      "managed_object_demo_founder_008",
    ]);
    expect(db.rpcCalls[1]?.params.p_output_json).toMatchObject({
      scope: {
        managedObjectId: "managed_object_demo_founder_008",
        memberId: "member_008",
        toolName: "generate_directory_app",
      },
    });

    const idempotentFirst = await executeAcceleratorPrimitiveFunction({
      actorId: "admin_user",
      appSlug: "directory",
      db: db as never,
      functionId: ACCELERATOR_DIRECTORY_APP_GENERATE_FUNCTION_ID,
      generatedAt: "2026-05-21T00:13:00.000Z",
      tenant: TENANT,
    });
    const idempotentSecond = await executeAcceleratorPrimitiveFunction({
      actorId: "admin_user",
      appSlug: "directory",
      db: db as never,
      functionId: ACCELERATOR_DIRECTORY_APP_GENERATE_FUNCTION_ID,
      generatedAt: "2026-05-21T00:14:00.000Z",
      tenant: TENANT,
    });
    expect(idempotentSecond.invocationId).toBe(idempotentFirst.invocationId);
    expect(idempotentSecond.artifactId).toBe(idempotentFirst.artifactId);
    expect(idempotentSecond.outputRef).toBe(idempotentFirst.outputRef);

    await expect(executeAcceleratorPrimitiveFunction({
      actorId: "admin_user",
      appSlug: "directory",
      db: db as never,
      functionId: ACCELERATOR_DIRECTORY_APP_GENERATE_FUNCTION_ID,
      generatedAt: "2026-05-21T00:12:00.000Z",
      idempotencyKey: "execute-directory-missing-scope-test",
      managedObjectId: "managed_object_missing",
      tenant: TENANT,
      toolName: "generate_directory_app",
    })).rejects.toThrow(/scope did not match/);
    expect(db.upsertCalls).toEqual(expect.arrayContaining([
      expect.objectContaining({
        table: "accelerator_primitive_function_invocations",
        value: expect.objectContaining({
          error_message: "Primitive function MCP scope did not match a tenant managed object.",
          function_id: ACCELERATOR_DIRECTORY_APP_GENERATE_FUNCTION_ID,
          input_json: expect.objectContaining({
            managedObjectId: "managed_object_missing",
            toolName: "generate_directory_app",
          }),
          status: "failed",
        }),
      }),
    ]));
    const failedArtifacts = await listSuperAdminGeneratedAppArtifacts({
      db: db as never,
      tenantId: TENANT.tenantId,
      tenantSlug: TENANT.tenantSlug,
    });
    expect(failedArtifacts[0]).toMatchObject({
      artifactId: null,
      displayStatus: "failed",
      errorMessage: "Primitive function MCP scope did not match a tenant managed object.",
      routePath: null,
      scope: {
        label: "member object missing",
        managedObjectId: "managed_object_missing",
      },
    });
  });
});

function createMockPrimitiveDb(rows: {
  bindings: readonly Record<string, unknown>[];
  functions: readonly Record<string, unknown>[];
  invocations: readonly Record<string, unknown>[];
  managedObjects: readonly Record<string, unknown>[];
  solutionSessions?: readonly Record<string, unknown>[];
}) {
  const rpcCalls: { name: string; params: Record<string, unknown> }[] = [];
  const updateCalls: { filters: readonly { column: string; op: "eq" | "in" | "neq"; value: unknown }[]; table: string; value: Record<string, unknown> }[] = [];
  const upsertCalls: { options?: Record<string, unknown>; table: string; value: Record<string, unknown> }[] = [];
  const upsertRows = new Map<string, Record<string, unknown>[]>();
  return {
    rpcCalls,
    updateCalls,
    upsertCalls,
    from(table: string) {
      return createQuery(table, rows, updateCalls, upsertCalls, upsertRows);
    },
    async rpc(name: string, params: Record<string, unknown>) {
      rpcCalls.push({ name, params });
      return {
        data: {
          artifactId: params.p_artifact_id,
          bindingId: params.p_binding_id,
          functionId: params.p_function_id,
          invocationId: params.p_invocation_id,
          outputRef: params.p_output_ref,
          profileCount: params.p_profile_count,
          routePath: params.p_route_path,
          status: "succeeded",
          tenantId: params.p_tenant_id,
          tenantSlug: params.p_tenant_slug,
        },
        error: null,
      };
    },
  };
}

function createQuery(table: string, rows: {
  bindings: readonly Record<string, unknown>[];
  functions: readonly Record<string, unknown>[];
  invocations: readonly Record<string, unknown>[];
  managedObjects: readonly Record<string, unknown>[];
  solutionSessions?: readonly Record<string, unknown>[];
}, updateCalls: { filters: readonly { column: string; op: "eq" | "in" | "neq"; value: unknown }[]; table: string; value: Record<string, unknown> }[], upsertCalls: { options?: Record<string, unknown>; table: string; value: Record<string, unknown> }[], upsertRows: Map<string, Record<string, unknown>[]>) {
  const filters: { column: string; op: "eq" | "in" | "neq"; value: unknown }[] = [];
  let pendingUpdate: Record<string, unknown> | null = null;
  const query = {
    eq(column: string, value: unknown) {
      filters.push({ column, op: "eq", value });
      return query;
    },
    in(column: string, value: readonly unknown[]) {
      filters.push({ column, op: "in", value });
      return query;
    },
    limit() {
      return query;
    },
    maybeSingle() {
      const [first] = resolveRows(table, rows, filters, upsertRows);
      return Promise.resolve({ data: first ?? null, error: null });
    },
    neq(column: string, value: unknown) {
      filters.push({ column, op: "neq", value });
      return query;
    },
    order() {
      return query;
    },
    select() {
      return query;
    },
    update(value: Record<string, unknown>) {
      pendingUpdate = value;
      return query;
    },
    upsert(value: Record<string, unknown>, options?: Record<string, unknown>) {
      upsertCalls.push({ options, table, value });
      upsertRows.set(table, [...(upsertRows.get(table) ?? []), value]);
      return Promise.resolve({ data: value, error: null });
    },
    then<TResult1 = unknown, TResult2 = never>(
      onfulfilled?: ((value: { data: Record<string, unknown>[]; error: null }) => TResult1 | PromiseLike<TResult1>) | null,
      onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
    ) {
      if (pendingUpdate) {
        updateCalls.push({ filters: [...filters], table, value: pendingUpdate });
        return Promise.resolve({ data: [pendingUpdate], error: null }).then(onfulfilled, onrejected);
      }
      return Promise.resolve({ data: resolveRows(table, rows, filters, upsertRows), error: null }).then(onfulfilled, onrejected);
    },
  };
  return query;
}

function resolveRows(table: string, rows: {
  bindings: readonly Record<string, unknown>[];
  functions: readonly Record<string, unknown>[];
  invocations: readonly Record<string, unknown>[];
  managedObjects: readonly Record<string, unknown>[];
  solutionSessions?: readonly Record<string, unknown>[];
}, filters: readonly { column: string; op: "eq" | "in" | "neq"; value: unknown }[], upsertRows: Map<string, Record<string, unknown>[]>) {
  const source = table === "accelerator_primitive_functions"
    ? rows.functions
    : table === "accelerator_tenant_primitive_function_bindings"
      ? rows.bindings
      : table === "accelerator_primitive_function_invocations"
        ? rows.invocations
        : table === "accelerator_managed_objects"
          ? rows.managedObjects
          : table === "accelerator_solution_design_sessions"
            ? rows.solutionSessions ?? []
            : [];
  return [...source, ...(upsertRows.get(table) ?? [])].filter((row) => filters.every((filter) => {
    if (filter.op === "eq") return row[filter.column] === filter.value;
    if (filter.op === "neq") return row[filter.column] !== filter.value;
    return Array.isArray(filter.value) && filter.value.includes(row[filter.column]);
  }));
}

function buildDirectoryPortalSolutionSessionRow() {
  return toSolutionDesignRow(buildClientPortalSolutionDraft({
    actorUserId: "admin_user",
    generatedAt: "2026-05-21T00:00:00.000Z",
    objectClass: "member",
    solutionSlug: "directory-portal",
    solutionType: "member_portal",
    tenantId: TENANT.tenantId,
    title: "Directory portal",
  }));
}
