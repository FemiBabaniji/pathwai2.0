import type {
  AcceleratorPrimitiveActor,
  AcceleratorPrimitiveScope,
} from "@/lib/accelerator/primitives";
import type {
  AcceleratorWritebackApprovalEvidence,
  AcceleratorWritebackApprovalPolicy,
  AcceleratorWritebackProposal,
} from "./contracts";

export function evaluateWritebackApprovalPolicy(args: {
  proposal: AcceleratorWritebackProposal;
  policy: AcceleratorWritebackApprovalPolicy;
  actor: AcceleratorPrimitiveActor;
  scope: AcceleratorPrimitiveScope;
  approvalMode: AcceleratorWritebackApprovalEvidence["mode"];
  decidedAt?: string | null;
}): AcceleratorWritebackApprovalEvidence {
  assertWritebackApprovalPolicyScope(args);
  if (args.policy.status !== "active") {
    throw new Error(`External writeback approval policy ${args.policy.policyId} is not active.`);
  }
  if (args.policy.approvalMode !== args.approvalMode) {
    throw new Error(`External writeback approval policy ${args.policy.policyId} does not authorize ${args.approvalMode}.`);
  }
  assertPatchAllowedByApprovalPolicy(args.proposal, args.policy);
  assertActorAllowedByApprovalPolicy(args);

  return {
    mode: args.approvalMode,
    policyId: args.policy.policyId,
    allowed: true,
    approvedByActorId: args.approvalMode === "operator_approved" ? args.actor.actorId : null,
    decidedAt: args.decidedAt ?? null,
  };
}

function assertWritebackApprovalPolicyScope(args: {
  proposal: AcceleratorWritebackProposal;
  policy: AcceleratorWritebackApprovalPolicy;
  actor: AcceleratorPrimitiveActor;
  scope: AcceleratorPrimitiveScope;
}) {
  if (
    args.policy.tenantId !== args.proposal.tenantId
    || args.policy.dataPlaneId !== args.proposal.dataPlaneId
    || args.policy.runtimeScopeId !== args.proposal.runtimeScopeId
    || args.policy.targetSystemId !== args.proposal.targetSystemId
  ) {
    throw new Error(`External writeback approval policy ${args.policy.policyId} is outside the proposal scope.`);
  }
  if (
    args.scope.tenantId !== args.proposal.tenantId
    || args.scope.dataPlaneId !== args.proposal.dataPlaneId
    || args.scope.runtimeScopeId !== args.proposal.runtimeScopeId
  ) {
    throw new Error("External writeback approval evaluation requires actor scope to match the proposal.");
  }
  if (args.actor.tenantId && args.actor.tenantId !== args.proposal.tenantId) {
    throw new Error("External writeback approval actor is outside the proposal tenant.");
  }
}

function assertPatchAllowedByApprovalPolicy(
  proposal: AcceleratorWritebackProposal,
  policy: AcceleratorWritebackApprovalPolicy,
) {
  if (policy.allowedPatchFields.length === 0) {
    throw new Error(`External writeback approval policy ${policy.policyId} has no allowed patch fields.`);
  }
  if (policy.allowedPatchFields.includes("*")) return;
  const allowed = new Set(policy.allowedPatchFields);
  const blocked = Object.keys(proposal.proposedPatch).filter((fieldPath) => !allowed.has(fieldPath));
  if (blocked.length > 0) {
    throw new Error(`External writeback approval policy ${policy.policyId} blocks fields: ${blocked.join(", ")}.`);
  }
}

function assertActorAllowedByApprovalPolicy(args: {
  policy: AcceleratorWritebackApprovalPolicy;
  actor: AcceleratorPrimitiveActor;
  approvalMode: AcceleratorWritebackApprovalEvidence["mode"];
}) {
  if (!args.policy.allowedActorClasses.includes(args.actor.actorClass)) {
    throw new Error(`External writeback approval policy ${args.policy.policyId} blocks actor class ${args.actor.actorClass}.`);
  }
  if (args.approvalMode === "operator_approved" && !args.actor.actorId) {
    throw new Error("Operator-approved external writeback requires an operator actor id.");
  }
  if (
    args.policy.allowedActorIds.length > 0
    && (!args.actor.actorId || !args.policy.allowedActorIds.includes(args.actor.actorId))
  ) {
    throw new Error(`External writeback approval policy ${args.policy.policyId} blocks actor ${args.actor.actorId ?? "unknown"}.`);
  }
}
