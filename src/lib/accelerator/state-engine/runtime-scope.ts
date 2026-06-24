import type {
  AcceleratorProjectionTargetKind,
  AcceleratorStateEngineContext,
} from "./contracts";

export type ResolvedAcceleratorRuntimeScope = {
  tenantId: string;
  portalId: string | null;
  dataPlaneId: string;
  runtimeScopeId: string;
  projectionTargetId: string | null;
  projectionTargetKind: AcceleratorProjectionTargetKind | null;
};

export function resolveStateEngineRuntimeScope(
  context: AcceleratorStateEngineContext,
): ResolvedAcceleratorRuntimeScope {
  const portalId = context.portalId ?? null;
  const dataPlaneId = context.dataPlaneId ?? buildDefaultDataPlaneId(context.tenantId);
  const runtimeScopeId = context.runtimeScopeId ?? (
    portalId ? buildPortalRuntimeScopeId(context.tenantId, portalId) : null
  );

  if (!runtimeScopeId) {
    throw new Error("State-engine runtime access requires a runtime scope id when no portal id is present.");
  }

  return {
    tenantId: context.tenantId,
    portalId,
    dataPlaneId,
    runtimeScopeId,
    projectionTargetId: context.projectionTargetId ?? portalId,
    projectionTargetKind: context.projectionTargetKind ?? (portalId ? "portal_projection" : null),
  };
}

function buildDefaultDataPlaneId(tenantId: string) {
  return `data_plane.coarray.${tenantId}`;
}

function buildPortalRuntimeScopeId(tenantId: string, portalId: string) {
  return `runtime_scope.portal.${tenantId}.${portalId}`;
}
