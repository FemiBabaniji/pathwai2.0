import { describe, expect, it } from "vitest";
import {
  assertOperatorDurableOutputRoutePlanGoverned,
  buildOperatorDurableOutputRoutePlan,
} from "@/lib/accelerator/operator-solution";

describe("accelerator durable output route plan", () => {
  it("builds strict durable routes for portal, app, MCP, report, workflow, vector, and writeback targets", () => {
    const plan = buildOperatorDurableOutputRoutePlan({
      tenantId: "tenant_output_route_plan",
      dataPlaneId: "data_plane_program_ops_airtable",
      runtimeScopeId: "runtime_scope_program_ops_enrichment",
      projectionTargetIdsByKind: {
        portal_projection: "projection_target_portal",
        app_runtime: "projection_target_app_runtime",
        customer_app_state: "projection_target_customer_app_state",
        mcp_resource: "projection_target_mcp_resource",
        vector_index: "projection_target_vector_index",
        report_artifact: "projection_target_report_artifact",
        workflow_task: "projection_target_workflow_task",
        notification: "projection_target_notification",
        external_writeback: "projection_target_external_writeback",
      },
      externalWritebackTargetSystemId: "external_system_airtable_founders",
    });

    expect(assertOperatorDurableOutputRoutePlanGoverned(plan)).toBe(plan);
    expect(plan.routes.map((route) => route.targetKind)).toEqual([
      "portal_projection",
      "app_runtime",
      "customer_app_state",
      "mcp_resource",
      "vector_index",
      "report_artifact",
      "workflow_task",
      "notification",
      "external_writeback",
    ]);
    expect(plan.routes.every((route) => route.requiredCitationPolicy === "strict")).toBe(true);
    expect(plan.routes.find((route) => route.targetKind === "external_writeback")).toMatchObject({
      targetSystemId: "external_system_airtable_founders",
      requiredPolicyClass: "accelerator.writeback.propose",
    });
    expect(plan.routes.filter((route) => route.targetKind !== "external_writeback").every((route) => (
      route.targetSystemId === null
      && route.requiredPolicyClass === `accelerator.output.${route.targetKind}.materialize`
    ))).toBe(true);
  });

  it("fails closed when a durable writeback route is missing its target system", () => {
    expect(() => buildOperatorDurableOutputRoutePlan({
      tenantId: "tenant_output_route_plan",
      dataPlaneId: "data_plane_program_ops_airtable",
      runtimeScopeId: "runtime_scope_program_ops_enrichment",
      targetKinds: ["external_writeback"],
      projectionTargetIdsByKind: {
        external_writeback: "projection_target_external_writeback",
      },
    })).toThrow(/external writeback target system/);
  });

  it("fails closed when a durable route is missing its exact projection target", () => {
    expect(() => buildOperatorDurableOutputRoutePlan({
      tenantId: "tenant_output_route_plan",
      dataPlaneId: "data_plane_program_ops_airtable",
      runtimeScopeId: "runtime_scope_program_ops_enrichment",
      targetKinds: ["mcp_resource"],
    })).toThrow(/projection target id/);
  });
});
