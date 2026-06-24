import {
  hashAcceleratorPrimitiveValue,
  type AcceleratorPrimitiveActorClass,
} from "@/lib/accelerator/primitives";

export type AcceleratorWritebackProposal = {
  schema: "accelerator.writeback_proposal";
  version: 1;
  proposalId: string;
  tenantId: string;
  dataPlaneId: string;
  runtimeScopeId: string;
  targetSystemId: string;
  externalObjectId: string;
  proposedPatch: Record<string, unknown>;
  proposedPatchHash: string;
  policyDecisionId: string;
  primitiveRunId: string;
  projectionId: string;
  outputReceiptId: string;
  idempotencyKey: string;
  status: "proposed" | "validated" | "dispatch_ready" | "dispatched" | "acknowledged" | "failed" | "compensated";
  proposedAt: string;
};

export type AcceleratorWritebackApprovalEvidence = {
  mode: "operator_approved" | "auto_approved_by_policy";
  policyId: string;
  allowed: boolean;
  approvedByActorId?: string | null;
  decidedAt?: string | null;
};

export type AcceleratorWritebackApprovalPolicy = {
  schema: "accelerator.writeback_approval_policy";
  version: 1;
  policyId: string;
  tenantId: string;
  dataPlaneId: string;
  runtimeScopeId: string;
  targetSystemId: string;
  approvalMode: AcceleratorWritebackApprovalEvidence["mode"];
  status: "active" | "disabled";
  allowedActorClasses: readonly AcceleratorPrimitiveActorClass[];
  allowedActorIds: readonly string[];
  allowedPatchFields: readonly string[];
  createdAt: string;
};

export type AcceleratorWritebackValidation = {
  schema: "accelerator.writeback_validation";
  version: 1;
  validationId: string;
  proposalId: string;
  dryRunHash: string;
  policyDecisionId: string;
  allowed: boolean;
  approvalMode: "operator_approved" | "auto_approved_by_policy";
  approvedByActorId: string | null;
  approvalPolicyId: string;
  approvedAt: string;
  validatedAt: string;
};

export type AcceleratorWritebackDispatch = {
  schema: "accelerator.writeback_dispatch";
  version: 1;
  dispatchId: string;
  proposalId: string;
  idempotencyKey: string;
  dispatchStatus: "dispatched" | "failed";
  dispatchedAt: string;
  failureClass: string | null;
};

export type AcceleratorWritebackReceipt = {
  schema: "accelerator.writeback_receipt";
  version: 1;
  receiptId: string;
  tenantId: string;
  dataPlaneId: string;
  runtimeScopeId: string;
  proposalId: string;
  dispatchId: string;
  targetSystemId: string;
  externalObjectId: string;
  externalAckId: string | null;
  externalVersionAfter: string | null;
  status: "acknowledged" | "failed";
  failureClass: string | null;
  receivedAt: string;
};

export type AcceleratorWritebackCompensation = {
  schema: "accelerator.writeback_compensation";
  version: 1;
  compensationId: string;
  proposalId: string;
  receiptId: string | null;
  action: "retry" | "reconcile" | "quarantine";
  reason: string;
  createdAt: string;
};

export type AcceleratorWritebackStore = {
  recordProposal: (proposal: AcceleratorWritebackProposal) => Promise<void> | void;
  recordValidation: (validation: AcceleratorWritebackValidation) => Promise<void> | void;
  readValidation: (validationId: string) => Promise<AcceleratorWritebackValidation | null> | AcceleratorWritebackValidation | null;
  recordDispatch: (dispatch: AcceleratorWritebackDispatch) => Promise<void> | void;
  recordReceipt: (receipt: AcceleratorWritebackReceipt) => Promise<void> | void;
  recordCompensation: (compensation: AcceleratorWritebackCompensation) => Promise<void> | void;
  listProposals: () => Promise<readonly AcceleratorWritebackProposal[]> | readonly AcceleratorWritebackProposal[];
  listReceipts: () => Promise<readonly AcceleratorWritebackReceipt[]> | readonly AcceleratorWritebackReceipt[];
};

export function createInMemoryWritebackStore(): AcceleratorWritebackStore {
  const proposals = new Map<string, AcceleratorWritebackProposal>();
  const validations = new Map<string, AcceleratorWritebackValidation>();
  const dispatches = new Map<string, AcceleratorWritebackDispatch>();
  const receipts = new Map<string, AcceleratorWritebackReceipt>();
  const compensations = new Map<string, AcceleratorWritebackCompensation>();

  return {
    recordProposal: (proposal) => {
      proposals.set(proposal.proposalId, proposal);
    },
    recordValidation: (validation) => {
      validations.set(validation.validationId, validation);
    },
    readValidation: (validationId) => validations.get(validationId) ?? null,
    recordDispatch: (dispatch) => {
      dispatches.set(dispatch.dispatchId, dispatch);
    },
    recordReceipt: (receipt) => {
      receipts.set(receipt.receiptId, receipt);
    },
    recordCompensation: (compensation) => {
      compensations.set(compensation.compensationId, compensation);
    },
    listProposals: () => [...proposals.values()],
    listReceipts: () => [...receipts.values()],
  };
}

export function buildWritebackHash(value: unknown) {
  return hashAcceleratorPrimitiveValue(value);
}
