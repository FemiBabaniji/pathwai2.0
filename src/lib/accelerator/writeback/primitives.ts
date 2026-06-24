import {
  hashAcceleratorPrimitiveValue,
  runAcceleratorPrimitive,
  type AcceleratorPrimitiveActor,
  type AcceleratorPrimitiveRunStore,
  type AcceleratorPrimitiveScope,
} from "@/lib/accelerator/primitives";
import type { AcceleratorStateEngineStore } from "@/lib/accelerator/state-engine";
import type {
  AcceleratorExternalFieldAuthorityRule,
  AcceleratorExternalObjectBinding,
} from "@/lib/accelerator/external-authority";
import type { AcceleratorOutputMaterializationReceipt } from "@/lib/accelerator/output-plane";
import {
  compensateExternalWriteback,
} from "./compensation";
import { dispatchExternalWriteback } from "./dispatch";
import { proposeExternalWriteback } from "./propose";
import { recordExternalWritebackReceipt } from "./receipts";
import type { AcceleratorExternalWritebackAdapter } from "./external-adapter";
import { validateExternalWriteback } from "./validate";
import type {
  AcceleratorWritebackCompensation,
  AcceleratorWritebackDispatch,
  AcceleratorWritebackProposal,
  AcceleratorWritebackReceipt,
  AcceleratorWritebackValidation,
} from "./contracts";

type WritebackPrimitiveRuntimeArgs = {
  actor: AcceleratorPrimitiveActor;
  scope: AcceleratorPrimitiveScope;
  primitiveRunStore?: AcceleratorPrimitiveRunStore | null;
  stateEngineStore?: AcceleratorStateEngineStore | null;
};

export function runExternalWritebackProposePrimitive(args: WritebackPrimitiveRuntimeArgs & {
  outputReceipt: AcceleratorOutputMaterializationReceipt;
  externalObjectBinding: AcceleratorExternalObjectBinding;
  fieldAuthorityRules: readonly AcceleratorExternalFieldAuthorityRule[];
  targetSystemId: string;
  externalObjectId: string;
  proposedPatch: Record<string, unknown>;
  proposedAt?: string | null;
}) {
  return runWritebackPrimitive({
    primitiveId: "accelerator.writeback.propose",
    args,
    idempotencyKey: [
      "accelerator.writeback.propose",
      args.outputReceipt.receiptId,
      args.targetSystemId,
      args.externalObjectId,
      hashAcceleratorPrimitiveValue(args.proposedPatch),
    ].join(":"),
    handler: async () => {
      const proposal = proposeExternalWriteback(args);
      await args.stateEngineStore?.recordWritebackProposal(proposal);
      return proposal;
    },
  });
}

export function runExternalWritebackValidatePrimitive(args: WritebackPrimitiveRuntimeArgs & {
  proposal: AcceleratorWritebackProposal;
  approvalPolicyId: string;
  approvalMode: AcceleratorWritebackValidation["approvalMode"];
  validatedAt?: string | null;
}) {
  if (!args.stateEngineStore) {
    throw new Error("External writeback validate primitive requires a durable state-engine store.");
  }
  return runWritebackPrimitive({
    primitiveId: "accelerator.writeback.validate",
    args,
    idempotencyKey: [
      "accelerator.writeback.validate",
      args.proposal.proposalId,
      args.proposal.proposedPatchHash,
      args.approvalMode,
      args.approvalPolicyId,
    ].join(":"),
    handler: async () => {
      const approvalPolicy = await args.stateEngineStore!.readWritebackApprovalPolicy(args.approvalPolicyId, {
        tenantId: args.proposal.tenantId,
        portalId: null,
        dataPlaneId: args.proposal.dataPlaneId,
        runtimeScopeId: args.proposal.runtimeScopeId,
      });
      if (!approvalPolicy) {
        throw new Error("External writeback validate primitive requires a persisted approval policy.");
      }
      const validation = validateExternalWriteback({
        proposal: args.proposal,
        approvalPolicy,
        actor: args.actor,
        scope: args.scope,
        approvalMode: args.approvalMode,
        validatedAt: args.validatedAt,
      });
      await args.stateEngineStore?.recordWritebackValidation(validation);
      return validation;
    },
  });
}

export function runExternalWritebackDispatchPrimitive(args: WritebackPrimitiveRuntimeArgs & {
  proposal: AcceleratorWritebackProposal;
  validation: AcceleratorWritebackValidation;
  dispatchedAt?: string | null;
  failureClass?: string | null;
}) {
  if (!args.stateEngineStore) {
    throw new Error("External writeback dispatch primitive requires a durable state-engine store.");
  }
  return runWritebackPrimitive({
    primitiveId: "accelerator.writeback.dispatch",
    args,
    idempotencyKey: [
      "accelerator.writeback.dispatch",
      args.proposal.proposalId,
      args.validation.validationId,
      args.failureClass ?? "dispatch",
    ].join(":"),
    handler: async () => {
      const persistedValidation = await args.stateEngineStore!.readWritebackValidation(args.validation.validationId, {
        tenantId: args.proposal.tenantId,
        portalId: null,
        dataPlaneId: args.proposal.dataPlaneId,
        runtimeScopeId: args.proposal.runtimeScopeId,
      });
      if (!persistedValidation) {
        throw new Error("External writeback dispatch primitive requires a persisted validation record.");
      }
      const dispatch = dispatchExternalWriteback({ ...args, persistedValidation });
      await args.stateEngineStore?.recordWritebackDispatch(dispatch);
      return dispatch;
    },
  });
}

export function runExternalWritebackRecordAckPrimitive(args: WritebackPrimitiveRuntimeArgs & {
  proposal: AcceleratorWritebackProposal;
  dispatch: AcceleratorWritebackDispatch;
  externalAdapter: AcceleratorExternalWritebackAdapter;
  receivedAt?: string | null;
}) {
  return runWritebackPrimitive({
    primitiveId: "accelerator.writeback.record_ack",
    args,
    idempotencyKey: [
      "accelerator.writeback.record_ack",
      args.proposal.proposalId,
      args.dispatch.dispatchId,
      args.proposal.targetSystemId,
      args.proposal.externalObjectId,
    ].join(":"),
    handler: async () => {
      const adapterResult = await args.externalAdapter.dispatchWriteback({
        proposal: args.proposal,
        dispatch: args.dispatch,
      });
      const receipt = recordExternalWritebackReceipt({
        proposal: args.proposal,
        dispatch: args.dispatch,
        adapterResult,
        receivedAt: args.receivedAt,
      });
      await args.stateEngineStore?.recordWritebackReceipt(receipt);
      return receipt;
    },
  });
}

export function runExternalWritebackCompensatePrimitive(args: WritebackPrimitiveRuntimeArgs & {
  proposal: AcceleratorWritebackProposal;
  receipt?: AcceleratorWritebackReceipt | null;
  action: AcceleratorWritebackCompensation["action"];
  reason: string;
  createdAt?: string | null;
}) {
  return runWritebackPrimitive({
    primitiveId: "accelerator.writeback.compensate",
    args,
    idempotencyKey: [
      "accelerator.writeback.compensate",
      args.proposal.proposalId,
      args.receipt?.receiptId ?? "no_receipt",
      args.action,
      hashAcceleratorPrimitiveValue(args.reason),
    ].join(":"),
    handler: async () => {
      const compensation = compensateExternalWriteback(args);
      await args.stateEngineStore?.recordWritebackCompensation(compensation);
      return compensation;
    },
  });
}

function runWritebackPrimitive<Output>(args: {
  primitiveId: string;
  args: WritebackPrimitiveRuntimeArgs;
  idempotencyKey: string;
  handler: () => Promise<Output> | Output;
}) {
  return runAcceleratorPrimitive<unknown, Output>({
    primitiveId: args.primitiveId,
    actor: args.args.actor,
    scope: args.args.scope,
    input: { idempotencyKey: args.idempotencyKey },
    store: args.args.primitiveRunStore ?? null,
    recordingMode: args.args.primitiveRunStore ? "required" : "best_effort",
    runId: `primitive_run_${hashAcceleratorPrimitiveValue({
      primitiveId: args.primitiveId,
      idempotencyKey: args.idempotencyKey,
    }).slice(0, 32)}`,
    idempotencyKey: args.idempotencyKey,
    metadata: { lifecycle: "external_writeback" },
    handler: args.handler,
  });
}
