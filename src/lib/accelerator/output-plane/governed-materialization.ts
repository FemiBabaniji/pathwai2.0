import {
  materializePortalProjectionEffects,
  type AcceleratorRuntimeScopeProjectionTarget,
  type AcceleratorStateEngineContext,
  type AcceleratorStateEngineStore,
  type MaterializeProjectionEffectsResult,
  type Scope,
} from "@/lib/accelerator/state-engine";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives";
import {
  assertOutputRouteStrictGovernance,
  type AcceleratorOutputRoute,
  type AcceleratorOutputTargetKind,
} from "./contracts";

export type AcceleratorGovernedOutputMaterializationResult = MaterializeProjectionEffectsResult & {
  outputRoutes: readonly AcceleratorOutputRoute[];
  policyDecision: {
    decisionId: string;
    allowed: true;
  };
};

export async function materializeGovernedRuntimeOutputs(args: {
  context: AcceleratorStateEngineContext;
  store: AcceleratorStateEngineStore;
  claimOwnerId: string;
  materializedAt?: string | null;
  objectId?: string | null;
  outboxItemIds?: readonly string[] | null;
  projectionTargetIds?: readonly string[] | null;
  sourceEventId?: string | null;
  targetKinds?: readonly AcceleratorOutputTargetKind[] | null;
}): Promise<AcceleratorGovernedOutputMaterializationResult> {
  rejectCallerSuppliedOutputAuthority(args);
  const outputRoutes = await loadPersistedGovernedRoutes(args);
  const policyDecision = deriveGovernedOutputPolicy({
    context: args.context,
    outputRoutes,
  });
  const materialization = await materializePortalProjectionEffects({
    context: args.context,
    store: args.store,
    claimOwnerId: args.claimOwnerId,
    objectId: args.objectId ?? undefined,
    sourceEventId: args.sourceEventId ?? undefined,
    outboxItemIds: args.outboxItemIds ?? undefined,
    outputRoutes,
    policyDecision,
    requireStrictOutputReceipts: true,
    materializedAt: args.materializedAt ?? null,
  });
  return {
    ...materialization,
    outputRoutes,
    policyDecision,
  };
}

function rejectCallerSuppliedOutputAuthority(args: unknown) {
  const unsafe = args as {
    outputRoutes?: unknown;
    policyDecision?: unknown;
  };
  if ("outputRoutes" in unsafe || "policyDecision" in unsafe) {
    throw new Error("Governed output materialization loads persisted routes and derives policy server-side; caller-supplied output authority is rejected.");
  }
}

async function loadPersistedGovernedRoutes(args: {
  context: AcceleratorStateEngineContext;
  store: AcceleratorStateEngineStore;
  projectionTargetIds?: readonly string[] | null;
  targetKinds?: readonly AcceleratorOutputTargetKind[] | null;
}) {
  const scope = materializationScope(args.context);
  const targetKinds = args.targetKinds ? new Set(args.targetKinds) : null;
  const projectionTargetIds = args.projectionTargetIds ? new Set(args.projectionTargetIds) : null;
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
    throw new Error("Governed output materialization found no persisted output routes for the requested runtime scope.");
  }
  for (const route of selectedRoutes) {
    assertPersistedRouteTarget(route, targetById);
  }
  return selectedRoutes;
}

function assertPersistedRouteTarget(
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

function deriveGovernedOutputPolicy(args: {
  context: AcceleratorStateEngineContext;
  outputRoutes: readonly AcceleratorOutputRoute[];
}) {
  return {
    decisionId: `governed_output_policy_${hashAcceleratorPrimitiveValue({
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
    allowed: true as const,
  };
}

function materializationScope(context: AcceleratorStateEngineContext): Scope {
  return {
    tenantId: context.tenantId,
    portalId: context.portalId,
    dataPlaneId: context.dataPlaneId ?? null,
    runtimeScopeId: context.runtimeScopeId ?? null,
    releaseId: context.releaseId,
  };
}
