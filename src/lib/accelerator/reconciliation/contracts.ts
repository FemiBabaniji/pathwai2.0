import type { AcceleratorPortalObject, AcceleratorSourceEvent } from "@/lib/accelerator/object-system";
import type {
  AcceleratorOutputMaterializationReceipt,
  AcceleratorOutputTargetKind,
} from "@/lib/accelerator/output-plane";
import type {
  AcceleratorPrimitiveActor,
  AcceleratorPrimitiveRunRecord,
  AcceleratorPrimitiveScope,
} from "@/lib/accelerator/primitives";
import type {
  AcceleratorProjectionOutboxItem,
  AcceleratorStateEngineContext,
  MaterializeProjectionEffectsResult,
} from "@/lib/accelerator/state-engine";
import type {
  AcceleratorWritebackCompensation,
  AcceleratorWritebackDispatch,
  AcceleratorWritebackProposal,
  AcceleratorWritebackReceipt,
} from "@/lib/accelerator/writeback";

export const ACCELERATOR_RECONCILIATION_SCHEMA = "accelerator.reconciliation";
export const ACCELERATOR_RECONCILIATION_VERSION = 1;

export type AcceleratorRecoveryCommandName =
  | "replay_source_event"
  | "replay_primitive_run"
  | "rebuild_projection_target"
  | "reconcile_writeback_receipt"
  | "quarantine_stale_output"
  | "rotate_policy_and_recheck_access";

export type AcceleratorRecoveryCommandResult = {
  schema: "accelerator.recovery_command_result";
  version: 1;
  commandName: AcceleratorRecoveryCommandName;
  commandId: string;
  operatorActorId: string;
  tenantId: string;
  portalId: string | null;
  dataPlaneId: string | null;
  runtimeScopeId: string | null;
  status: "completed";
  startedAt: string;
  completedAt: string;
  evidenceHash: string;
  counts: Record<string, number>;
  reason: string | null;
};

export type AcceleratorReplaySourceEventResult = AcceleratorRecoveryCommandResult & {
  sourceEvent: AcceleratorSourceEvent;
  object: AcceleratorPortalObject | null;
  outboxItems: readonly AcceleratorProjectionOutboxItem[];
};

export type AcceleratorReplayPrimitiveRunResult = AcceleratorRecoveryCommandResult & {
  primitiveRunId: string;
  replayedOutput: Record<string, unknown>;
};

export type AcceleratorRebuildProjectionTargetResult = AcceleratorRecoveryCommandResult & {
  deletedProjectionCount: number;
  deletedOutputReceiptCount: number;
  requeuedOutboxItemIds: readonly string[];
  materialization: MaterializeProjectionEffectsResult;
};

export type AcceleratorReconcileWritebackReceiptResult = AcceleratorRecoveryCommandResult & {
  proposal: AcceleratorWritebackProposal;
  dispatch: AcceleratorWritebackDispatch | null;
  receipt: AcceleratorWritebackReceipt;
  compensation: AcceleratorWritebackCompensation | null;
  restoredReceipt: boolean;
};

export type AcceleratorQuarantineStaleOutputResult = AcceleratorRecoveryCommandResult & {
  quarantinedOutboxItemIds: readonly string[];
  quarantinedReceiptIds: readonly string[];
};

export type AcceleratorPolicyRotationReplayResult = AcceleratorRecoveryCommandResult & {
  previousDecision: Record<string, unknown>;
  rotatedDecision: Record<string, unknown>;
};

export type AcceleratorRebuildTargetFilter = {
  targetKinds?: readonly AcceleratorOutputTargetKind[] | null;
  projectionTargetIds?: readonly string[] | null;
  sourceEventId?: string | null;
  objectId?: string | null;
  outboxItemIds?: readonly string[] | null;
};

export type AcceleratorRecoveryRuntime = {
  context: AcceleratorStateEngineContext;
  operatorActorId: string;
  startedAt?: string | null;
  completedAt?: string | null;
};

export type AcceleratorWritebackRecoveryRuntime = {
  actor: AcceleratorPrimitiveActor;
  scope: AcceleratorPrimitiveScope;
};

export type AcceleratorReplayPrimitiveRunRecord = Pick<
  AcceleratorPrimitiveRunRecord,
  "runId" | "primitiveId" | "status" | "idempotencyKey" | "inputHash" | "outputHash"
>;

export type AcceleratorExternalAckRecoveryEvidence = {
  status: "acknowledged" | "failed";
  externalAckId: string | null;
  externalVersionAfter: string | null;
  failureClass?: string | null;
  receivedAt?: string | null;
};

export type AcceleratorProjectionRebuildPlan = {
  filter?: AcceleratorRebuildTargetFilter | null;
  materializedAt?: string | null;
  claimOwnerId?: string | null;
  deleteExistingDerivedState?: boolean | null;
  includeQuarantinedFailedOutbox?: boolean | null;
};

export type AcceleratorRecoveredOutputReceiptSummary = Pick<
  AcceleratorOutputMaterializationReceipt,
  "receiptId" | "targetKind" | "outputRef" | "sourceEventId" | "objectId"
>;
