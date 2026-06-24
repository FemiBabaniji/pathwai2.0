import { buildTenantSecurityContext, evaluateTenantAdmission, type TenantAccessPolicy } from "@/lib/accelerator/authorization";
import type { AcceleratorStateEngineContext } from "@/lib/accelerator/state-engine";
import type { TenantMembershipContext } from "@/lib/tenant/auth";

export function buildOperatorSolutionStateEngineContext(args: {
  authContext: TenantMembershipContext;
  releaseId?: string | null;
  portalId?: string | null;
  host?: string | null;
  now?: string | null;
}): AcceleratorStateEngineContext {
  const now = args.now ?? new Date().toISOString();
  const policy = buildOperatorWorkspaceAccessPolicy({
    tenantId: args.authContext.tenant.id,
    createdBy: args.authContext.tenant.ownerUserId,
    createdAt: now,
  });
  const identity = {
    userId: args.authContext.user.id,
    email: args.authContext.user.email ?? null,
    authProvider: "supabase" as const,
    mfaSatisfied: true,
    requestedSurface: "workspace" as const,
    host: args.host ?? args.authContext.tenant.hostname ?? null,
  };
  const membershipId = `tenant-member:${args.authContext.tenant.id}:${args.authContext.user.id}`;
  const decision = evaluateTenantAdmission({
    policy,
    identity,
    membership: {
      membershipId,
      tenantId: args.authContext.tenant.id,
      userId: args.authContext.user.id,
      role: args.authContext.tenantRole,
    },
  });

  return {
    tenantContext: buildTenantSecurityContext({
      tenantSlug: args.authContext.tenant.slug,
      policy,
      decision,
      identity,
      membershipId,
    }),
    tenantId: args.authContext.tenant.id,
    portalId: args.portalId ?? null,
    releaseId: args.releaseId ?? "draft_preview",
    surface: "operator_workspace",
  };
}

function buildOperatorWorkspaceAccessPolicy(args: {
  tenantId: string;
  createdBy: string | null;
  createdAt: string;
}): TenantAccessPolicy {
  return {
    id: `tenant-policy:${args.tenantId}:operator-workspace:v1`,
    tenantId: args.tenantId,
    version: 1,
    mode: "invite_only",
    allowedEmailDomains: [],
    blockedEmailDomains: [],
    defaultRole: "viewer",
    requiresMfa: false,
    requiresSso: false,
    ssoProviderIds: [],
    inviteExpiryHours: 168,
    approvalRequired: false,
    portalAccessRules: [],
    createdBy: args.createdBy,
    createdAt: args.createdAt,
    publishedAt: args.createdAt,
  };
}
