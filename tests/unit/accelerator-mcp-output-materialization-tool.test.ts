import { describe, expect, it } from "vitest";
import {
  buildOutputRoute,
  inspectMcpOutputReceipt,
  inspectMcpProjectionFreshness,
  proposeMcpOutputMaterialization,
  type AcceleratorOutputCitationPacket,
  type AcceleratorOutputMaterializationReceipt,
  type AcceleratorOutputRoute,
  type AcceleratorOutputTargetKind,
} from "@/lib/accelerator/output-plane";

describe("accelerator MCP output materialization tool", () => {
  it("allows MCP callers to propose portal, report, and writeback outputs without execution", async () => {
    const proposals = await Promise.all([
      route("portal_projection"),
      route("report_artifact"),
      route("external_writeback"),
    ].map((candidate) => {
      const receipt = outputReceipt(candidate);
      return proposeMcpOutputMaterialization({
      actor: mcpActor(),
      store: durableStore(candidate, receipt),
      scope: mcpScope(),
      outputRouteId: candidate.outputRouteId,
      receiptId: receipt.receiptId,
      proposedAt: "2026-05-20T00:05:00.000Z",
      });
    }));

    expect(proposals.map((proposal) => proposal.targetKind)).toEqual([
      "portal_projection",
      "report_artifact",
      "external_writeback",
    ]);
    expect(proposals.every((proposal) => proposal.status === "proposed" && proposal.executionAllowed === false)).toBe(true);
    expect(proposals.find((proposal) => proposal.targetKind === "external_writeback")).toMatchObject({
      requiredPolicyClass: "accelerator.writeback.propose",
      targetSystemId: "external_system_airtable_founders",
    });
  });

  it("allows receipt and freshness inspection without raw payload exposure", async () => {
    const receipt = outputReceipt(route("report_artifact"));
    const store = durableStore(route("report_artifact"), receipt);

    await expect(inspectMcpOutputReceipt({
      actor: mcpActor(),
      store,
      scope: mcpScope(),
      receiptId: receipt.receiptId,
    })).resolves.toMatchObject({
      receiptId: "output_receipt_mcp_output",
      outputRef: "report_artifact://output_route_report/ref",
      targetKind: "report_artifact",
    });
    await expect(inspectMcpProjectionFreshness({
      actor: mcpActor(),
      store,
      scope: mcpScope(),
      receiptId: receipt.receiptId,
    })).resolves.toMatchObject({
      projectionId: "projection_mcp_output",
      freshnessStatus: "fresh",
      redactionState: "hash_ref_only",
    });
  });
});

function mcpActor() {
  return {
    actorId: "mcp-caller",
    actorClass: "mcp" as const,
    tenantId: "tenant_mcp_output",
    portalId: null,
    dataPlaneId: "data_plane_mcp_output",
    runtimeScopeId: "runtime_scope_mcp_output",
  };
}

function durableStore(route: AcceleratorOutputRoute, receipt: AcceleratorOutputMaterializationReceipt) {
  return {
    readOutputRoute: async (outputRouteId: string) => outputRouteId === route.outputRouteId ? route : null,
    listOutputMaterializationReceipts: async () => [receipt],
  };
}

function mcpScope() {
  return {
    tenantId: "tenant_mcp_output",
    portalId: null,
    dataPlaneId: "data_plane_mcp_output",
    runtimeScopeId: "runtime_scope_mcp_output",
  };
}

function route(targetKind: "portal_projection" | "report_artifact" | "external_writeback"): AcceleratorOutputRoute {
  return buildOutputRoute({
    outputRouteId: `output_route_${targetKind}`,
    tenantId: "tenant_mcp_output",
    dataPlaneId: "data_plane_mcp_output",
    runtimeScopeId: "runtime_scope_mcp_output",
    projectionTargetId: `projection_target_${targetKind}`,
    targetKind,
    targetSystemId: targetKind === "external_writeback" ? "external_system_airtable_founders" : null,
    requiredCitationPolicy: "strict",
    requiredPolicyClass: targetKind === "external_writeback"
      ? "accelerator.writeback.propose"
      : `accelerator.output.${targetKind}.materialize`,
  });
}

function outputReceipt(candidate: AcceleratorOutputRoute): AcceleratorOutputMaterializationReceipt {
  return {
    schema: "accelerator.output_materialization_receipt",
    version: 1,
    receiptId: "output_receipt_mcp_output",
    receiptHash: "receipt_hash_mcp_output",
    tenantId: candidate.tenantId,
    dataPlaneId: candidate.dataPlaneId,
    runtimeScopeId: candidate.runtimeScopeId,
    outputRouteId: candidate.outputRouteId,
    targetKind: candidate.targetKind as AcceleratorOutputTargetKind,
    targetSystemId: candidate.targetSystemId,
    projectionTargetId: candidate.projectionTargetId,
    projectionId: "projection_mcp_output",
    sourceEventId: "source_event_mcp_output",
    objectId: "object_mcp_output",
    primitiveRunId: "primitive_run_mcp_output",
    policyDecisionId: "policy_decision_mcp_output",
    requiredCitationPolicy: "strict",
    requiredPolicyClass: candidate.requiredPolicyClass,
    materializationStatus: "materialized",
    citationPacket: citationPacket(),
    outputRef: "report_artifact://output_route_report/ref",
    materializedAt: "2026-05-20T00:05:01.000Z",
  };
}

function citationPacket(): AcceleratorOutputCitationPacket {
  return {
    schema: "accelerator.output_citation_packet",
    version: 1,
    sourceEventId: "source_event_mcp_output",
    externalSystemId: "external_system_airtable_founders",
    externalObjectId: "rec_mcp_output",
    objectId: "object_mcp_output",
    primitiveRunId: "primitive_run_mcp_output",
    policyDecisionId: "policy_decision_mcp_output",
    releaseId: "release_mcp_output",
    projectionId: "projection_mcp_output",
    freshnessStatus: "fresh",
    redactionState: "hash_ref_only",
  };
}
