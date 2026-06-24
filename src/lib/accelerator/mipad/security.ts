import {
  buildTenantSecurityContext,
  evaluateTenantAdmission,
  type TenantAccessPolicy,
  type TenantAdmissionIdentity,
  type TenantInvitationGrant,
  type TenantRelationshipTuple,
} from "@/lib/accelerator/authorization";
import { MIPAD_TENANT_ID, MIPAD_TENANT_SLUG } from "./contracts";

export const MIPAD_TENANT_ACCESS_POLICY = {
  id: "tenant-policy:mipad:invite-only:v1",
  tenantId: MIPAD_TENANT_ID,
  version: 1,
  mode: "invite_only",
  allowedEmailDomains: [],
  blockedEmailDomains: [],
  defaultRole: "member",
  requiresMfa: true,
  requiresSso: false,
  ssoProviderIds: [],
  inviteExpiryHours: 168,
  approvalRequired: false,
  portalAccessRules: [{
    objectClass: "honoree_member",
    relationship: "member",
    role: "member",
    canRead: true,
    canWrite: true,
    mfaRequiredForRawDocuments: false,
  }, {
    objectClass: "sponsor_client",
    relationship: "sponsor",
    role: "external",
    canRead: true,
    canWrite: false,
    mfaRequiredForRawDocuments: true,
  }],
  createdBy: null,
  createdAt: "2026-05-16T00:00:00.000Z",
  publishedAt: "2026-05-16T00:00:00.000Z",
} as const satisfies TenantAccessPolicy;

export function buildMipadHonoreeInvitation(args: {
  email: string;
  accepted?: boolean;
  invitationId?: string;
  tenantId?: string;
}): TenantInvitationGrant {
  return {
    invitationId: args.invitationId ?? `mipad-invite:${args.email.toLowerCase()}`,
    tenantId: args.tenantId ?? MIPAD_TENANT_ID,
    email: args.email,
    role: "member",
    status: args.accepted === false ? "pending" : "accepted",
    acceptedAt: args.accepted === false ? null : "2026-05-16T12:00:00.000Z",
    expiresAt: "2026-05-23T12:00:00.000Z",
  };
}

export function buildMipadMemberTenantSecurityContext(args: {
  userId: string;
  email: string;
  honoreeId: string;
  portalId: string;
  mfaSatisfied?: boolean;
  tenantId?: string;
}) {
  const policy = buildMipadTenantAccessPolicy(args.tenantId);
  const identity = buildIdentity({
    userId: args.userId,
    email: args.email,
    requestedSurface: "portal",
    mfaSatisfied: args.mfaSatisfied ?? false,
  });
  const decision = evaluateTenantAdmission({
    policy,
    identity,
    invitation: buildMipadHonoreeInvitation({ email: args.email, tenantId: policy.tenantId }),
  });
  return buildTenantSecurityContext({
    tenantSlug: MIPAD_TENANT_SLUG,
    policy,
    decision,
    identity,
    sessionId: `mipad-session:${args.userId}`,
    relationshipTuples: buildMipadHonoreeRelationshipTuples({
      userId: args.userId,
      honoreeId: args.honoreeId,
      portalId: args.portalId,
      tenantId: policy.tenantId,
    }),
  });
}

export function buildMipadOperatorTenantSecurityContext(args: {
  userId: string;
  email: string;
  role: "owner" | "admin" | "editor" | "viewer";
  mfaSatisfied: boolean;
  tenantId?: string;
}) {
  const policy = buildMipadTenantAccessPolicy(args.tenantId);
  const identity = buildIdentity({
    userId: args.userId,
    email: args.email,
    requestedSurface: "workspace",
    mfaSatisfied: args.mfaSatisfied,
  });
  const decision = evaluateTenantAdmission({
    policy,
    identity,
    membership: {
      membershipId: `mipad-member:${args.userId}`,
      tenantId: policy.tenantId,
      userId: args.userId,
      role: args.role,
    },
  });
  return buildTenantSecurityContext({
    tenantSlug: MIPAD_TENANT_SLUG,
    policy,
    decision,
    identity,
    membershipId: `mipad-member:${args.userId}`,
  });
}

export function buildMipadDeveloperBypassSecurityContext(args: {
  userId: string;
  email: string;
  environmentName: string;
  tenantId?: string;
}) {
  const policy = buildMipadTenantAccessPolicy(args.tenantId);
  const identity = buildIdentity({
    userId: args.userId,
    email: args.email,
    requestedSurface: "workspace",
    mfaSatisfied: false,
    developerBypass: {
      enabled: true,
      environmentName: args.environmentName,
      developerUserId: args.userId,
      developerEmail: args.email,
      reason: "local development full-feature bypass",
      host: "localhost",
    },
  });
  const decision = evaluateTenantAdmission({ policy, identity });
  return buildTenantSecurityContext({
    tenantSlug: MIPAD_TENANT_SLUG,
    policy,
    decision,
    identity,
  });
}

export function buildMipadHonoreeRelationshipTuples(args: {
  userId: string;
  honoreeId: string;
  portalId: string;
  tenantId?: string;
}): readonly TenantRelationshipTuple[] {
  return [{
    tenantId: args.tenantId ?? MIPAD_TENANT_ID,
    userId: args.userId,
    relation: "can_read",
    objectType: "portal_object",
    objectId: args.honoreeId,
    portalId: args.portalId,
  }, {
    tenantId: args.tenantId ?? MIPAD_TENANT_ID,
    userId: args.userId,
    relation: "can_write",
    objectType: "portal_object",
    objectId: args.honoreeId,
    portalId: args.portalId,
  }];
}

export function buildMipadTenantAccessPolicy(tenantId: string = MIPAD_TENANT_ID): TenantAccessPolicy {
  return tenantId === MIPAD_TENANT_ID
    ? MIPAD_TENANT_ACCESS_POLICY
    : { ...MIPAD_TENANT_ACCESS_POLICY, id: `tenant-policy:${tenantId}:invite-only:v1`, tenantId };
}

function buildIdentity(args: {
  userId: string;
  email: string;
  requestedSurface: TenantAdmissionIdentity["requestedSurface"];
  mfaSatisfied: boolean;
  developerBypass?: TenantAdmissionIdentity["developerBypass"];
}): TenantAdmissionIdentity {
  return {
    userId: args.userId,
    email: args.email,
    authProvider: args.developerBypass ? "developer_bypass" : "supabase",
    requestedSurface: args.requestedSurface,
    mfaSatisfied: args.mfaSatisfied,
    host: "mipad.coarray.test",
    developerBypass: args.developerBypass ?? null,
  };
}
