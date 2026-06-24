import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  AcceleratorPrimitiveActor,
  AcceleratorPrimitivePolicyDecision,
  AcceleratorPrimitiveScope,
} from "./policy";
import {
  normalizePrimitiveTenantHost,
  type AcceleratorPrimitiveRouteFamily,
} from "./tenant-boundaries";

export type PrimitiveRlsPosture = "user_rls" | "service_role" | "mixed";
export type PrimitiveRouteFamily = AcceleratorPrimitiveRouteFamily;

export type PrimitiveDbContext = {
  userClient: SupabaseClient | null;
  serviceRoleClient: SupabaseClient | null;
  tenantId: string;
  portalId: string | null;
  actor: AcceleratorPrimitiveActor;
  scope: AcceleratorPrimitiveScope;
  host: string | null;
  routeFamily: PrimitiveRouteFamily;
  rlsPosture: PrimitiveRlsPosture;
  policyDecisionId: string | null;
};

export function createPrimitiveDbContext(args: {
  userClient?: SupabaseClient | null;
  serviceRoleClient?: SupabaseClient | null;
  actor: AcceleratorPrimitiveActor;
  scope: AcceleratorPrimitiveScope;
  host?: string | null;
  routeFamily: PrimitiveRouteFamily;
  policy?: Pick<AcceleratorPrimitivePolicyDecision, "decisionId" | "allowed"> | null;
}): PrimitiveDbContext {
  const hasUser = Boolean(args.userClient);
  const hasService = Boolean(args.serviceRoleClient);
  return {
    userClient: args.userClient ?? null,
    serviceRoleClient: args.serviceRoleClient ?? null,
    tenantId: args.scope.tenantId,
    portalId: args.scope.portalId ?? null,
    actor: args.actor,
    scope: args.scope,
    host: normalizePrimitiveTenantHost(args.host ?? null),
    routeFamily: args.routeFamily,
    rlsPosture: hasUser && hasService
      ? "mixed"
      : hasService
        ? "service_role"
        : "user_rls",
    policyDecisionId: args.policy?.allowed ? args.policy.decisionId : null,
  };
}

export function requirePrimitiveServiceRoleContext(
  context: PrimitiveDbContext,
  operation: string,
): SupabaseClient {
  if (!context.serviceRoleClient) {
    throw new Error(`Primitive service-role operation ${operation} requires a service-role client.`);
  }

  if (!context.policyDecisionId) {
    throw new Error(`Primitive service-role operation ${operation} requires a policy decision id.`);
  }

  if ((context.actor.actorClass === "mcp" || context.actor.actorClass === "worker")
    && context.rlsPosture !== "service_role" && context.rlsPosture !== "mixed") {
    throw new Error(`Primitive ${context.actor.actorClass} operation ${operation} cannot use service-role resources without primitive policy context.`);
  }

  return context.serviceRoleClient;
}

export function buildPrimitiveDbContextAuditRecord(context: PrimitiveDbContext) {
  return {
    tenantId: context.tenantId,
    portalId: context.portalId,
    actorId: context.actor.actorId,
    actorClass: context.actor.actorClass,
    host: context.host,
    routeFamily: context.routeFamily,
    portalSlug: context.scope.portalSlug ?? null,
    inviteTokenHash: context.scope.inviteTokenHash ?? null,
    requestedSurface: context.scope.requestedSurface,
    rlsPosture: context.rlsPosture,
    policyDecisionId: context.policyDecisionId,
  };
}
