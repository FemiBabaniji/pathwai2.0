import { describe, expect, it } from "vitest";
import { listSuperAdminGeneratedAppArtifacts } from "@/lib/accelerator/platform/super-admin-generated-app-artifacts";
import { buildSuperAdminGeneratedArtifactsTableModel } from "@/lib/accelerator/platform/super-admin-solutions-ui-model";

describe("super-admin generated app artifacts", () => {
  it("merges persisted directory artifacts with primitive invocation evidence", async () => {
    const db = createGeneratedArtifactDb({
      artifacts: [{
        app_slug: "directory",
        artifact_id: "directory_app_artifact_live_001",
        artifact_json: {
          operatorRoutePath: "/demo-accelerator/operator",
          primitiveScope: {
            managedObjectId: "managed_object_demo_001",
            memberId: "member_demo_001",
            primitiveRunId: null,
          },
          routePath: "/demo-accelerator/directory",
        },
        function_id: "accelerator.directory_app.generate",
        generated_at: "2026-05-21T08:10:00.000Z",
        invocation_id: "primitive_fn_invocation_live_001",
        profile_count: 1,
        route_path: "/demo-accelerator/directory",
        scope_managed_object_id: "managed_object_demo_001",
        scope_member_id: null,
        scope_primitive_run_id: null,
        status: "generated",
        tenant_id: "tenant_demo",
        tenant_slug: "demo-accelerator",
      }, {
        app_slug: "directory",
        artifact_id: "directory_app_artifact_old_duplicate",
        artifact_json: {
          operatorRoutePath: "/demo-accelerator/operator",
          primitiveScope: {
            managedObjectId: "managed_object_demo_001",
            memberId: "member_demo_001",
            primitiveRunId: null,
          },
          routePath: "/demo-accelerator/directory",
        },
        function_id: "accelerator.directory_app.generate",
        generated_at: "2026-05-21T08:09:00.000Z",
        invocation_id: "primitive_fn_invocation_old_duplicate",
        profile_count: 1,
        route_path: "/demo-accelerator/directory",
        scope_managed_object_id: "managed_object_demo_001",
        scope_member_id: "member_demo_001",
        scope_primitive_run_id: null,
        status: "generated",
        tenant_id: "tenant_demo",
        tenant_slug: "demo-accelerator",
      }],
      invocations: [{
        artifact_id: "directory_app_artifact_live_001",
        completed_at: "2026-05-21T08:10:02.000Z",
        error_message: null,
        function_id: "accelerator.directory_app.generate",
        input_json: {},
        invocation_id: "primitive_fn_invocation_live_001",
        mcp_delivery_json: { toolName: "generate_directory_app" },
        output_json: {
          operatorRoutePath: "/demo-accelerator/operator",
          outputRef: "accelerator_directory_app_artifact://directory_app_artifact_live_001",
          profileCount: 1,
          routePath: "/demo-accelerator/directory",
        },
        output_ref: "accelerator_directory_app_artifact://directory_app_artifact_live_001",
        started_at: "2026-05-21T08:10:00.000Z",
        status: "succeeded",
        tenant_id: "tenant_demo",
        tenant_slug: "demo-accelerator",
      }],
    });

    const artifacts = await listSuperAdminGeneratedAppArtifacts({
      db: db as never,
      tenantId: "tenant_demo",
      tenantSlug: "demo-accelerator",
    });

    expect(artifacts).toHaveLength(1);
    expect(artifacts[0]).toMatchObject({
      artifactId: "directory_app_artifact_live_001",
      displayStatus: "generated",
      errorMessage: null,
      mcpToolName: "generate_directory_app",
      operatorRoutePath: "/demo-accelerator/operator",
      profileCount: 1,
      routePath: "/demo-accelerator/directory",
      scope: {
        label: "member object 001",
        managedObjectId: "managed_object_demo_001",
        memberId: "member_demo_001",
      },
    });
    expect(artifacts[0]?.logs[0]).toBe("collapsed 1 older duplicate generation");
    expect(artifacts[0]?.logs.join(" ")).toContain("route /demo-accelerator/directory");
    expect(artifacts[0]?.logs.join(" ")).toContain("operator /demo-accelerator/operator");

    const table = buildSuperAdminGeneratedArtifactsTableModel(artifacts);
    expect(table.rows[0]?.cells).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: "status", status: "generated" }),
      expect.objectContaining({ href: "/demo-accelerator/directory", kind: "link" }),
      expect.objectContaining({ href: "/demo-accelerator/operator", kind: "link" }),
    ]));
  });

  it("surfaces failed directory generator invocations even when no artifact exists", async () => {
    const db = createGeneratedArtifactDb({
      artifacts: [],
      invocations: [{
        artifact_id: null,
        completed_at: "2026-05-21T08:12:10.000Z",
        error_message: "Primitive function MCP scope did not match a tenant managed object.",
        function_id: "accelerator.directory_app.generate",
        input_json: {
          managedObjectId: "managed_object_missing",
          memberId: null,
          primitiveRunId: null,
        },
        invocation_id: "primitive_fn_invocation_failed_001",
        mcp_delivery_json: { toolName: "generate_directory_app" },
        output_json: {},
        output_ref: null,
        started_at: "2026-05-21T08:12:00.000Z",
        status: "failed",
        tenant_id: "tenant_demo",
        tenant_slug: "demo-accelerator",
      }],
    });

    const artifacts = await listSuperAdminGeneratedAppArtifacts({
      db: db as never,
      tenantId: "tenant_demo",
      tenantSlug: "demo-accelerator",
    });

    expect(artifacts).toHaveLength(1);
    expect(artifacts[0]).toMatchObject({
      artifactId: null,
      displayStatus: "failed",
      errorMessage: "Primitive function MCP scope did not match a tenant managed object.",
      routePath: null,
      scope: {
        label: "member object missing",
        managedObjectId: "managed_object_missing",
      },
    });

    const table = buildSuperAdminGeneratedArtifactsTableModel(artifacts);
    expect(table.rows[0]?.cells).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: "status", status: "failed" }),
      expect.objectContaining({ href: null, kind: "link", label: "not produced" }),
      expect.objectContaining({
        kind: "value",
        value: "Primitive function MCP scope did not match a tenant managed object.",
      }),
    ]));
  });
});

function createGeneratedArtifactDb(rows: {
  artifacts: readonly Record<string, unknown>[];
  invocations: readonly Record<string, unknown>[];
}) {
  return {
    from(table: string) {
      return createQuery(table, rows);
    },
  };
}

function createQuery(table: string, rows: {
  artifacts: readonly Record<string, unknown>[];
  invocations: readonly Record<string, unknown>[];
}) {
  const filters: { column: string; value: unknown }[] = [];
  let limitCount: number | null = null;
  const query = {
    eq(column: string, value: unknown) {
      filters.push({ column, value });
      return query;
    },
    limit(value: number) {
      limitCount = value;
      return query;
    },
    order() {
      return query;
    },
    select() {
      return query;
    },
    then<TResult1 = unknown, TResult2 = never>(
      onfulfilled?: ((value: { data: Record<string, unknown>[]; error: null }) => TResult1 | PromiseLike<TResult1>) | null,
      onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
    ) {
      const source = table === "accelerator_directory_app_artifacts" ? rows.artifacts : rows.invocations;
      const data = source
        .filter((row) => filters.every((filter) => row[filter.column] === filter.value))
        .slice(0, limitCount ?? undefined);
      return Promise.resolve({ data, error: null }).then(onfulfilled, onrejected);
    },
  };
  return query;
}
