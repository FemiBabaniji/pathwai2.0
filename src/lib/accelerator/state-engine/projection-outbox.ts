import { buildAcceleratorObjectProjectionRecord } from "@/lib/accelerator/object-system";
import {
  assertOutputRouteStrictGovernance,
  buildDeterministicOutputRef,
  buildMaterializedOutput,
  resolveProjectionOutputTargetKind,
  type AcceleratorOutputMaterializationArtifact,
  type AcceleratorOutputMaterializationReceipt,
  type AcceleratorOutputRoute,
} from "@/lib/accelerator/output-plane";
import type { AcceleratorPrimitivePolicyDecision } from "@/lib/accelerator/primitives";
import type {
  AcceleratorProjectionOutboxItem,
  AcceleratorStateEngineContext,
  MaterializeProjectionEffectsResult,
} from "./contracts";
import { assertStateEngineContext } from "./security";
import type { AcceleratorStateEngineStore } from "./store";
import { buildRuntimeStateTransition } from "./transitions";
import { resolveStateEngineRuntimeScope } from "./runtime-scope";

export async function materializePortalProjectionEffects(args: {
  context: AcceleratorStateEngineContext;
  store: AcceleratorStateEngineStore;
  materializedAt?: string | null;
  claimOwnerId: string;
  objectId?: string | null;
  outboxItemIds?: readonly string[] | null;
  sourceEventId?: string | null;
  outputRoutes?: readonly AcceleratorOutputRoute[] | null;
  policyDecision?: Pick<AcceleratorPrimitivePolicyDecision, "decisionId" | "allowed"> | null;
  requireStrictOutputReceipts?: boolean;
}): Promise<MaterializeProjectionEffectsResult> {
  const context = assertStateEngineContext(args.context);
  const scope = resolveStateEngineRuntimeScope(context);
  const materializedAt = args.materializedAt ?? new Date().toISOString();
  const claimScope = {
    tenantId: context.tenantId,
    portalId: scope.portalId,
    dataPlaneId: scope.dataPlaneId,
    runtimeScopeId: scope.runtimeScopeId,
    releaseId: context.releaseId,
  };
  if (args.requireStrictOutputReceipts) {
    const candidates = await listPendingProjectionOutboxCandidates({
      store: args.store,
      scope: claimScope,
      sourceEventId: args.sourceEventId ?? null,
      objectId: args.objectId ?? null,
      outboxItemIds: args.outboxItemIds ?? null,
    });
    await assertAllExpectedOutboxItemsClaimed({
      claimed: candidates,
      context,
      expectedOutboxItemIds: args.outboxItemIds ?? null,
      store: args.store,
    });
    await buildMaterializationPlan({
      context,
      materializedAt,
      outputRoutes: args.outputRoutes ?? null,
      policyDecision: args.policyDecision ?? null,
      pending: candidates,
      requireStrictOutputReceipts: true,
      sourceEventsById: await readSourceEventsForProjections(args.store, context, candidates),
    });
  }
  const pending = await args.store.claimProjectionOutboxItems({
    scope: claimScope,
    claimOwnerId: args.claimOwnerId,
    claimedAt: materializedAt,
    sourceEventId: args.sourceEventId,
    objectId: args.objectId,
    outboxItemIds: args.outboxItemIds,
  });
  await assertAllExpectedOutboxItemsClaimed({
    claimed: pending,
    context,
    expectedOutboxItemIds: args.outboxItemIds ?? null,
    store: args.store,
  });
  let materializationPlan: Awaited<ReturnType<typeof buildMaterializationPlan>>;
  try {
    materializationPlan = await buildMaterializationPlan({
      context,
      materializedAt,
      outputRoutes: args.outputRoutes ?? null,
      policyDecision: args.policyDecision ?? null,
      pending,
      requireStrictOutputReceipts: args.requireStrictOutputReceipts ?? false,
      sourceEventsById: await readSourceEventsForProjections(args.store, context, pending),
    });
  } catch (error) {
    await markClaimedOutboxItemsFailed({
      context,
      error,
      failedAt: materializedAt,
      pending,
      store: args.store,
    });
    throw error;
  }
  const { projections, outputReceipts, outputArtifacts } = materializationPlan;
  const transitions = pending.map((item) => buildRuntimeStateTransition({
    context,
    transitionType: "projection.materialized",
    sourceEventId: item.sourceEventId,
    objectId: item.objectId,
    primitiveRunId: item.primitiveRunId,
    occurredAt: materializedAt,
    metadata: {
      outboxItemId: item.outboxItemId,
      businessFunctionId: item.businessFunctionId,
      projectionChannel: item.effect.channel,
    },
  }));
  try {
    for (const projection of projections) await args.store.recordObjectProjection(projection);
    for (const receipt of outputReceipts) await args.store.recordOutputMaterializationReceipt(receipt);
    for (const transition of transitions) await args.store.recordRuntimeTransition(transition);
    for (const item of pending) {
      await args.store.recordProjectionOutboxItem({
        ...item,
        status: "materialized",
        materializedAt,
      });
    }
  } catch (error) {
    await markClaimedOutboxItemsFailed({
      context,
      error,
      failedAt: materializedAt,
      pending,
      store: args.store,
    });
    throw error;
  }

  return { projections, transitions, outputReceipts, outputArtifacts };
}

async function listPendingProjectionOutboxCandidates(args: {
  store: AcceleratorStateEngineStore;
  scope: {
    tenantId: string;
    portalId: string | null;
    dataPlaneId?: string | null;
    runtimeScopeId?: string | null;
    releaseId?: string | null;
  };
  sourceEventId: string | null;
  objectId: string | null;
  outboxItemIds: readonly string[] | null;
}) {
  const ids = args.outboxItemIds?.length ? new Set(args.outboxItemIds) : null;
  return (await args.store.listProjectionOutboxItems(args.scope)).filter((item) => (
    item.status === "pending"
    && (!ids || ids.has(item.outboxItemId))
    && (!args.sourceEventId || item.sourceEventId === args.sourceEventId)
    && (!args.objectId || item.objectId === args.objectId)
  ));
}

async function buildMaterializationPlan(args: {
  context: AcceleratorStateEngineContext;
  materializedAt: string;
  outputRoutes: readonly AcceleratorOutputRoute[] | null;
  pending: readonly AcceleratorProjectionOutboxItem[];
  policyDecision: Pick<AcceleratorPrimitivePolicyDecision, "decisionId" | "allowed"> | null;
  requireStrictOutputReceipts: boolean;
  sourceEventsById: Map<string, Awaited<ReturnType<AcceleratorStateEngineStore["readSourceEvent"]>>>;
}) {
  const projections = args.pending.map((item) => buildAcceleratorObjectProjectionRecord({
    channel: item.effect.channel,
    tenantId: item.tenantId,
    portalId: item.portalId,
    dataPlaneId: item.dataPlaneId ?? args.context.dataPlaneId ?? null,
    runtimeScopeId: item.runtimeScopeId ?? args.context.runtimeScopeId ?? null,
    projectionTargetId: item.projectionTargetId ?? args.context.projectionTargetId ?? null,
    projectionTargetKind: item.projectionTargetKind ?? args.context.projectionTargetKind ?? null,
    sourceEventId: item.sourceEventId,
    objectId: item.objectId,
    primitiveRunId: item.primitiveRunId,
    releaseId: item.releaseId,
    status: "succeeded",
    freshnessAt: args.materializedAt,
    outputRef: buildProjectionOutputRef({
      context: args.context,
      item,
      outputRoutes: args.outputRoutes,
      requireStrictOutputReceipts: args.requireStrictOutputReceipts,
    }),
  }));
  const outputMaterializations = buildOutputMaterializationsForMaterializedProjections({
    context: args.context,
    materializedAt: args.materializedAt,
    outputRoutes: args.outputRoutes,
    policyDecision: args.policyDecision,
    projections,
    requireStrictOutputReceipts: args.requireStrictOutputReceipts,
    sourceEventsById: args.sourceEventsById,
  });
  return {
    projections,
    outputReceipts: outputMaterializations.outputReceipts,
    outputArtifacts: outputMaterializations.outputArtifacts,
  };
}

function buildProjectionOutputRef(args: {
  context: AcceleratorStateEngineContext;
  item: AcceleratorProjectionOutboxItem;
  outputRoutes: readonly AcceleratorOutputRoute[] | null;
  requireStrictOutputReceipts: boolean;
}) {
  if (!args.requireStrictOutputReceipts) {
    return `${args.item.effect.target}://${args.item.businessFunctionId}/${args.item.objectId}`;
  }
  if (!args.outputRoutes?.length) {
    throw new Error("Strict output materialization requires at least one output route.");
  }
  const targetKind = resolveProjectionOutputTargetKind({
    channel: args.item.effect.channel,
    projectionTargetKind: args.item.projectionTargetKind ?? args.context.projectionTargetKind ?? null,
  });
  const route = selectOutputRouteForTarget({
    outputRoutes: args.outputRoutes,
    targetKind,
    projectionTargetId: args.item.projectionTargetId ?? args.context.projectionTargetId ?? null,
  });
  return buildDeterministicOutputRef({
    targetKind: route.targetKind,
    outputRouteId: route.outputRouteId,
    objectId: args.item.objectId,
    primitiveRunId: args.item.primitiveRunId,
    releaseId: args.item.releaseId,
    effectId: args.item.effect.effectId,
  });
}

async function readSourceEventsForProjections(
  store: AcceleratorStateEngineStore,
  context: AcceleratorStateEngineContext,
  projections: readonly { sourceEventId: string }[],
) {
  const sourceEventsById = new Map<string, Awaited<ReturnType<AcceleratorStateEngineStore["readSourceEvent"]>>>();
  for (const projection of projections) {
    if (sourceEventsById.has(projection.sourceEventId)) continue;
    sourceEventsById.set(projection.sourceEventId, await store.readSourceEvent(projection.sourceEventId, {
      tenantId: context.tenantId,
      portalId: context.portalId,
      dataPlaneId: context.dataPlaneId ?? null,
      runtimeScopeId: context.runtimeScopeId ?? null,
      releaseId: context.releaseId,
    }));
  }
  return sourceEventsById;
}

function buildOutputMaterializationsForMaterializedProjections(args: {
  context: AcceleratorStateEngineContext;
  materializedAt: string;
  outputRoutes: readonly AcceleratorOutputRoute[] | null;
  policyDecision: Pick<AcceleratorPrimitivePolicyDecision, "decisionId" | "allowed"> | null;
  projections: readonly ReturnType<typeof buildAcceleratorObjectProjectionRecord>[];
  requireStrictOutputReceipts: boolean;
  sourceEventsById: Map<string, Awaited<ReturnType<AcceleratorStateEngineStore["readSourceEvent"]>>>;
}): {
  outputReceipts: readonly AcceleratorOutputMaterializationReceipt[];
  outputArtifacts: readonly AcceleratorOutputMaterializationArtifact[];
} {
  if (!args.requireStrictOutputReceipts) {
    return { outputReceipts: [], outputArtifacts: [] };
  }
  if (!args.outputRoutes?.length) {
    throw new Error("Strict output materialization requires at least one output route.");
  }
  if (!args.policyDecision?.allowed) {
    throw new Error("Strict output materialization requires an allowed policy decision.");
  }
  const materializedOutputs = args.projections.map((projection) => {
    const sourceEvent = args.sourceEventsById.get(projection.sourceEventId);
    if (!sourceEvent) {
      throw new Error(`Strict output materialization missing source event ${projection.sourceEventId}.`);
    }
    const route = selectOutputRouteForProjection(args.outputRoutes!, projection);
    return buildMaterializedOutput({
      route,
      sourceEvent,
      projection,
      policyDecision: args.policyDecision!,
      outputRef: projection.outputRef,
      materializedAt: args.materializedAt,
    });
  });
  return {
    outputReceipts: materializedOutputs.map((output) => output.receipt),
    outputArtifacts: materializedOutputs.map((output) => output.artifact),
  };
}

function selectOutputRouteForProjection(
  outputRoutes: readonly AcceleratorOutputRoute[],
  projection: ReturnType<typeof buildAcceleratorObjectProjectionRecord>,
) {
  const targetKind = resolveProjectionOutputTargetKind(projection);
  return selectOutputRouteForTarget({
    outputRoutes,
    targetKind,
    projectionTargetId: projection.projectionTargetId,
  });
}

function selectOutputRouteForTarget(args: {
  outputRoutes: readonly AcceleratorOutputRoute[];
  targetKind: AcceleratorOutputRoute["targetKind"];
  projectionTargetId?: string | null;
}) {
  for (const route of args.outputRoutes) assertOutputRouteStrictGovernance(route);
  const matches = args.outputRoutes.filter((route) => (
    route.targetKind === args.targetKind
    && route.projectionTargetId === args.projectionTargetId
  ));
  if (matches.length === 0) {
    throw new Error(`Strict output materialization has no route for projection target ${args.targetKind}.`);
  }
  if (matches.length > 1) {
    throw new Error(`Strict output materialization has multiple routes for projection target ${args.targetKind}.`);
  }
  return matches[0]!;
}

async function markClaimedOutboxItemsFailed(args: {
  context: AcceleratorStateEngineContext;
  error: unknown;
  failedAt: string;
  pending: readonly AcceleratorProjectionOutboxItem[];
  store: AcceleratorStateEngineStore;
}) {
  const errorMessage = args.error instanceof Error ? args.error.message : "Unknown projection materialization error.";
  for (const item of args.pending) {
    await args.store.recordProjectionOutboxItem({
      ...item,
      status: "failed",
      materializedAt: args.failedAt,
    });
    await args.store.recordRuntimeTransition(buildRuntimeStateTransition({
      context: args.context,
      transitionType: "projection.failed",
      sourceEventId: item.sourceEventId,
      objectId: item.objectId,
      primitiveRunId: item.primitiveRunId,
      occurredAt: args.failedAt,
      metadata: {
        outboxItemId: item.outboxItemId,
        businessFunctionId: item.businessFunctionId,
        projectionChannel: item.effect.channel,
        errorMessage,
      },
    }));
  }
}

async function assertAllExpectedOutboxItemsClaimed(args: {
  claimed: readonly { outboxItemId: string }[];
  context: AcceleratorStateEngineContext;
  expectedOutboxItemIds: readonly string[] | null;
  store: AcceleratorStateEngineStore;
}) {
  if (!args.expectedOutboxItemIds?.length) return;
  const expected = new Set(args.expectedOutboxItemIds);
  if (args.claimed.length === expected.size) return;
  const scoped = await args.store.listProjectionOutboxItems({
    tenantId: args.context.tenantId,
    portalId: args.context.portalId,
    dataPlaneId: args.context.dataPlaneId ?? null,
    runtimeScopeId: args.context.runtimeScopeId ?? null,
    releaseId: args.context.releaseId,
  });
  const allAlreadyMaterialized = [...expected].every((outboxItemId) => (
    scoped.find((item) => item.outboxItemId === outboxItemId)?.status === "materialized"
  ));
  if (allAlreadyMaterialized) return;
  throw new Error(`Projection outbox claim missed ${expected.size - args.claimed.length} expected item(s).`);
}
