import {
  buildWritebackHash,
  type AcceleratorWritebackApprovalPolicy,
  type AcceleratorWritebackProposal,
  type AcceleratorWritebackValidation,
} from "./contracts";
import type {
  AcceleratorPrimitiveActor,
  AcceleratorPrimitiveScope,
} from "@/lib/accelerator/primitives";
import { evaluateWritebackApprovalPolicy } from "./approval-policy";

export function validateExternalWriteback(args: {
  proposal: AcceleratorWritebackProposal;
  approvalPolicy: AcceleratorWritebackApprovalPolicy;
  actor: AcceleratorPrimitiveActor;
  scope: AcceleratorPrimitiveScope;
  approvalMode: AcceleratorWritebackValidation["approvalMode"];
  validatedAt?: string | null;
}): AcceleratorWritebackValidation {
  const validatedAt = args.validatedAt ?? new Date().toISOString();
  const approvalEvidence = evaluateWritebackApprovalPolicy({
    proposal: args.proposal,
    policy: args.approvalPolicy,
    actor: args.actor,
    scope: args.scope,
    approvalMode: args.approvalMode,
    decidedAt: validatedAt,
  });
  const dryRunHash = buildWritebackHash({
    proposalId: args.proposal.proposalId,
    targetSystemId: args.proposal.targetSystemId,
    externalObjectId: args.proposal.externalObjectId,
    proposedPatchHash: args.proposal.proposedPatchHash,
    approvalMode: approvalEvidence.mode,
    approvalPolicyId: approvalEvidence.policyId,
    approvalAllowed: approvalEvidence.allowed,
  });
  return {
    schema: "accelerator.writeback_validation",
    version: 1,
    validationId: `writeback_validation_${dryRunHash.slice(0, 32)}`,
    proposalId: args.proposal.proposalId,
    dryRunHash,
    policyDecisionId: buildWritebackPolicyDecisionId(args.proposal, approvalEvidence.policyId),
    allowed: approvalEvidence.allowed,
    approvalMode: approvalEvidence.mode,
    approvedByActorId: approvalEvidence.approvedByActorId ?? null,
    approvalPolicyId: approvalEvidence.policyId,
    approvedAt: approvalEvidence.decidedAt ?? validatedAt,
    validatedAt,
  };
}

export function buildWritebackPolicyDecisionId(
  proposal: AcceleratorWritebackProposal,
  approvalPolicyId = "unknown",
) {
  return `writeback_policy_decision_${buildWritebackHash({
    tenantId: proposal.tenantId,
    dataPlaneId: proposal.dataPlaneId,
    runtimeScopeId: proposal.runtimeScopeId,
    targetSystemId: proposal.targetSystemId,
    externalObjectId: proposal.externalObjectId,
    proposedPatchHash: proposal.proposedPatchHash,
    approvalPolicyId,
    outputReceiptId: proposal.outputReceiptId,
    policyClass: "accelerator.writeback.validate",
  }).slice(0, 32)}`;
}
