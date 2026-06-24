import {
  assertOutputRouteStrictGovernance,
  type AcceleratorOutputRoute,
} from "@/lib/accelerator/output-plane";
import {
  advancePortalObjectState,
  materializePortalProjectionEffects,
  readPortalRuntimeSnapshot,
  runPortalBusinessFunction,
  type AcceleratorProjectionOutboxItem,
  type AcceleratorRuntimeScopeProjectionTarget,
  type AcceleratorStateEngineContext,
  type AcceleratorStateEngineStore,
} from "@/lib/accelerator/state-engine";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives";
import {
  recordExternalWritebackReceipt,
  runExternalWritebackCompensatePrimitive,
} from "@/lib/accelerator/writeback";
import type {
  AcceleratorExternalAckRecoveryEvidence,
  AcceleratorPolicyRotationReplayResult,
  AcceleratorProjectionRebuildPlan,
  AcceleratorQuarantineStaleOutputResult,
  AcceleratorRebuildProjectionTargetResult,
  AcceleratorRecoveryCommandName,
  AcceleratorRecoveryCommandResult,
  AcceleratorRecoveryRuntime,
  AcceleratorReconcileWritebackReceiptResult,
  AcceleratorReplayPrimitiveRunRecord,
  AcceleratorReplayPrimitiveRunResult,
  AcceleratorReplaySourceEventResult,
  AcceleratorWritebackRecoveryRuntime,
} from "./contracts";

export async function replaySourceEvent(args: AcceleratorRecoveryRuntime & {
  store: AcceleratorStateEngineStore;
  sourceEventId: string;
  objectClass: Parameters<typeof advancePortalObjectState>[0]["input"]["objectClass"];
  businessFunctionId?: string | null;
  patch?: Record<string, unknown> | null;
}): Promise<AcceleratorReplaySourceEventResult> {
  const times = commandTimes(args);
  const sourceEvent = await args.store.readSourceEvent(args.sourceEventId, args.context);
  if (!sourceEvent) throw new Error(`Cannot replay missing source event ${args.sourceEventId}.`);
  const objectResult = await advancePortalObjectState({
    context: args.context,
    store: args.store,
    input: {
      sourceEvent,
      objectClass: args.objectClass,
    },
  });
  let outboxItems: readonly AcceleratorProjectionOutboxItem[] = [];
  if (args.businessFunctionId && objectResult.object) {
    const businessFunction = await runPortalBusinessFunction({
      context: args.context,
      store: args.store,
      input: {
        object: objectResult.object,
        sourceEvent,
        businessFunctionId: args.businessFunctionId,
        patch: args.patch ?? undefined,
        occurredAt: times.completedAt,
      },
    });
    outboxItems = businessFunction.outboxItems;
  }
  return {
    ...commandResult("replay_source_event", args, times, {
      sourceEventId: sourceEvent.sourceEventId,
      objectId: objectResult.object?.objectId ?? null,
      outboxItemIds: outboxItems.map((item) => item.outboxItemId),
    }, {
      objects: objectResult.object ? 1 : 0,
      outboxItems: outboxItems.length,
    }),
    sourceEvent,
    object: objectResult.object,
    outboxItems,
  };
}

export async function replayPrimitiveRun(args: AcceleratorRecoveryRuntime & {
  primitiveRun: AcceleratorReplayPrimitiveRunRecord;
  replay: () => Promise<Record<string, unknown>> | Record<string, unknown>;
}): Promise<AcceleratorReplayPrimitiveRunResult> {
  const times = commandTimes(args);
  if (args.primitiveRun.status !== "succeeded" && args.primitiveRun.status !== "failed") {
    throw new Error(`Primitive run ${args.primitiveRun.runId} is not replayable from status ${args.primitiveRun.status}.`);
  }
  const replayedOutput = await args.replay();
  const outputHash = hashAcceleratorPrimitiveValue(replayedOutput);
  if (args.primitiveRun.outputHash && args.primitiveRun.outputHash !== outputHash) {
    throw new Error(`Primitive replay output hash mismatch for ${args.primitiveRun.runId}.`);
  }
  return {
    ...commandResult("replay_primitive_run", args, times, {
      primitiveRunId: args.primitiveRun.runId,
      primitiveId: args.primitiveRun.primitiveId,
      outputHash,
    }, { primitiveRuns: 1 }),
    primitiveRunId: args.primitiveRun.runId,
    replayedOutput,
  };
}

export async function rebuildProjectionTarget(args: AcceleratorRecoveryRuntime & {
  store: AcceleratorStateEngineStore;
  plan: AcceleratorProjectionRebuildPlan;
}): Promise<AcceleratorRebuildProjectionTargetResult> {
  const times = commandTimes(args);
  rejectCallerSuppliedRebuildAuthority(args.plan);
  const filter = args.plan.filter ?? {};
  const scope = commandScope(args.context);
  const outputRoutes = await loadGovernedRecoveryOutputRoutes({
    context: args.context,
    store: args.store,
    filter,
  });
  const policyDecision = deriveRecoveryOutputPolicyDecision({
    context: args.context,
    outputRoutes,
  });
  const targetKinds = new Set(outputRoutes.map((route) => route.targetKind));
  const projectionTargetIds = filter.projectionTargetIds ? new Set(filter.projectionTargetIds) : null;
  const outboxItemIds = filter.outboxItemIds ? new Set(filter.outboxItemIds) : null;
  const outbox = await args.store.listProjectionOutboxItems(scope);
  const matchingOutbox = outbox.filter((item) => (
    typeof item.projectionTargetKind === "string"
    && targetKinds.has(item.projectionTargetKind)
    && (!projectionTargetIds || (typeof item.projectionTargetId === "string" && projectionTargetIds.has(item.projectionTargetId)))
    && (!filter.sourceEventId || item.sourceEventId === filter.sourceEventId)
    && (!filter.objectId || item.objectId === filter.objectId)
    && (!outboxItemIds || outboxItemIds.has(item.outboxItemId))
  ));
  const failedOutbox = matchingOutbox.filter((item) => item.status === "failed");
  if (failedOutbox.length && !args.plan.includeQuarantinedFailedOutbox) {
    throw new Error("Recovery rebuild found quarantined or failed output; set includeQuarantinedFailedOutbox to rebuild it.");
  }
  const requeued = matchingOutbox.filter((item) => (
    item.status === "materialized"
    || (args.plan.includeQuarantinedFailedOutbox && item.status === "failed")
  ));
  let deletedProjectionCount = 0;
  let deletedOutputReceiptCount = 0;

  if (args.plan.deleteExistingDerivedState ?? true) {
    for (const route of outputRoutes) {
      deletedProjectionCount += await args.store.deleteObjectProjections({
        ...scope,
        projectionTargetId: route.projectionTargetId,
        projectionTargetKind: route.targetKind,
      });
      deletedOutputReceiptCount += await args.store.deleteOutputMaterializationReceipts({
        ...scope,
        projectionTargetId: route.projectionTargetId,
        targetKind: route.targetKind,
      });
    }
  }

  for (const item of requeued) {
    await args.store.recordProjectionOutboxItem({
      ...item,
      status: "pending",
      materializedAt: null,
    });
  }
  const materialization = await materializePortalProjectionEffects({
    context: args.context,
    store: args.store,
    claimOwnerId: args.plan.claimOwnerId ?? `operator_rebuild_${args.operatorActorId}`,
    sourceEventId: filter.sourceEventId ?? undefined,
    objectId: filter.objectId ?? undefined,
    outboxItemIds: filter.outboxItemIds ?? requeued.map((item) => item.outboxItemId),
    outputRoutes,
    policyDecision,
    requireStrictOutputReceipts: true,
    materializedAt: args.plan.materializedAt ?? times.completedAt,
  });
  return {
    ...commandResult("rebuild_projection_target", args, times, {
      deletedProjectionCount,
      deletedOutputReceiptCount,
      requeuedOutboxItemIds: requeued.map((item) => item.outboxItemId),
      rebuiltReceiptIds: materialization.outputReceipts.map((receipt) => receipt.receiptId),
    }, {
      deletedProjections: deletedProjectionCount,
      deletedOutputReceipts: deletedOutputReceiptCount,
      requeuedOutboxItems: requeued.length,
      rebuiltOutputReceipts: materialization.outputReceipts.length,
    }),
    deletedProjectionCount,
    deletedOutputReceiptCount,
    requeuedOutboxItemIds: requeued.map((item) => item.outboxItemId),
    materialization,
  };
}

export async function reconcileWritebackReceipt(args: AcceleratorRecoveryRuntime & AcceleratorWritebackRecoveryRuntime & {
  store: AcceleratorStateEngineStore;
  proposalId: string;
  receiptId?: string | null;
  dispatchId?: string | null;
  externalAckEvidence?: AcceleratorExternalAckRecoveryEvidence | null;
  reason: string;
}): Promise<AcceleratorReconcileWritebackReceiptResult> {
  const times = commandTimes(args);
  const proposals = await args.store.listWritebackProposals(commandScope(args.context));
  const proposal = proposals.find((candidate) => candidate.proposalId === args.proposalId);
  if (!proposal) throw new Error(`Cannot reconcile missing writeback proposal ${args.proposalId}.`);
  const receipts = await args.store.listWritebackReceipts(commandScope(args.context));
  const receipt = receipts.find((candidate) => (
    (args.receiptId && candidate.receiptId === args.receiptId)
    || (!args.receiptId && args.dispatchId && candidate.dispatchId === args.dispatchId)
  ));
  if (!receipt && args.externalAckEvidence) {
    if (!args.dispatchId) throw new Error("Writeback receipt recovery from ACK evidence requires a durable dispatch id.");
    const dispatch = await args.store.readWritebackDispatch(args.dispatchId, commandScope(args.context));
    if (!dispatch) throw new Error(`Cannot recover writeback receipt from missing durable dispatch ${args.dispatchId}.`);
    if (dispatch.proposalId !== proposal.proposalId) {
      throw new Error("Writeback receipt recovery dispatch does not belong to the proposal.");
    }
    const recoveredReceipt = recordExternalWritebackReceipt({
      proposal,
      dispatch,
      adapterResult: {
        status: args.externalAckEvidence.status,
        externalAckId: args.externalAckEvidence.externalAckId,
        externalVersionAfter: args.externalAckEvidence.externalVersionAfter,
        failureClass: args.externalAckEvidence.failureClass ?? null,
        receivedAt: args.externalAckEvidence.receivedAt ?? null,
      },
      receivedAt: args.externalAckEvidence.receivedAt ?? times.completedAt,
    });
    if (args.receiptId && recoveredReceipt.receiptId !== args.receiptId) {
      throw new Error("Recovered writeback receipt id does not match requested receipt id.");
    }
    await args.store.recordWritebackReceipt(recoveredReceipt);
    return {
      ...commandResult("reconcile_writeback_receipt", args, times, {
        proposalId: proposal.proposalId,
        dispatchId: dispatch.dispatchId,
        receiptId: recoveredReceipt.receiptId,
        externalAckId: recoveredReceipt.externalAckId,
        restoredReceipt: true,
      }, {
        recoveredReceipts: 1,
      }),
      proposal,
      dispatch,
      receipt: recoveredReceipt,
      compensation: null,
      restoredReceipt: true,
    };
  }
  if (!receipt) throw new Error(`Cannot reconcile missing writeback receipt ${args.receiptId ?? args.dispatchId ?? args.proposalId}.`);
  const dispatch = await args.store.readWritebackDispatch(receipt.dispatchId, commandScope(args.context));
  if (!dispatch) throw new Error(`Cannot reconcile writeback receipt ${receipt.receiptId} without durable dispatch ${receipt.dispatchId}.`);
  const compensation = await runExternalWritebackCompensatePrimitive({
    actor: args.actor,
    scope: args.scope,
    stateEngineStore: args.store,
    proposal,
    receipt,
    action: "reconcile",
    reason: args.reason,
    createdAt: times.completedAt,
  });
  return {
    ...commandResult("reconcile_writeback_receipt", args, times, {
      proposalId: proposal.proposalId,
      dispatchId: dispatch.dispatchId,
      receiptId: receipt.receiptId,
      compensationId: compensation.compensationId,
    }, { compensations: 1 }),
    proposal,
    dispatch,
    receipt,
    compensation,
    restoredReceipt: false,
  };
}

export async function quarantineStaleOutput(args: AcceleratorRecoveryRuntime & {
  store: AcceleratorStateEngineStore;
  reason: string;
  filter?: {
    sourceEventId?: string | null;
    targetKinds?: readonly string[] | null;
  } | null;
}): Promise<AcceleratorQuarantineStaleOutputResult> {
  const times = commandTimes(args);
  const targetKinds = args.filter?.targetKinds ? new Set(args.filter.targetKinds) : null;
  const scope = commandScope(args.context);
  const outbox = await args.store.listProjectionOutboxItems(scope);
  const receipts = await args.store.listOutputMaterializationReceipts(scope);
  const staleOutbox = outbox.filter((item) => (
    item.status !== "pending"
    && (!args.filter?.sourceEventId || item.sourceEventId === args.filter.sourceEventId)
    && (!targetKinds || (typeof item.projectionTargetKind === "string" && targetKinds.has(item.projectionTargetKind)))
  ));
  for (const item of staleOutbox) {
    await args.store.recordProjectionOutboxItem({
      ...item,
      status: "failed",
      materializedAt: times.completedAt,
    });
  }
  const quarantinedReceiptIds = receipts.filter((receipt) => (
    (!args.filter?.sourceEventId || receipt.sourceEventId === args.filter.sourceEventId)
    && (!targetKinds || targetKinds.has(receipt.targetKind))
  )).map((receipt) => receipt.receiptId);
  return {
    ...commandResult("quarantine_stale_output", args, times, {
      reason: args.reason,
      outboxItemIds: staleOutbox.map((item) => item.outboxItemId),
      receiptIds: quarantinedReceiptIds,
    }, {
      quarantinedOutboxItems: staleOutbox.length,
      quarantinedReceipts: quarantinedReceiptIds.length,
    }),
    quarantinedOutboxItemIds: staleOutbox.map((item) => item.outboxItemId),
    quarantinedReceiptIds,
  };
}

export async function rotatePolicyAndRecheckAccess(args: AcceleratorRecoveryRuntime & {
  rotate: () => Promise<Record<string, unknown>> | Record<string, unknown>;
  recheck: () => Promise<Record<string, unknown>> | Record<string, unknown>;
}): Promise<AcceleratorPolicyRotationReplayResult> {
  const times = commandTimes(args);
  const previousDecision = await args.rotate();
  const rotatedDecision = await args.recheck();
  return {
    ...commandResult("rotate_policy_and_recheck_access", args, times, {
      previousDecision,
      rotatedDecision,
    }, { policyRechecks: 1 }),
    previousDecision,
    rotatedDecision,
  };
}

export async function readRecoverySnapshot(args: {
  context: AcceleratorStateEngineContext;
  store: AcceleratorStateEngineStore;
}) {
  return readPortalRuntimeSnapshot(args);
}

function rejectCallerSuppliedRebuildAuthority(plan: AcceleratorProjectionRebuildPlan) {
  const authority = plan as AcceleratorProjectionRebuildPlan & {
    outputRoutes?: unknown;
    policyDecision?: unknown;
  };
  if ("outputRoutes" in authority || "policyDecision" in authority) {
    throw new Error("Recovery rebuild loads durable output routes and derives policy server-side; caller-supplied route or policy authority is rejected.");
  }
}

async function loadGovernedRecoveryOutputRoutes(args: {
  context: AcceleratorStateEngineContext;
  store: AcceleratorStateEngineStore;
  filter: NonNullable<AcceleratorProjectionRebuildPlan["filter"]>;
}) {
  const scope = commandScope(args.context);
  const targetKinds = args.filter.targetKinds ? new Set(args.filter.targetKinds) : null;
  const projectionTargetIds = args.filter.projectionTargetIds ? new Set(args.filter.projectionTargetIds) : null;
  const [routes, targets] = await Promise.all([
    args.store.listOutputRoutes(scope),
    args.store.listRuntimeScopeProjectionTargets(scope),
  ]);
  const targetById = new Map(targets.map((target) => [target.projectionTargetId, target]));
  const selectedRoutes = routes.filter((route) => (
    (!targetKinds || targetKinds.has(route.targetKind))
    && (!projectionTargetIds || (typeof route.projectionTargetId === "string" && projectionTargetIds.has(route.projectionTargetId)))
  ));
  if (!selectedRoutes.length) {
    throw new Error("Recovery rebuild found no persisted governed output routes for the requested runtime scope.");
  }
  for (const route of selectedRoutes) {
    assertGovernedRecoveryRoute(route, targetById);
  }
  return selectedRoutes;
}

function assertGovernedRecoveryRoute(
  route: AcceleratorOutputRoute,
  targetById: ReadonlyMap<string, AcceleratorRuntimeScopeProjectionTarget>,
) {
  assertOutputRouteStrictGovernance(route);
  if (!route.projectionTargetId) {
    throw new Error(`Output route ${route.outputRouteId} must bind to a persisted projection target.`);
  }
  const target = targetById.get(route.projectionTargetId);
  if (
    !target
    || target.targetKind !== route.targetKind
    || target.targetSystemId !== route.targetSystemId
    || target.requiredCitationPolicy !== route.requiredCitationPolicy
    || target.requiredPolicyClass !== route.requiredPolicyClass
  ) {
    throw new Error(`Output route ${route.outputRouteId} does not match a persisted projection target.`);
  }
}

function deriveRecoveryOutputPolicyDecision(args: {
  context: AcceleratorStateEngineContext;
  outputRoutes: readonly AcceleratorOutputRoute[];
}) {
  return {
    decisionId: `operator_recovery_output_policy_${hashAcceleratorPrimitiveValue({
      tenantId: args.context.tenantId,
      portalId: args.context.portalId,
      dataPlaneId: args.context.dataPlaneId ?? null,
      runtimeScopeId: args.context.runtimeScopeId ?? null,
      tenantAdmissionDecisionId: args.context.tenantContext.admissionDecisionId,
      routes: args.outputRoutes.map((route) => ({
        outputRouteId: route.outputRouteId,
        projectionTargetId: route.projectionTargetId,
        targetKind: route.targetKind,
        targetSystemId: route.targetSystemId,
        requiredPolicyClass: route.requiredPolicyClass,
      })).sort((a, b) => a.outputRouteId.localeCompare(b.outputRouteId)),
    }).slice(0, 32)}`,
    allowed: true,
  };
}

function commandResult(
  commandName: AcceleratorRecoveryCommandName,
  runtime: AcceleratorRecoveryRuntime,
  times: { startedAt: string; completedAt: string },
  evidence: Record<string, unknown>,
  counts: Record<string, number>,
): AcceleratorRecoveryCommandResult {
  const scope = commandScope(runtime.context);
  const evidenceHash = hashAcceleratorPrimitiveValue({
    commandName,
    operatorActorId: runtime.operatorActorId,
    scope,
    evidence,
  });
  return {
    schema: "accelerator.recovery_command_result",
    version: 1,
    commandName,
    commandId: `accelerator_recovery_${evidenceHash.slice(0, 32)}`,
    operatorActorId: runtime.operatorActorId,
    tenantId: scope.tenantId,
    portalId: scope.portalId,
    dataPlaneId: scope.dataPlaneId ?? null,
    runtimeScopeId: scope.runtimeScopeId ?? null,
    status: "completed",
    startedAt: times.startedAt,
    completedAt: times.completedAt,
    evidenceHash,
    counts,
    reason: null,
  };
}

function commandTimes(args: AcceleratorRecoveryRuntime) {
  const startedAt = args.startedAt ?? new Date().toISOString();
  return {
    startedAt,
    completedAt: args.completedAt ?? startedAt,
  };
}

function commandScope(context: AcceleratorStateEngineContext) {
  return {
    tenantId: context.tenantId,
    portalId: context.portalId,
    dataPlaneId: context.dataPlaneId ?? null,
    runtimeScopeId: context.runtimeScopeId ?? null,
    releaseId: context.releaseId,
  };
}
