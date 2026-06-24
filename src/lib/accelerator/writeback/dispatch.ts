import {
  buildWritebackHash,
  type AcceleratorWritebackDispatch,
  type AcceleratorWritebackProposal,
  type AcceleratorWritebackValidation,
} from "./contracts";
import { buildWritebackPolicyDecisionId } from "./validate";

export function dispatchExternalWriteback(args: {
  proposal: AcceleratorWritebackProposal;
  validation: AcceleratorWritebackValidation;
  persistedValidation: AcceleratorWritebackValidation;
  dispatchedAt?: string | null;
  failureClass?: string | null;
}): AcceleratorWritebackDispatch {
  if (
    args.persistedValidation.validationId !== args.validation.validationId
    || args.persistedValidation.proposalId !== args.validation.proposalId
    || args.persistedValidation.dryRunHash !== args.validation.dryRunHash
    || args.persistedValidation.policyDecisionId !== args.validation.policyDecisionId
  ) {
    throw new Error("External writeback dispatch requires a persisted validation record.");
  }
  if (args.validation.proposalId !== args.proposal.proposalId) {
    throw new Error("External writeback validation does not belong to the proposal.");
  }
  if (!args.validation.allowed) {
    throw new Error("External writeback dispatch requires an allowed validation.");
  }
  if (args.validation.policyDecisionId !== buildWritebackPolicyDecisionId(args.proposal, args.validation.approvalPolicyId)) {
    throw new Error("External writeback dispatch requires a validation policy decision for the proposal.");
  }
  if (!args.validation.approvedAt) {
    throw new Error("External writeback dispatch requires operator approval or auto-approval policy evidence.");
  }
  const dispatchStatus = args.failureClass ? "failed" : "dispatched";
  return {
    schema: "accelerator.writeback_dispatch",
    version: 1,
    dispatchId: `writeback_dispatch_${buildWritebackHash({
      proposalId: args.proposal.proposalId,
      validationId: args.validation.validationId,
      idempotencyKey: args.proposal.idempotencyKey,
      failureClass: args.failureClass ?? null,
    }).slice(0, 32)}`,
    proposalId: args.proposal.proposalId,
    idempotencyKey: args.proposal.idempotencyKey,
    dispatchStatus,
    dispatchedAt: args.dispatchedAt ?? new Date().toISOString(),
    failureClass: args.failureClass ?? null,
  };
}
