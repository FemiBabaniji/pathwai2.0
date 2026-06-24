import type { AcceleratorTenantCapability } from "./tenant-capabilities";
import type { AcceleratorTenantSecurityRole } from "./tenant-security-types";

export type TenantSecuritySettingsTab =
  | "access_policy"
  | "members"
  | "invitations"
  | "access_requests"
  | "identity_providers"
  | "sessions"
  | "audit_log";

export type TenantSecurityAction =
  | "choose_access_mode"
  | "manage_allowed_domains"
  | "require_invite"
  | "require_approval"
  | "require_mfa"
  | "require_sso"
  | "configure_identity_provider"
  | "set_default_roles"
  | "send_invitation"
  | "revoke_invitation"
  | "resend_invitation"
  | "expire_invitation"
  | "approve_access_request"
  | "change_member_role"
  | "remove_member"
  | "revoke_session"
  | "view_policy_audit_events";

export type TenantSecurityUiControl = {
  tab: TenantSecuritySettingsTab;
  action: TenantSecurityAction;
  requiredCapability: AcceleratorTenantCapability;
  allowedRoles: readonly AcceleratorTenantSecurityRole[];
  usesRawPolicyInternals: false;
};

export const TENANT_SECURITY_SETTINGS_TABS: readonly TenantSecuritySettingsTab[] = [
  "access_policy",
  "members",
  "invitations",
  "access_requests",
  "identity_providers",
  "sessions",
  "audit_log",
];

export const TENANT_SECURITY_UI_CONTROLS: readonly TenantSecurityUiControl[] = [
  control("access_policy", "choose_access_mode", "security.policy.manage", ["owner"]),
  control("access_policy", "manage_allowed_domains", "security.policy.manage", ["owner", "admin"]),
  control("access_policy", "require_invite", "security.policy.manage", ["owner"]),
  control("access_policy", "require_approval", "security.policy.manage", ["owner"]),
  control("access_policy", "require_mfa", "security.policy.manage", ["owner"]),
  control("access_policy", "require_sso", "security.policy.manage", ["owner"]),
  control("access_policy", "set_default_roles", "security.policy.manage", ["owner"]),
  control("identity_providers", "configure_identity_provider", "security.policy.manage", ["owner"]),
  control("invitations", "send_invitation", "security.members.manage", ["owner", "admin"]),
  control("invitations", "revoke_invitation", "security.members.manage", ["owner", "admin"]),
  control("invitations", "resend_invitation", "security.members.manage", ["owner", "admin"]),
  control("invitations", "expire_invitation", "security.members.manage", ["owner", "admin"]),
  control("access_requests", "approve_access_request", "security.members.manage", ["owner", "admin"]),
  control("members", "change_member_role", "security.members.manage", ["owner", "admin"]),
  control("members", "remove_member", "security.members.manage", ["owner", "admin"]),
  control("sessions", "revoke_session", "security.members.manage", ["owner", "admin"]),
  control("audit_log", "view_policy_audit_events", "workspace.read", ["owner", "admin", "viewer"]),
];

export function assertTenantSecurityUiComplete() {
  const tabs = new Set(TENANT_SECURITY_UI_CONTROLS.map((controlEntry) => controlEntry.tab));
  const missingTabs = TENANT_SECURITY_SETTINGS_TABS.filter((tab) => !tabs.has(tab));
  const unsafeControls = TENANT_SECURITY_UI_CONTROLS.filter((controlEntry) => controlEntry.usesRawPolicyInternals);
  if (missingTabs.length > 0 || unsafeControls.length > 0) {
    throw new Error(`Tenant security UI contract incomplete: missing=${missingTabs.join(",")}`);
  }
  return TENANT_SECURITY_UI_CONTROLS;
}

function control(
  tab: TenantSecuritySettingsTab,
  action: TenantSecurityAction,
  requiredCapability: AcceleratorTenantCapability,
  allowedRoles: readonly AcceleratorTenantSecurityRole[],
): TenantSecurityUiControl {
  return {
    tab,
    action,
    requiredCapability,
    allowedRoles,
    usesRawPolicyInternals: false,
  };
}
