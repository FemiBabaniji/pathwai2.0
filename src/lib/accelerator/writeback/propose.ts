import type { AcceleratorOutputMaterializationReceipt } from "@/lib/accelerator/output-plane";
import {
  assertWritebackPatchAllowedByFieldAuthority,
  type AcceleratorExternalFieldAuthorityRule,
  type AcceleratorExternalObjectBinding,
} from "@/lib/accelerator/external-authority";
import { buildWritebackHash, type AcceleratorWritebackProposal } from "./contracts";

export function proposeExternalWriteback(args: {
  outputReceipt: AcceleratorOutputMaterializationReceipt;
  externalObjectBinding: AcceleratorExternalObjectBinding;
  fieldAuthorityRules: readonly AcceleratorExternalFieldAuthorityRule[];
  targetSystemId: string;
  externalObjectId: string;
  proposedPatch: Record<string, unknown>;
  proposedAt?: string | null;
}): AcceleratorWritebackProposal {
  if (args.outputReceipt.targetKind !== "external_writeback") {
    throw new Error("External writeback proposals require an external_writeback output receipt.");
  }
  if (args.outputReceipt.targetSystemId !== args.targetSystemId) {
    throw new Error("External writeback proposal target system must match the output receipt.");
  }
  if (args.outputReceipt.citationPacket.externalObjectId !== args.externalObjectId) {
    throw new Error("External writeback proposal object must match the output citation.");
  }
  if (args.externalObjectBinding.externalSystemId !== args.targetSystemId) {
    throw new Error("External writeback proposal target system must match the external object binding.");
  }
  if (args.externalObjectBinding.externalObjectId !== args.externalObjectId) {
    throw new Error("External writeback proposal object must match the external object binding.");
  }
  if (args.externalObjectBinding.writebackPolicy === "writeback_blocked") {
    throw new Error("External writeback is blocked by the external object binding.");
  }
  assertWritebackPatchAllowedByFieldAuthority({
    rules: args.fieldAuthorityRules,
    targetSystemId: args.targetSystemId,
    objectClass: args.externalObjectBinding.objectClass,
    proposedPatch: args.proposedPatch,
  });
  const proposedPatchHash = buildWritebackHash(args.proposedPatch);
  const idempotencyKey = [
    "accelerator.writeback.propose",
    args.outputReceipt.tenantId,
    args.outputReceipt.runtimeScopeId,
    args.targetSystemId,
    args.externalObjectId,
    proposedPatchHash,
  ].join(":");
  return {
    schema: "accelerator.writeback_proposal",
    version: 1,
    proposalId: `writeback_proposal_${buildWritebackHash(idempotencyKey).slice(0, 32)}`,
    tenantId: args.outputReceipt.tenantId,
    dataPlaneId: args.outputReceipt.dataPlaneId,
    runtimeScopeId: args.outputReceipt.runtimeScopeId,
    targetSystemId: args.targetSystemId,
    externalObjectId: args.externalObjectId,
    proposedPatch: args.proposedPatch,
    proposedPatchHash,
    policyDecisionId: args.outputReceipt.policyDecisionId,
    primitiveRunId: args.outputReceipt.primitiveRunId,
    projectionId: args.outputReceipt.projectionId,
    outputReceiptId: args.outputReceipt.receiptId,
    idempotencyKey,
    status: "proposed",
    proposedAt: args.proposedAt ?? new Date().toISOString(),
  };
}
