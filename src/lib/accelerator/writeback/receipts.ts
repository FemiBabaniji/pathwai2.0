import {
  buildWritebackHash,
  type AcceleratorWritebackDispatch,
  type AcceleratorWritebackProposal,
  type AcceleratorWritebackReceipt,
} from "./contracts";
import type { AcceleratorExternalWritebackAdapterResult } from "./external-adapter";

export function recordExternalWritebackReceipt(args: {
  proposal: AcceleratorWritebackProposal;
  dispatch: AcceleratorWritebackDispatch;
  adapterResult: AcceleratorExternalWritebackAdapterResult;
  receivedAt?: string | null;
}): AcceleratorWritebackReceipt {
  if (args.dispatch.proposalId !== args.proposal.proposalId) {
    throw new Error("External writeback dispatch does not belong to the proposal.");
  }
  const failed = args.dispatch.dispatchStatus === "failed" || args.adapterResult.status === "failed";
  if (!failed && !args.adapterResult.externalAckId) {
    throw new Error("Successful external writeback receipts require an external ACK id.");
  }
  if (!failed && !args.adapterResult.externalVersionAfter) {
    throw new Error("Successful external writeback receipts require the external version after write.");
  }
  return {
    schema: "accelerator.writeback_receipt",
    version: 1,
    receiptId: `writeback_receipt_${buildWritebackHash({
      proposalId: args.proposal.proposalId,
      dispatchId: args.dispatch.dispatchId,
      externalAckId: args.adapterResult.externalAckId ?? null,
      failureClass: args.adapterResult.failureClass ?? args.dispatch.failureClass ?? null,
    }).slice(0, 32)}`,
    tenantId: args.proposal.tenantId,
    dataPlaneId: args.proposal.dataPlaneId,
    runtimeScopeId: args.proposal.runtimeScopeId,
    proposalId: args.proposal.proposalId,
    dispatchId: args.dispatch.dispatchId,
    targetSystemId: args.proposal.targetSystemId,
    externalObjectId: args.proposal.externalObjectId,
    externalAckId: args.adapterResult.externalAckId ?? null,
    externalVersionAfter: args.adapterResult.externalVersionAfter ?? null,
    status: failed ? "failed" : "acknowledged",
    failureClass: args.adapterResult.failureClass ?? args.dispatch.failureClass ?? null,
    receivedAt: args.receivedAt ?? args.adapterResult.receivedAt ?? new Date().toISOString(),
  };
}
