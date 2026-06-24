import {
  buildWritebackHash,
  type AcceleratorWritebackCompensation,
  type AcceleratorWritebackProposal,
  type AcceleratorWritebackReceipt,
} from "./contracts";

export function compensateExternalWriteback(args: {
  proposal: AcceleratorWritebackProposal;
  receipt?: AcceleratorWritebackReceipt | null;
  action: AcceleratorWritebackCompensation["action"];
  reason: string;
  createdAt?: string | null;
}): AcceleratorWritebackCompensation {
  if (args.receipt) {
    if (args.receipt.proposalId !== args.proposal.proposalId) {
      throw new Error("External writeback compensation receipt does not belong to the proposal.");
    }
    if (args.receipt.status !== "failed") {
      throw new Error("External writeback compensation requires a failed writeback receipt.");
    }
  }
  const createdAt = args.createdAt ?? new Date().toISOString();
  return {
    schema: "accelerator.writeback_compensation",
    version: 1,
    compensationId: `writeback_compensation_${buildWritebackHash({
      proposalId: args.proposal.proposalId,
      action: args.action,
      reason: args.reason,
      createdAt,
    }).slice(0, 32)}`,
    proposalId: args.proposal.proposalId,
    receiptId: args.receipt?.receiptId ?? null,
    action: args.action,
    reason: args.reason,
    createdAt,
  };
}
