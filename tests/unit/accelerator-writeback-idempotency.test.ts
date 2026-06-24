import { describe, expect, it } from "vitest";
import { createInMemoryAcceleratorStateEngineStore } from "@/lib/accelerator/state-engine";
import {
  dispatchExternalWriteback,
  recordExternalWritebackReceipt,
  validateExternalWriteback,
  type AcceleratorWritebackApprovalPolicy,
  type AcceleratorWritebackProposal,
} from "@/lib/accelerator/writeback";

describe("accelerator writeback idempotency", () => {
  it("keeps validation and dispatch ids stable while rejecting conflicting dispatch attempts", () => {
    const proposal = buildProposal();
    const validationA = validateExternalWriteback({
      proposal,
      approvalPolicy: buildApprovalPolicy(),
      actor: buildWorkerActor(),
      scope: buildWorkerScope(),
      approvalMode: "auto_approved_by_policy",
      validatedAt: "2026-05-20T00:03:00.000Z",
    });
    const validationB = validateExternalWriteback({
      proposal,
      approvalPolicy: buildApprovalPolicy(),
      actor: buildWorkerActor(),
      scope: buildWorkerScope(),
      approvalMode: "auto_approved_by_policy",
      validatedAt: "2026-05-20T00:03:05.000Z",
    });
    const dispatchA = dispatchExternalWriteback({
      proposal,
      validation: validationA,
      persistedValidation: validationA,
      dispatchedAt: "2026-05-20T00:03:06.000Z",
    });
    const dispatchB = dispatchExternalWriteback({
      proposal,
      validation: validationB,
      persistedValidation: validationB,
      dispatchedAt: "2026-05-20T00:03:07.000Z",
    });
    const failedConflict = dispatchExternalWriteback({
      proposal,
      validation: validationA,
      persistedValidation: validationA,
      failureClass: "connector_timeout",
      dispatchedAt: "2026-05-20T00:03:08.000Z",
    });

    expect(validationA.validationId).toBe(validationB.validationId);
    expect(dispatchA.dispatchId).toBe(dispatchB.dispatchId);
    expect(failedConflict.dispatchId).not.toBe(dispatchA.dispatchId);

    const store = createInMemoryAcceleratorStateEngineStore();
    store.recordWritebackDispatch(dispatchA);
    expect(() => store.recordWritebackDispatch(failedConflict)).toThrow(/Duplicate external writeback dispatch idempotency key/);
  });

  it("rejects duplicate external ACK ids across receipts", () => {
    const proposal = buildProposal();
    const validation = validateExternalWriteback({
      proposal,
      approvalPolicy: buildApprovalPolicy(),
      actor: buildWorkerActor(),
      scope: buildWorkerScope(),
      approvalMode: "auto_approved_by_policy",
    });
    const dispatch = dispatchExternalWriteback({ proposal, validation, persistedValidation: validation });
    const store = createInMemoryAcceleratorStateEngineStore();
    const replayingAckAdapter = {
      dispatchWriteback: () => ({
        status: "acknowledged" as const,
        externalAckId: "duplicate_ack",
        externalVersionAfter: "rev-1",
        failureClass: null,
      }),
    };
    const receipt = recordExternalWritebackReceipt({
      proposal,
      dispatch,
      adapterResult: replayingAckAdapter.dispatchWriteback(),
    });
    const second = recordExternalWritebackReceipt({
      proposal,
      dispatch: { ...dispatch, dispatchId: `${dispatch.dispatchId}_second` },
      adapterResult: replayingAckAdapter.dispatchWriteback(),
    });

    store.recordWritebackReceipt(receipt);
    expect(() => store.recordWritebackReceipt(second)).toThrow(/Duplicate external writeback ACK/);
  });
});

function buildProposal(): AcceleratorWritebackProposal {
  return {
    schema: "accelerator.writeback_proposal",
    version: 1,
    proposalId: "writeback_proposal_idempotency",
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
    proposedAt: "2026-05-20T00:03:00.000Z",
  };
}

function buildApprovalPolicy(): AcceleratorWritebackApprovalPolicy {
  return {
    schema: "accelerator.writeback_approval_policy",
    version: 1,
    policyId: "accelerator.writeback.policy.auto_approval.v1",
    tenantId: "tenant_writeback",
    dataPlaneId: "data_plane_program_ops_airtable",
    runtimeScopeId: "runtime_scope_program_ops_enrichment",
    targetSystemId: "external_system_airtable_founders",
    approvalMode: "auto_approved_by_policy",
    status: "active",
    allowedActorClasses: ["worker"],
    allowedActorIds: [],
    allowedPatchFields: ["coarrayReportRef"],
    createdAt: "2026-05-20T00:00:00.000Z",
  };
}

function buildWorkerActor() {
  return {
    actorId: "writeback-worker",
    actorClass: "worker" as const,
    tenantId: "tenant_writeback",
  };
}

function buildWorkerScope() {
  return {
    tenantId: "tenant_writeback",
    portalId: null,
    dataPlaneId: "data_plane_program_ops_airtable",
    runtimeScopeId: "runtime_scope_program_ops_enrichment",
    requestedSurface: "worker" as const,
  };
}
