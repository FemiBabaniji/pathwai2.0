import { describe, expect, it } from "vitest";
import {
  ACCELERATOR_MCP_DENIED_OUTPUT_ACTIONS,
  ACCELERATOR_MCP_OUTPUT_TOOLS,
  assertMcpOutputToolAllowed,
  assertNoMcpRawDataKeys,
  buildOutputRoute,
  proposeMcpOutputMaterialization,
  type AcceleratorOutputCitationPacket,
  type AcceleratorOutputMaterializationReceipt,
  type AcceleratorOutputRoute,
} from "@/lib/accelerator/output-plane";
import { listAcceleratorPrimitiveMcpTools } from "@/lib/accelerator/primitives";

describe("accelerator MCP denied action behavior", () => {
  it("hard-allowlists the production primitive MCP manifest to governed output tools", () => {
    const tools = listAcceleratorPrimitiveMcpTools();
    expect(tools.map((tool) => tool.name)).toEqual([
      ACCELERATOR_MCP_OUTPUT_TOOLS.proposeOutputMaterialization,
      ACCELERATOR_MCP_OUTPUT_TOOLS.inspectOutputReceipt,
      ACCELERATOR_MCP_OUTPUT_TOOLS.inspectProjectionFreshness,
      ACCELERATOR_MCP_OUTPUT_TOOLS.readCitationPacket,
    ]);
    expect(tools.map((tool) => tool.primitiveId)).not.toEqual(expect.arrayContaining([
      "accelerator.mutate.portal_state",
      "accelerator.object.apply_patch",
      "accelerator.writeback.dispatch",
    ]));
  });

  it("blocks raw reads, direct mutations, unreviewed writeback dispatch, and caller context packs", async () => {
    expect(() => assertMcpOutputToolAllowed({
      toolName: ACCELERATOR_MCP_DENIED_OUTPUT_ACTIONS.directRawDataRead,
    })).toThrow(/raw data reads/);

    expect(() => assertMcpOutputToolAllowed({
      toolName: ACCELERATOR_MCP_DENIED_OUTPUT_ACTIONS.directObjectMutation,
    })).toThrow(/directly mutate/);

    expect(() => assertMcpOutputToolAllowed({
      toolName: ACCELERATOR_MCP_DENIED_OUTPUT_ACTIONS.directWritebackDispatchWithoutPolicy,
    })).toThrow(/without governed policy approval/);

    await expect(proposeMcpOutputMaterialization({
      actor: mcpActor(),
      store: durableStore(reportRoute(), outputReceipt(reportRoute())),
      scope: mcpScope(),
      outputRouteId: reportRoute().outputRouteId,
      receiptId: outputReceipt(reportRoute()).receiptId,
      callerSuppliedContextPack: { normalizedPayload: { email: "raw@example.com" } },
    })).rejects.toThrow(/caller-supplied context packs/);
  });

  it("blocks raw and canonical payload keys inside MCP output responses", () => {
    expect(() => assertNoMcpRawDataKeys({
      citationPacket: citationPacket(),
      nested: {
        canonical_fields: { email: "raw@example.com" },
        derivedFields: { score: 99 },
      },
    })).toThrow(/customer data boundary field/);
  });

  it("rejects non-MCP actors", async () => {
    await expect(proposeMcpOutputMaterialization({
      actor: {
        actorId: "worker-1",
        actorClass: "worker",
        tenantId: "tenant_mcp_output",
      },
      store: durableStore(reportRoute(), outputReceipt(reportRoute())),
      scope: mcpScope(),
      outputRouteId: reportRoute().outputRouteId,
      receiptId: outputReceipt(reportRoute()).receiptId,
    })).rejects.toThrow(/MCP actor/);
  });

  it("rejects MCP actors outside the requested tenant or runtime scope", async () => {
    await expect(proposeMcpOutputMaterialization({
      actor: {
        ...mcpActor(),
        tenantId: "tenant_other",
      },
      store: durableStore(reportRoute(), outputReceipt(reportRoute())),
      scope: mcpScope(),
      outputRouteId: reportRoute().outputRouteId,
      receiptId: outputReceipt(reportRoute()).receiptId,
    })).rejects.toThrow(/actor tenant/);

    await expect(proposeMcpOutputMaterialization({
      actor: {
        ...mcpActor(),
        runtimeScopeId: "runtime_scope_other",
      },
      store: durableStore(reportRoute(), outputReceipt(reportRoute())),
      scope: mcpScope(),
      outputRouteId: reportRoute().outputRouteId,
      receiptId: outputReceipt(reportRoute()).receiptId,
    })).rejects.toThrow(/runtime scope/);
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
    materializedAt: "2026-05-20T00:06:00.000Z",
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
