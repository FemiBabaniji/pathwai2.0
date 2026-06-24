import type { AcceleratorPrimitiveSurface } from "@/lib/accelerator/packet/primitive-contracts";
import {
  buildAcceleratorPrimitiveActorFromTenantSecurityContext,
  type AcceleratorPrimitiveActor,
  type AcceleratorPrimitiveScope,
} from "@/lib/accelerator/primitives";
import type { AcceleratorStateEngineContext, AcceleratorStateEngineSurface } from "./contracts";
import { resolveStateEngineRuntimeScope } from "./runtime-scope";

export function assertStateEngineContext(
  context: AcceleratorStateEngineContext | null | undefined,
): AcceleratorStateEngineContext {
  if (!context?.tenantContext) {
    throw new Error("TenantSecurityContext is required for Accelerator state-engine access.");
  }
  if (context.tenantContext.tenantId !== context.tenantId) {
    throw new Error("TenantSecurityContext tenant does not match state-engine tenant.");
  }
  return context;
}

export function buildStateEnginePrimitiveActor(args: {
  context: AcceleratorStateEngineContext;
  permissionClasses?: readonly string[] | null;
}): AcceleratorPrimitiveActor {
  return buildAcceleratorPrimitiveActorFromTenantSecurityContext({
    context: args.context.tenantContext,
    actorClass: actorClassForSurface(args.context.surface),
    permissionClasses: args.permissionClasses ?? null,
  });
}

export function buildStateEnginePrimitiveScope(args: {
  context: AcceleratorStateEngineContext;
  portalId?: string | null;
  sourceEventId?: string | null;
}): AcceleratorPrimitiveScope {
  const scope = resolveStateEngineRuntimeScope({
    ...args.context,
    portalId: args.portalId ?? args.context.portalId,
  });
  return {
    tenantId: args.context.tenantId,
    portalId: scope.portalId,
    dataPlaneId: scope.dataPlaneId,
    runtimeScopeId: scope.runtimeScopeId,
    projectionTargetId: scope.projectionTargetId,
    projectionTargetKind: scope.projectionTargetKind,
    requestedSurface: primitiveSurfaceForStateEngine(args.context.surface),
    routeFamily: routeFamilyForSurface(args.context.surface),
    sourceEventId: args.sourceEventId ?? null,
    tenantSecurityContext: args.context.tenantContext,
  };
}

export function primitiveSurfaceForStateEngine(surface: AcceleratorStateEngineSurface): AcceleratorPrimitiveSurface {
  if (surface === "operator_workspace" || surface === "api") return "operator";
  if (surface === "member_portal") return "portal";
  return surface;
}

function actorClassForSurface(surface: AcceleratorStateEngineSurface): AcceleratorPrimitiveActor["actorClass"] {
  if (surface === "worker") return "worker";
  if (surface === "mcp") return "mcp";
  if (surface === "member_portal") return "member";
  return "operator";
}

function routeFamilyForSurface(surface: AcceleratorStateEngineSurface): AcceleratorPrimitiveScope["routeFamily"] {
  if (surface === "operator_workspace") return "operator";
  if (surface === "member_portal") return "portal";
  if (surface === "api") return "api";
  return surface;
}
