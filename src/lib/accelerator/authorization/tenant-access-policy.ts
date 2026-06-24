import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import type {
  AcceleratorTenantSecurityRole,
  TenantAccessPolicy,
  TenantAccessRequestGrant,
  TenantAdmissionDecision,
  TenantAdmissionIdentity,
  TenantDeveloperBypassRequest,
  TenantInvitationGrant,
  TenantMembershipGrant,
  TenantSecurityContext,
} from "./tenant-security-types";
import {
  ACCELERATOR_TENANT_RELATIONSHIP_MODEL_VERSION,
  ACCELERATOR_TENANT_SECURITY_CONTEXT_SCHEMA,
  ACCELERATOR_TENANT_SECURITY_CONTEXT_VERSION,
} from "./tenant-security-types";

export const ACCELERATOR_TENANT_ACCESS_POLICY_EVALUATOR_VERSION = "2026-05-16.1";

export function evaluateTenantAdmission(args: {
  policy: TenantAccessPolicy;
  identity: TenantAdmissionIdentity;
  membership?: TenantMembershipGrant | null;
  invitation?: TenantInvitationGrant | null;
  accessRequest?: TenantAccessRequestGrant | null;
}): TenantAdmissionDecision {
  const developer = evaluateDeveloperBypass(args.identity.developerBypass ?? null, args.policy.tenantId);
  if (developer) return developer;
  const blockedReason = readBlockedEmailReason(args.identity.email, args.policy.blockedEmailDomains);
  if (blockedReason) return deny(args, blockedReason, "none");
  const membership = readMatchingMembership(args.policy.tenantId, args.identity.userId, args.membership);
  if (membership) return finalizeDecision(args, "membership", membership.role, membership.membershipId);

  switch (args.policy.mode) {
    case "invite_only":
      return fromInvitation(args, { requireDomain: false });
    case "domain_allowlist":
      return fromDomain(args);
    case "domain_plus_invite":
      return fromInvitation(args, { requireDomain: true });
    case "sso_required":
      return fromSso(args);
    case "approval_required":
      return fromApproval(args);
    case "public_application":
      return args.identity.requestedSurface === "portal"
        ? fromApproval(args)
        : finalizeDecision(args, "public_intake", "external", null);
    default:
      return deny(args, "unsupported_access_mode", "none");
  }
}

export function buildTenantSecurityContext(args: {
  tenantSlug: string;
  policy: TenantAccessPolicy;
  decision: TenantAdmissionDecision;
  identity: TenantAdmissionIdentity;
  sessionId?: string | null;
  membershipId?: string | null;
  authTime?: string | null;
  sessionIssuedAt?: string | null;
  sessionExpiresAt?: string | null;
  riskLevel?: TenantSecurityContext["riskLevel"];
  securityEventId?: string | null;
  relationshipTuples?: TenantSecurityContext["relationshipTuples"];
}): TenantSecurityContext {
  if (!args.decision.allowed || !args.decision.role) {
    throw new Error(`Cannot build TenantSecurityContext from denied decision ${args.decision.reason}.`);
  }

  return {
    schema: ACCELERATOR_TENANT_SECURITY_CONTEXT_SCHEMA,
    version: ACCELERATOR_TENANT_SECURITY_CONTEXT_VERSION,
    tenantId: args.policy.tenantId,
    tenantSlug: args.tenantSlug,
    host: normalizeHost(args.identity.host ?? null),
    routeFamily: args.identity.requestedSurface,
    userId: args.decision.userId,
    email: args.decision.email,
    authProvider: args.decision.source === "developer_bypass" ? "developer_bypass" : args.identity.authProvider,
    sessionId: args.sessionId ?? null,
    tenantRole: args.decision.role,
    membershipId: args.membershipId ?? null,
    accessPolicyId: args.policy.id,
    accessPolicyVersion: args.policy.version,
    relationshipModelVersion: ACCELERATOR_TENANT_RELATIONSHIP_MODEL_VERSION,
    authTime: args.authTime ?? null,
    sessionIssuedAt: args.sessionIssuedAt ?? null,
    sessionExpiresAt: args.sessionExpiresAt ?? null,
    riskLevel: args.riskLevel ?? "low",
    mfaSatisfied: args.identity.mfaSatisfied || args.decision.bypassedByDeveloper,
    admissionDecisionId: args.decision.decisionId,
    securityEventId: args.securityEventId ?? null,
    relationshipTuples: args.relationshipTuples ?? [],
    developerBypass: {
      active: args.decision.bypassedByDeveloper,
      reason: args.decision.bypassedByDeveloper ? args.decision.reason : null,
    },
  };
}

function fromInvitation(
  args: Parameters<typeof evaluateTenantAdmission>[0],
  options: { requireDomain: boolean },
): TenantAdmissionDecision {
  if (options.requireDomain && !emailMatchesDomains(args.identity.email, args.policy.allowedEmailDomains)) {
    return deny(args, "domain_not_allowed", "none");
  }
  const invite = args.invitation;
  if (!invite || invite.tenantId !== args.policy.tenantId || normalizeEmail(invite.email) !== normalizeEmail(args.identity.email)) {
    return deny(args, "invitation_required", "none");
  }
  if (invite.status !== "accepted") return deny(args, `invitation_${invite.status}`, "none");
  if (invite.expiresAt && Date.parse(invite.expiresAt) < Date.now()) return deny(args, "invitation_expired", "none");
  return finalizeDecision(args, "invitation", invite.role, invite.invitationId);
}

function fromDomain(args: Parameters<typeof evaluateTenantAdmission>[0]): TenantAdmissionDecision {
  if (!emailMatchesDomains(args.identity.email, args.policy.allowedEmailDomains)) {
    return deny(args, "domain_not_allowed", "none");
  }
  return finalizeDecision(args, "domain", args.policy.defaultRole, null);
}

function fromSso(args: Parameters<typeof evaluateTenantAdmission>[0]): TenantAdmissionDecision {
  if (args.identity.authProvider !== "sso" && args.identity.authProvider !== "oidc" && args.identity.authProvider !== "saml") {
    return deny(args, "sso_required", "sso");
  }
  if (args.policy.ssoProviderIds.length > 0 && !args.policy.ssoProviderIds.includes(args.identity.ssoProviderId ?? "")) {
    return deny(args, "sso_provider_not_allowed", "sso");
  }
  return finalizeDecision(args, "sso", args.policy.defaultRole, null);
}

function fromApproval(args: Parameters<typeof evaluateTenantAdmission>[0]): TenantAdmissionDecision {
  const request = args.accessRequest;
  if (!request || request.tenantId !== args.policy.tenantId || normalizeEmail(request.email) !== normalizeEmail(args.identity.email)) {
    return deny(args, "approval_required", "approval");
  }
  if (request.status !== "approved") return deny(args, `approval_${request.status}`, "approval");
  return finalizeDecision(args, "approval", request.approvedRole ?? args.policy.defaultRole, request.requestId);
}

function finalizeDecision(
  args: Parameters<typeof evaluateTenantAdmission>[0],
  source: TenantAdmissionDecision["source"],
  role: AcceleratorTenantSecurityRole,
  grantId: string | null,
): TenantAdmissionDecision {
  const mfaRequired = isMfaRequiredForRole(args.policy, role) && !args.identity.mfaSatisfied;
  const requiresReauth = args.policy.requiresSso && source !== "sso" && source !== "developer_bypass";
  const allowed = !mfaRequired && !requiresReauth;
  return buildDecision({
    policy: args.policy,
    identity: args.identity,
    allowed,
    reason: allowed ? "allowed" : mfaRequired ? "mfa_required" : "reauth_required",
    role,
    source,
    requiresMfa: mfaRequired,
    requiresApproval: false,
    requiresReauth,
    bypassedByDeveloper: false,
    grantId,
  });
}

function deny(
  args: Parameters<typeof evaluateTenantAdmission>[0],
  reason: string,
  source: TenantAdmissionDecision["source"],
): TenantAdmissionDecision {
  return buildDecision({
    policy: args.policy,
    identity: args.identity,
    allowed: false,
    reason,
    role: null,
    source,
    requiresMfa: false,
    requiresApproval: source === "approval",
    requiresReauth: source === "sso",
    bypassedByDeveloper: false,
    grantId: null,
  });
}

function evaluateDeveloperBypass(request: TenantDeveloperBypassRequest | null, tenantId: string) {
  if (!request?.enabled) return null;
  const host = normalizeHost(request.host ?? null);
  const localHost = !host || host === "localhost" || host === "127.0.0.1" || host === "::1";
  if (request.environmentName === "production") {
    return buildDeveloperDecision(request, tenantId, false, "developer_bypass_disabled_in_production");
  }
  if (!localHost && request.environmentName !== "development" && request.environmentName !== "test") {
    return buildDeveloperDecision(request, tenantId, false, "developer_bypass_requires_local_or_dev_environment");
  }
  return buildDeveloperDecision(request, tenantId, true, "developer_bypass_allowed");
}

function buildDeveloperDecision(request: TenantDeveloperBypassRequest, tenantId: string, allowed: boolean, reason: string) {
  const source = "developer_bypass" as const;
  return {
    decisionId: decisionId({ tenantId, userId: request.developerUserId, email: request.developerEmail, source, allowed, reason }),
    allowed,
    reason,
    tenantId,
    userId: request.developerUserId,
    email: request.developerEmail,
    role: allowed ? "owner" : null,
    source,
    requiresMfa: false,
    requiresApproval: false,
    requiresReauth: false,
    bypassedByDeveloper: allowed,
    auditLabels: [`tenant:${tenantId}`, `source:${source}`, `decision:${allowed ? "allow" : "deny"}`, `reason:${reason}`],
  } satisfies TenantAdmissionDecision;
}

function buildDecision(args: {
  policy: TenantAccessPolicy;
  identity: TenantAdmissionIdentity;
  allowed: boolean;
  reason: string;
  role: AcceleratorTenantSecurityRole | null;
  source: TenantAdmissionDecision["source"];
  requiresMfa: boolean;
  requiresApproval: boolean;
  requiresReauth: boolean;
  bypassedByDeveloper: boolean;
  grantId: string | null;
}): TenantAdmissionDecision {
  return {
    decisionId: decisionId({ tenantId: args.policy.tenantId, userId: args.identity.userId, email: args.identity.email, source: args.source, allowed: args.allowed, reason: args.reason }),
    allowed: args.allowed,
    reason: args.reason,
    tenantId: args.policy.tenantId,
    userId: args.identity.userId,
    email: normalizeEmail(args.identity.email),
    role: args.role,
    source: args.source,
    requiresMfa: args.requiresMfa,
    requiresApproval: args.requiresApproval,
    requiresReauth: args.requiresReauth,
    bypassedByDeveloper: args.bypassedByDeveloper,
    auditLabels: [
      `tenant:${args.policy.tenantId}`,
      `mode:${args.policy.mode}`,
      `source:${args.source}`,
      args.role ? `role:${args.role}` : null,
      args.grantId ? `grant:${args.grantId}` : null,
      `decision:${args.allowed ? "allow" : "deny"}`,
      `reason:${args.reason}`,
    ].filter((label): label is string => Boolean(label)),
  };
}

function decisionId(value: unknown) {
  return `tenant-admission:${hashAcceleratorPrimitiveValue({
    payload: value,
    evaluator: ACCELERATOR_TENANT_ACCESS_POLICY_EVALUATOR_VERSION,
  }).slice(0, 24)}`;
}

function readMatchingMembership(tenantId: string, userId: string | null, membership?: TenantMembershipGrant | null) {
  return membership?.tenantId === tenantId && membership.userId === userId ? membership : null;
}

function normalizeEmail(value: string | null | undefined) {
  return value?.trim().toLowerCase() || null;
}

function readEmailDomain(value: string | null | undefined) {
  return normalizeEmail(value)?.split("@").at(1) ?? null;
}

function emailMatchesDomains(email: string | null | undefined, domains: readonly string[]) {
  const domain = readEmailDomain(email);
  return Boolean(domain && domains.map((entry) => entry.toLowerCase()).includes(domain));
}

function readBlockedEmailReason(email: string | null | undefined, blockedDomains: readonly string[]) {
  return emailMatchesDomains(email, blockedDomains) ? "domain_blocked" : null;
}

function isMfaRequiredForRole(policy: TenantAccessPolicy, role: AcceleratorTenantSecurityRole) {
  return policy.requiresMfa && (role === "owner" || role === "admin");
}

function normalizeHost(value: string | null) {
  return value?.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/:\d+$/, "") || null;
}
