import { describe, expect, it } from "vitest";
import {
  buildOutputRoute,
  proposeMcpOutputMaterialization,
  readMcpCitationPacket,
  type AcceleratorOutputCitationPacket,
  type AcceleratorOutputMaterializationReceipt,
  type AcceleratorOutputRoute,
} from "@/lib/accelerator/output-plane";

describe("accelerator MCP output citation policy", () => {
  it("requires strict governed routes and citation packets for MCP output proposals", async () => {
    const route = reportRoute();
    const receipt = outputReceipt(route);
    const proposal = await proposeMcpOutputMaterialization({
      actor: mcpActor(),
      store: durableStore(route, receipt),
      scope: mcpScope(),
      outputRouteId: route.outputRouteId,
      receiptId: receipt.receiptId,
      proposedAt: "2026-05-20T00:04:00.000Z",
    });

    expect(proposal).toMatchObject({
      status: "proposed",
      executionAllowed: false,
      targetKind: "report_artifact",
      requiredPolicyClass: "accelerator.output.report_artifact.materialize",
    });
    await expect(readMcpCitationPacket({
      actor: mcpActor(),
      store: durableStore(route, receipt),
      scope: mcpScope(),
      receiptId: receipt.receiptId,
    })).resolves.toMatchObject({
      sourceEventId: "source_event_mcp_output",
      projectionId: "projection_mcp_output",
      redactionState: "hash_ref_only",
    });
  });

  it("rejects non-strict or targetless output routes", async () => {
    const looseRoute = {
      ...reportRoute(),
      requiredCitationPolicy: "loose" as "strict",
    };
    const targetlessRoute = {
      ...reportRoute(),
      projectionTargetId: null,
    };

    await expect(proposeMcpOutputMaterialization({
      actor: mcpActor(),
      store: durableStore(looseRoute, outputReceipt(looseRoute)),
      scope: mcpScope(),
      outputRouteId: looseRoute.outputRouteId,
      receiptId: outputReceipt(looseRoute).receiptId,
    })).rejects.toThrow(/strict citation policy/);

    await expect(proposeMcpOutputMaterialization({
      actor: mcpActor(),
      store: durableStore(targetlessRoute, outputReceipt(targetlessRoute)),
      scope: mcpScope(),
      outputRouteId: targetlessRoute.outputRouteId,
      receiptId: outputReceipt(targetlessRoute).receiptId,
    })).rejects.toThrow(/exact projection target/);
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

function reportRoute() {
  return buildOutputRoute({
    outputRouteId: "output_route_mcp_report",
    tenantId: "tenant_mcp_output",
    dataPlaneId: "data_plane_mcp_output",
    runtimeScopeId: "runtime_scope_mcp_output",
    projectionTargetId: "projection_target_report",
    targetKind: "report_artifact",
    targetSystemId: null,
    requiredCitationPolicy: "strict",
    requiredPolicyClass: "accelerator.output.report_artifact.materialize",
  });
}

function outputReceipt(route: AcceleratorOutputRoute): AcceleratorOutputMaterializationReceipt {
  return {
    schema: "accelerator.output_materialization_receipt",
    version: 1,
    receiptId: "output_receipt_mcp_output",
    receiptHash: "receipt_hash_mcp_output",
    tenantId: route.tenantId,
    dataPlaneId: route.dataPlaneId,
    runtimeScopeId: route.runtimeScopeId,
    outputRouteId: route.outputRouteId,
    targetKind: route.targetKind,
    targetSystemId: route.targetSystemId,
    projectionTargetId: route.projectionTargetId,
    projectionId: "projection_mcp_output",
    sourceEventId: "source_event_mcp_output",
    objectId: "object_mcp_output",
    primitiveRunId: "primitive_run_mcp_output",
    policyDecisionId: "policy_decision_mcp_output",
    requiredCitationPolicy: "strict",
    requiredPolicyClass: route.requiredPolicyClass,
    materializationStatus: "materialized",
    citationPacket: citationPacket(),
    outputRef: "report_artifact://output_route_report/ref",
    materializedAt: "2026-05-20T00:04:01.000Z",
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
