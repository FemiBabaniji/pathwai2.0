import { describe, expect, it } from "vitest";
import { createCustomerGatewayPilotHarness } from "@/lib/accelerator/customer-gateway";
import { materializeGovernedRuntimeOutputs } from "@/lib/accelerator/output-plane/governed-materialization";
import {
  PROGRAM_OPS_LIVE_PILOT_TARGET_KINDS,
  assertProgramOpsPortalAppToolAllowed,
  runProgramOpsLivePilotProof,
} from "@/lib/accelerator/live-pilot";

describe("accelerator live pilot hardening", () => {
  it("proves the program-ops pilot as governed runtime infrastructure, not a portal", async () => {
    const proof = await runProgramOpsLivePilotProof();

    expect(proof).toMatchObject({
      schema: "accelerator.live_pilot_proof",
      version: 1,
      pilotName: "program_ops_external_data_plane",
      acceptanceStatement: "CoArray is the governed runtime behind this workflow.",
    });
    expect(new Set(Object.keys(proof.outputReceiptIdsByKind))).toEqual(new Set(PROGRAM_OPS_LIVE_PILOT_TARGET_KINDS));
    expect(proof.productionGates.map((gate) => gate.gateId).sort()).toEqual([
      "hash_ref_only_storage",
      "mcp_outputs_require_citations",
      "no_direct_ui_canonical_writes",
      "no_service_role_customer_reads",
      "replay_drill_required",
      "writeback_requires_ack_receipt",
    ]);
    expect(proof.productionGates.every((gate) => gate.status === "passed")).toBe(true);
    expect(proof.mcp.inspection.targetKind).toBe("mcp_resource");
    expect(proof.mcp.citationPacket.redactionState).toBe("hash_ref_only");
    expect(proof.mcp.reportProposal).toMatchObject({
      targetKind: "report_artifact",
      executionAllowed: false,
      status: "proposed",
    });
    expect(proof.portalAppView.availableTools.map((tool) => tool.primitiveId)).not.toContain("accelerator.mutate.portal_state");
    expect(proof.portalAppView.availableTools.map((tool) => tool.primitiveId)).not.toContain("accelerator.object.apply_patch");
    expect(() => assertProgramOpsPortalAppToolAllowed({
      actorClass: "member",
      toolName: "apply_reviewed_object_update",
      viewContext: proof.portalAppView,
    })).toThrow("excludes direct canonical mutation tool");
    expect(() => assertProgramOpsPortalAppToolAllowed({
      actorClass: "member",
      toolName: "create_solution_from_blueprint",
      viewContext: proof.portalAppView,
    })).toThrow("excludes direct canonical mutation tool");
    expect(proof.writeback.externalAckId).toMatch(/^customer_ack_/);
    expect(proof.writeback.externalVersionAfter).toBe("customer_version_2");
    expect(proof.writeback.restoredReceiptId).toBe(proof.writeback.receiptId);
    expect(proof.replayDrill.rebuiltMcpOutputRef).toBe(proof.replayDrill.originalMcpOutputRef);
  });

  it("rejects caller-minted output route and policy authority for live pilot materialization", async () => {
    const harness = createCustomerGatewayPilotHarness({
      outputTargetKinds: PROGRAM_OPS_LIVE_PILOT_TARGET_KINDS,
      businessFunctionId: "function.member.publish_external_runtime_package",
    });

    await expect(materializeGovernedRuntimeOutputs({
      context: harness.context,
      store: harness.stateEngineStore,
      claimOwnerId: "caller-minted-authority",
      outputRoutes: [],
      policyDecision: {
        decisionId: "caller_minted_allowed_policy",
        allowed: true,
      },
    } as never)).rejects.toThrow("caller-supplied output authority is rejected");
  });
});
