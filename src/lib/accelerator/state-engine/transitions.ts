import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives";
import type {
  AcceleratorRuntimeStateTransition,
  AcceleratorStateEngineContext,
  PortalRuntimeTransitionType,
} from "./contracts";
import { resolveStateEngineRuntimeScope } from "./runtime-scope";

export function buildRuntimeStateTransition(args: {
  context: AcceleratorStateEngineContext;
  transitionType: PortalRuntimeTransitionType;
  portalId?: string | null;
  sourceEventId?: string | null;
  objectId?: string | null;
  primitiveRunId?: string | null;
  occurredAt?: string | null;
  metadata?: Record<string, unknown>;
}): AcceleratorRuntimeStateTransition {
  const scope = resolveStateEngineRuntimeScope({
    ...args.context,
    portalId: args.portalId ?? args.context.portalId,
  });
  const occurredAt = args.occurredAt ?? new Date().toISOString();
  const metadata = args.metadata ?? {};
  return {
    schema: "accelerator.runtime_state_transition",
    version: 1,
    transitionId: `runtime_transition_${hashAcceleratorPrimitiveValue({
      transitionType: args.transitionType,
      tenantId: args.context.tenantId,
      portalId: scope.portalId,
      dataPlaneId: scope.dataPlaneId,
      runtimeScopeId: scope.runtimeScopeId,
      releaseId: args.context.releaseId,
      sourceEventId: args.sourceEventId ?? null,
      objectId: args.objectId ?? null,
      primitiveRunId: args.primitiveRunId ?? null,
      occurredAt,
      metadata,
    }).slice(0, 32)}`,
    transitionType: args.transitionType,
    tenantId: args.context.tenantId,
    portalId: scope.portalId,
    dataPlaneId: scope.dataPlaneId,
    runtimeScopeId: scope.runtimeScopeId,
    releaseId: args.context.releaseId,
    sourceEventId: args.sourceEventId ?? null,
    objectId: args.objectId ?? null,
    primitiveRunId: args.primitiveRunId ?? null,
    occurredAt,
    metadata,
  };
}
