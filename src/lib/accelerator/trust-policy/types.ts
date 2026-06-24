export type TrustPolicyActorClass =
  | "founder"
  | "operator_owner"
  | "operator_admin"
  | "operator_editor"
  | "operator_viewer"
  | "portal_participant"
  | "portal_observer"
  | "tenant_member"
  | "automation_account"
  | "ai_system"
  | "platform_admin";

export type PortfolioVisibilityClass =
  | "founder_private"
  | "founder_visible"
  | "operator_only"
  | "tenant_discoverable"
  | "tenant_discoverable_masked"
  | "audit_only";

export type TenantDiscoverySafety =
  | "never_discoverable"
  | "operator_only_discoverable"
  | "discoverable_after_founder_confirmation"
  | "discoverable_after_operator_approval"
  | "always_discoverable_if_present";

export type TrustPolicyAiActionClass =
  | "summarize"
  | "extract"
  | "propose_widget_update"
  | "propose_match"
  | "propose_campaign_segment"
  | "propose_operator_insight"
  | "publish_founder_visible_copy"
  | "change_discoverability"
  | "send_founder_notification";

export type TrustPolicyApprovalRequirement =
  | "no_human_review"
  | "founder_review_required"
  | "operator_review_required"
  | "founder_or_operator_review_required"
  | "dual_review_required"
  | "forbidden";

export type TrustPolicyRevertClass =
  | "replayable"
  | "approval_required"
  | "non_revertable";

export type TrustPolicyFieldRule = {
  fieldKey: string;
  visibility: PortfolioVisibilityClass;
  tenantDiscoverySafety: TenantDiscoverySafety;
  aiApprovalRequirement: TrustPolicyApprovalRequirement;
  containsSensitiveData: boolean;
  revertClass: TrustPolicyRevertClass;
};

export type TrustPolicyActorPermission = {
  actorClass: TrustPolicyActorClass;
  canViewVisibility: readonly PortfolioVisibilityClass[];
  canApproveAiActions: readonly TrustPolicyAiActionClass[];
  canSendCampaigns: boolean;
  canChangeDiscoverability: boolean;
  canRevertFounderTruth: boolean;
  canViewAuditTrail: boolean;
};

export type TrustPolicyAuditContext = {
  policyVersion: number;
  actorClass?: TrustPolicyActorClass | null;
  actionClass: TrustPolicyAiActionClass;
  approvalRequirement: TrustPolicyApprovalRequirement;
  fieldKeys: readonly string[];
  visibilities: readonly PortfolioVisibilityClass[];
  tenantDiscoverySafety: readonly TenantDiscoverySafety[];
  revertClasses: readonly TrustPolicyRevertClass[];
};

export const TRUST_POLICY_VERSION = 1;
