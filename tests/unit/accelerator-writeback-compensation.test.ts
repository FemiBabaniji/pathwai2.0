import { describe, expect, it } from "vitest";
import {
  compensateExternalWriteback,
  type AcceleratorWritebackProposal,
  type AcceleratorWritebackReceipt,
} from "@/lib/accelerator/writeback";

describe("accelerator writeback compensation", () => {
  it("records retry compensation against a failed writeback receipt", () => {
    const proposal = buildProposal();
    const failedReceipt = buildReceipt("failed");
    const compensation = compensateExternalWriteback({
      proposal,
      receipt: failedReceipt,
      action: "retry",
      reason: "connector timeout after dispatch",
      createdAt: "2026-05-20T00:04:00.000Z",
    });

    expect(compensation).toMatchObject({
      proposalId: proposal.proposalId,
      receiptId: failedReceipt.receiptId,
      action: "retry",
      reason: "connector timeout after dispatch",
    });
  });

  it("refuses compensation against an acknowledged writeback receipt", () => {
    expect(() => compensateExternalWriteback({
      proposal: buildProposal(),
      receipt: buildReceipt("acknowledged"),
      action: "reconcile",
      reason: "should not compensate success",
    })).toThrow(/failed writeback receipt/);
  });
});

function buildProposal(): AcceleratorWritebackProposal {
  return {
    schema: "accelerator.writeback_proposal",
    version: 1,
    proposalId: "writeback_proposal_compensation",
    tenantId: "tenant_writeback",
    dataPlaneId: "data_plane_program_ops_airtable",
    runtimeScopeId: "runtime_scope_program_ops_enrichment",
    targetSystemId: "external_system_airtable_founders",
    externalObjectId: "rec_writeback_stage4",
    proposedPatch: { coarrayReportRef: "report://one" },
    proposedPatchHash: "hash_report_one",
    policyDecisionId: "output_policy_decision_writeback",
    primitiveRunId: "primitive_run_output_materialization",
    projectionId: "object_projection_external_writeback",
    outputReceiptId: "output_receipt_external_writeback",
    idempotencyKey: "accelerator.writeback.propose:tenant_writeback:runtime_scope_program_ops_enrichment:external_system_airtable_founders:rec_writeback_stage4:hash_report_one",
    status: "proposed",
    proposedAt: "2026-05-20T00:04:00.000Z",
  };
}

function buildReceipt(status: AcceleratorWritebackReceipt["status"]): AcceleratorWritebackReceipt {
  return {
    schema: "accelerator.writeback_receipt",
    version: 1,
    receiptId: `writeback_receipt_${status}`,
    tenantId: "tenant_writeback",
    dataPlaneId: "data_plane_program_ops_airtable",
    runtimeScopeId: "runtime_scope_program_ops_enrichment",
    proposalId: "writeback_proposal_compensation",
    dispatchId: "writeback_dispatch_compensation",
    targetSystemId: "external_system_airtable_founders",
    externalObjectId: "rec_writeback_stage4",
    externalAckId: status === "acknowledged" ? "ack-success" : null,
    externalVersionAfter: status === "acknowledged" ? "rev-success" : null,
    status,
    failureClass: status === "failed" ? "connector_timeout" : null,
    receivedAt: "2026-05-20T00:04:00.000Z",
  };
}
