import type { AcceleratorPrimitiveContract, AcceleratorPrimitiveSurface } from "@/lib/accelerator/packet/primitive-contracts";
import { ACCELERATOR_OPENFGA_AUTHORIZATION_MODEL_VERSION } from "@/lib/accelerator/authorization/constants";
import type { TenantSecurityContext } from "@/lib/accelerator/authorization/tenant-security-types";
import { resolveAcceleratorPrimitiveCacheTags } from "./cache";
import {
  assertAcceleratorRuntimeFamilyRawAccess,
  normalizeAcceleratorRuntimeFamily,
  type AcceleratorRuntimeFamily,
} from "./runtime-family";
import { hashAcceleratorPrimitiveValue } from "./stable-hash";
import { normalizePrimitiveTenantHost, type AcceleratorPrimitiveRouteFamily } from "./tenant-boundaries";

export type AcceleratorPrimitiveActorClass =
  | "founder"
  | "member"
  | "operator"
  | "admin"
  | "system"
  | "worker"
  | "mcp"
  | "ai";

export type AcceleratorPrimitiveActor = {
  actorId: string | null;
  actorClass: AcceleratorPrimitiveActorClass;
  tenantId?: string | null;
  portalId?: string | null;
  runtimeFamily?: AcceleratorRuntimeFamily | null;
  permissionClasses?: readonly string[] | null;
  membershipId?: string | null;
  accessPolicyVersion?: number | null;
  relationshipModelVersion?: string | null;
  mfaSatisfied?: boolean | null;
  riskLevel?: string | null;
  admissionDecisionId?: string | null;
  securityEventId?: string | null;
  tenantSecurityContext?: TenantSecurityContext | null;
};

export type AcceleratorPrimitiveScope = {
  tenantId: string;
  portalId?: string | null;
  dataPlaneId?: string | null;
  runtimeScopeId?: string | null;
  projectionTargetId?: string | null;
  projectionTargetKind?: string | null;
  founderId?: string | null;
  runtimeFamily?: AcceleratorRuntimeFamily | null;
  resourceRuntimeFamily?: AcceleratorRuntimeFamily | null;
  allowCrossRuntimeRaw?: boolean | null;
  host?: string | null;
  routeFamily?: AcceleratorPrimitiveRouteFamily | null;
  portalSlug?: string | null;
  inviteTokenHash?: string | null;
  requestedSurface: AcceleratorPrimitiveSurface;
  sourceEventId?: string | null;
  tenantSecurityContext?: TenantSecurityContext | null;
};

export type AcceleratorPrimitivePolicyDecision = {
  decisionId: string;
  allowed: boolean;
  reason: string | null;
  redactionMode: "none" | "redacted" | "raw";
  auditLabels: readonly string[];
  allowedCacheTags: readonly string[];
  policyVersion: string;
  authorizationModelVersion: string;
};

export const ACCELERATOR_PRIMITIVE_POLICY_VERSION = "2026-05-16.1";

export class AcceleratorPrimitivePolicyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AcceleratorPrimitivePolicyError";
  }
}

function hasPrivilegedRawAccess(actorClass: AcceleratorPrimitiveActorClass) {
  return actorClass === "admin" || actorClass === "operator" || actorClass === "system" || actorClass === "worker";
}

export function buildAcceleratorPrimitiveActorFromTenantSecurityContext(args: {
  context: TenantSecurityContext;
  actorClass?: AcceleratorPrimitiveActorClass | null;
  permissionClasses?: readonly string[] | null;
}): AcceleratorPrimitiveActor {
  const actorClass = args.actorClass ?? (
    args.context.tenantRole === "member" || args.context.tenantRole === "external"
      ? "member"
      : "operator"
  );
  return {
    actorId: args.context.userId,
    actorClass,
    tenantId: args.context.tenantId,
    portalId: null,
    permissionClasses: args.permissionClasses ?? null,
    membershipId: args.context.membershipId,
    accessPolicyVersion: args.context.accessPolicyVersion,
    relationshipModelVersion: args.context.relationshipModelVersion,
    mfaSatisfied: args.context.mfaSatisfied,
    riskLevel: args.context.riskLevel,
    admissionDecisionId: args.context.admissionDecisionId,
    securityEventId: args.context.securityEventId,
    tenantSecurityContext: args.context,
  };
}

export function evaluateAcceleratorPrimitivePolicy(args: {
  actor: AcceleratorPrimitiveActor;
  scope: AcceleratorPrimitiveScope;
  contract: AcceleratorPrimitiveContract;
}): AcceleratorPrimitivePolicyDecision {
  if (!args.contract.surfaces.includes(args.scope.requestedSurface)) {
    return deny(`Primitive ${args.contract.primitiveId} is not exposed to ${args.scope.requestedSurface}.`, args);
  }

  if (args.contract.security.tenantScoped && args.actor.tenantId && args.actor.tenantId !== args.scope.tenantId) {
    return deny("Actor tenant does not match primitive tenant scope.", args);
  }

  const tenantSecurityContext = args.scope.tenantSecurityContext ?? args.actor.tenantSecurityContext ?? null;
  if (tenantSecurityContext && tenantSecurityContext.tenantId !== args.scope.tenantId) {
    return deny("Tenant security context does not match primitive tenant scope.", args);
  }

  if (args.contract.security.founderScoped && args.actor.actorClass === "founder"
    && args.actor.portalId && args.scope.portalId && args.actor.portalId !== args.scope.portalId) {
    return deny("Founder actor cannot access another portal scope.", args);
  }

  if (args.actor.permissionClasses
    && !args.actor.permissionClasses.includes(args.contract.policyBinding.permissionClass)) {
    return deny(`Actor lacks ${args.contract.policyBinding.permissionClass}.`, args);
  }

  const runtimeFamily = normalizeAcceleratorRuntimeFamily(args.scope.runtimeFamily ?? args.actor.runtimeFamily);
  const rawAccess = assertAcceleratorRuntimeFamilyRawAccess({
    readerRuntimeFamily: runtimeFamily,
    resourceRuntimeFamily: args.scope.resourceRuntimeFamily ?? runtimeFamily,
    exposesRawContent: args.contract.security.exposesRawContent,
    allowCrossRuntimeRaw: args.scope.allowCrossRuntimeRaw,
  });
  if (!rawAccess.allowed) {
    return deny("Cross-runtime raw document context access requires explicit policy permission.", args);
  }

  if (tenantSecurityContext && args.contract.security.exposesRawContent && !tenantSecurityContext.mfaSatisfied
    && hasPrivilegedRawAccess(args.actor.actorClass)) {
    return deny("Raw document context access requires MFA in tenant security context.", args);
  }

  return allow(args, runtimeFamily, tenantSecurityContext);
}

function allow(
  args: {
    actor: AcceleratorPrimitiveActor;
    scope: AcceleratorPrimitiveScope;
    contract: AcceleratorPrimitiveContract;
  },
  runtimeFamily: AcceleratorRuntimeFamily,
  tenantSecurityContext: TenantSecurityContext | null,
): AcceleratorPrimitivePolicyDecision {
  const redactionMode = args.contract.security.exposesRawContent && !hasPrivilegedRawAccess(args.actor.actorClass)
    ? "redacted"
    : args.contract.security.exposesRawContent
      ? "raw"
      : "none";
  const host = normalizePrimitiveTenantHost(args.scope.host ?? null);
  const auditLabels = buildAllowAuditLabels(args, runtimeFamily, tenantSecurityContext, redactionMode, host);
  const policyVersion = buildPrimitivePolicyVersion(tenantSecurityContext);
  return {
    decisionId: buildAcceleratorPrimitivePolicyDecisionId({
      primitiveId: args.contract.primitiveId,
      tenantId: args.scope.tenantId,
      portalId: args.scope.portalId ?? null,
      actorId: args.actor.actorId,
      actorClass: args.actor.actorClass,
      runtimeFamily,
      host,
      routeFamily: args.scope.routeFamily ?? null,
      portalSlug: args.scope.portalSlug ?? null,
      inviteTokenHash: args.scope.inviteTokenHash ?? null,
      requestedSurface: args.scope.requestedSurface,
      auditLabels,
      allowed: true,
      reason: null,
    }),
    allowed: true,
    reason: null,
    redactionMode,
    auditLabels,
    allowedCacheTags: resolveAcceleratorPrimitiveCacheTags(args.contract, {
      tenantId: args.scope.tenantId,
      portalId: args.scope.portalId,
      founderId: args.scope.founderId,
      runtimeFamily,
      actorClass: args.actor.actorClass,
      policyVersion,
      relationshipModelVersion: tenantSecurityContext?.relationshipModelVersion,
    }),
    policyVersion,
    authorizationModelVersion: ACCELERATOR_OPENFGA_AUTHORIZATION_MODEL_VERSION,
  };
}

function deny(
  reason: string,
  args: {
    actor: AcceleratorPrimitiveActor;
    scope: AcceleratorPrimitiveScope;
    contract: AcceleratorPrimitiveContract;
  },
): AcceleratorPrimitivePolicyDecision {
  const auditLabels = [
    args.contract.policyBinding.permissionClass,
    `surface:${args.scope.requestedSurface}`,
    `actor:${args.actor.actorClass}`,
    `runtime:${normalizeAcceleratorRuntimeFamily(args.scope.runtimeFamily ?? args.actor.runtimeFamily)}`,
    args.scope.routeFamily ? `route:${args.scope.routeFamily}` : null,
    normalizePrimitiveTenantHost(args.scope.host ?? null)
      ? `host:${normalizePrimitiveTenantHost(args.scope.host ?? null)}`
      : null,
    args.scope.portalSlug ? `portal_slug:${args.scope.portalSlug}` : null,
    (args.scope.tenantSecurityContext ?? args.actor.tenantSecurityContext)
      ? `tenant_policy:${(args.scope.tenantSecurityContext ?? args.actor.tenantSecurityContext)?.accessPolicyVersion}`
      : null,
    "decision:deny",
  ].filter((label): label is string => Boolean(label));
  return {
    decisionId: buildAcceleratorPrimitivePolicyDecisionId({
      primitiveId: args.contract.primitiveId,
      tenantId: args.scope.tenantId,
      portalId: args.scope.portalId ?? null,
      actorId: args.actor.actorId,
      actorClass: args.actor.actorClass,
      runtimeFamily: normalizeAcceleratorRuntimeFamily(args.scope.runtimeFamily ?? args.actor.runtimeFamily),
      host: normalizePrimitiveTenantHost(args.scope.host ?? null),
      routeFamily: args.scope.routeFamily ?? null,
      portalSlug: args.scope.portalSlug ?? null,
      inviteTokenHash: args.scope.inviteTokenHash ?? null,
      requestedSurface: args.scope.requestedSurface,
      auditLabels,
      allowed: false,
      reason,
    }),
    allowed: false,
    reason,
    redactionMode: "none",
    auditLabels,
    allowedCacheTags: [],
    policyVersion: buildPrimitivePolicyVersion(args.scope.tenantSecurityContext ?? args.actor.tenantSecurityContext ?? null),
    authorizationModelVersion: ACCELERATOR_OPENFGA_AUTHORIZATION_MODEL_VERSION,
  };
}

function buildAllowAuditLabels(
  args: {
    actor: AcceleratorPrimitiveActor;
    scope: AcceleratorPrimitiveScope;
    contract: AcceleratorPrimitiveContract;
  },
  runtimeFamily: AcceleratorRuntimeFamily,
  tenantSecurityContext: TenantSecurityContext | null,
  redactionMode: AcceleratorPrimitivePolicyDecision["redactionMode"],
  host: string | null,
) {
  return [
    args.contract.policyBinding.permissionClass,
    `surface:${args.scope.requestedSurface}`,
    `actor:${args.actor.actorClass}`,
    `runtime:${runtimeFamily}`,
    args.scope.routeFamily ? `route:${args.scope.routeFamily}` : null,
    host ? `host:${host}` : null,
    args.scope.portalSlug ? `portal_slug:${args.scope.portalSlug}` : null,
    tenantSecurityContext ? `tenant_policy:${tenantSecurityContext.accessPolicyVersion}` : null,
    tenantSecurityContext ? `relationship_model:${tenantSecurityContext.relationshipModelVersion}` : null,
    tenantSecurityContext ? `mfa:${tenantSecurityContext.mfaSatisfied ? "satisfied" : "required"}` : null,
    tenantSecurityContext ? `risk:${tenantSecurityContext.riskLevel}` : null,
    tenantSecurityContext ? `admission:${tenantSecurityContext.admissionDecisionId}` : null,
    `redaction:${redactionMode}`,
  ].filter((label): label is string => Boolean(label));
}

function buildPrimitivePolicyVersion(context: TenantSecurityContext | null) {
  if (!context) return ACCELERATOR_PRIMITIVE_POLICY_VERSION;
  return [
    ACCELERATOR_PRIMITIVE_POLICY_VERSION,
    `tenant-policy-${context.accessPolicyVersion}`,
    context.relationshipModelVersion,
  ].join(":");
}

function buildAcceleratorPrimitivePolicyDecisionId(args: {
  primitiveId: string;
  tenantId: string;
  portalId: string | null;
  actorId: string | null;
  actorClass: string;
  runtimeFamily: AcceleratorRuntimeFamily;
  host: string | null;
  routeFamily: AcceleratorPrimitiveRouteFamily | null;
  portalSlug: string | null;
  inviteTokenHash: string | null;
  requestedSurface: string;
  auditLabels: readonly string[];
  allowed: boolean;
  reason: string | null;
}) {
  return `primitive-policy:${hashAcceleratorPrimitiveValue({
    ...args,
    policyVersion: ACCELERATOR_PRIMITIVE_POLICY_VERSION,
  }).slice(0, 24)}`;
}
