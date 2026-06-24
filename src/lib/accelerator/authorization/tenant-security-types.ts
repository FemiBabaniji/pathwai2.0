export const ACCELERATOR_TENANT_SECURITY_CONTEXT_SCHEMA = "accelerator.tenant_security_context";
export const ACCELERATOR_TENANT_SECURITY_CONTEXT_VERSION = 1;
export const ACCELERATOR_TENANT_RELATIONSHIP_MODEL_VERSION = "accelerator-tenant-relationships@2026-05-16.1";

export type AcceleratorTenantAccessMode =
  | "invite_only"
  | "domain_allowlist"
  | "domain_plus_invite"
  | "sso_required"
  | "approval_required"
  | "public_application";

export type AcceleratorTenantSecurityRole =
  | "owner"
  | "admin"
  | "editor"
  | "viewer"
  | "member"
  | "external";

export type AcceleratorTenantAuthProvider =
  | "supabase"
  | "sso"
  | "oidc"
  | "saml"
  | "developer_bypass"
  | "unknown";

export type AcceleratorTenantRiskLevel = "low" | "medium" | "high";
export type AcceleratorTenantRouteFamily = "workspace" | "portal" | "mcp" | "api" | "worker";

export type TenantAccessPolicy = {
  id: string;
  tenantId: string;
  version: number;
  mode: AcceleratorTenantAccessMode;
  allowedEmailDomains: readonly string[];
  blockedEmailDomains: readonly string[];
  defaultRole: AcceleratorTenantSecurityRole;
  requiresMfa: boolean;
  requiresSso: boolean;
  ssoProviderIds: readonly string[];
  inviteExpiryHours: number;
  approvalRequired: boolean;
  portalAccessRules: readonly TenantPortalAccessRule[];
  createdBy: string | null;
  createdAt: string;
  publishedAt: string | null;
};

export type TenantPortalAccessRule = {
  objectClass: string;
  relationship: "owner" | "member" | "viewer" | "sponsor" | "reviewer";
  role: AcceleratorTenantSecurityRole;
  canRead: boolean;
  canWrite: boolean;
  mfaRequiredForRawDocuments: boolean;
};

export type TenantInvitationGrant = {
  invitationId: string;
  tenantId: string;
  email: string;
  role: AcceleratorTenantSecurityRole;
  status: "pending" | "accepted" | "revoked" | "expired";
  acceptedAt?: string | null;
  expiresAt?: string | null;
};

export type TenantMembershipGrant = {
  membershipId: string;
  tenantId: string;
  userId: string;
  role: AcceleratorTenantSecurityRole;
};

export type TenantAccessRequestGrant = {
  requestId: string;
  tenantId: string;
  email: string;
  status: "pending" | "approved" | "denied";
  approvedRole?: AcceleratorTenantSecurityRole | null;
};

export type TenantRelationshipTuple = {
  tenantId: string;
  userId: string;
  relation: "owner" | "operator" | "viewer" | "member" | "can_read" | "can_write";
  objectType: "tenant" | "portal" | "portal_object" | "mcp_resource" | "document";
  objectId: string;
  portalId?: string | null;
};

export type TenantAdmissionIdentity = {
  userId: string | null;
  email: string | null;
  authProvider: AcceleratorTenantAuthProvider;
  ssoProviderId?: string | null;
  mfaSatisfied: boolean;
  requestedSurface: AcceleratorTenantRouteFamily;
  host?: string | null;
  developerBypass?: TenantDeveloperBypassRequest | null;
};

export type TenantDeveloperBypassRequest = {
  enabled: boolean;
  environmentName: string;
  developerUserId: string;
  developerEmail: string;
  reason: string;
  host?: string | null;
};

export type TenantAdmissionDecision = {
  decisionId: string;
  allowed: boolean;
  reason: string;
  tenantId: string;
  userId: string | null;
  email: string | null;
  role: AcceleratorTenantSecurityRole | null;
  source: "membership" | "invitation" | "domain" | "sso" | "approval" | "public_intake" | "developer_bypass" | "none";
  requiresMfa: boolean;
  requiresApproval: boolean;
  requiresReauth: boolean;
  bypassedByDeveloper: boolean;
  auditLabels: readonly string[];
};

export type TenantSecurityContext = {
  schema: typeof ACCELERATOR_TENANT_SECURITY_CONTEXT_SCHEMA;
  version: typeof ACCELERATOR_TENANT_SECURITY_CONTEXT_VERSION;
  tenantId: string;
  tenantSlug: string;
  host: string | null;
  routeFamily: AcceleratorTenantRouteFamily;
  userId: string | null;
  email: string | null;
  authProvider: AcceleratorTenantAuthProvider;
  sessionId: string | null;
  tenantRole: AcceleratorTenantSecurityRole;
  membershipId: string | null;
  accessPolicyId: string;
  accessPolicyVersion: number;
  relationshipModelVersion: typeof ACCELERATOR_TENANT_RELATIONSHIP_MODEL_VERSION;
  authTime: string | null;
  sessionIssuedAt: string | null;
  sessionExpiresAt: string | null;
  riskLevel: AcceleratorTenantRiskLevel;
  mfaSatisfied: boolean;
  admissionDecisionId: string;
  securityEventId: string | null;
  relationshipTuples: readonly TenantRelationshipTuple[];
  developerBypass: {
    active: boolean;
    reason: string | null;
  };
};
