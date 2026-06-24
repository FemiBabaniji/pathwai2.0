import type { TenantRole } from "@/lib/tenant/auth";
import type {
  TrustPolicyActorClass,
  TrustPolicyActorPermission,
  TrustPolicyAiActionClass,
  TrustPolicyApprovalRequirement,
} from "./types";

const VIEW_FOUNDER = [
  "founder_private",
  "founder_visible",
  "tenant_discoverable",
  "tenant_discoverable_masked",
] as const;

const VIEW_OPERATOR_STANDARD = [
  "founder_visible",
  "operator_only",
  "tenant_discoverable",
  "tenant_discoverable_masked",
] as const;

const VIEW_OPERATOR_PRIVILEGED = [
  "founder_private",
  "founder_visible",
  "operator_only",
  "tenant_discoverable",
  "tenant_discoverable_masked",
  "audit_only",
] as const;

const APPROVE_NONE: readonly TrustPolicyAiActionClass[] = [];
const APPROVE_EDITOR: readonly TrustPolicyAiActionClass[] = [
  "summarize",
  "extract",
  "propose_widget_update",
  "propose_match",
  "propose_campaign_segment",
  "propose_operator_insight",
];

const APPROVE_OPERATOR: readonly TrustPolicyAiActionClass[] = [
  ...APPROVE_EDITOR,
  "publish_founder_visible_copy",
  "change_discoverability",
  "send_founder_notification",
];

export const TRUST_POLICY_ACTOR_PERMISSIONS: Record<TrustPolicyActorClass, TrustPolicyActorPermission> = {
  founder: {
    actorClass: "founder",
    canViewVisibility: VIEW_FOUNDER,
    canApproveAiActions: ["propose_widget_update", "publish_founder_visible_copy", "change_discoverability"],
    canSendCampaigns: false,
    canChangeDiscoverability: true,
    canRevertFounderTruth: true,
    canViewAuditTrail: false,
  },
  operator_owner: {
    actorClass: "operator_owner",
    canViewVisibility: VIEW_OPERATOR_PRIVILEGED,
    canApproveAiActions: APPROVE_OPERATOR,
    canSendCampaigns: true,
    canChangeDiscoverability: true,
    canRevertFounderTruth: true,
    canViewAuditTrail: true,
  },
  operator_admin: {
    actorClass: "operator_admin",
    canViewVisibility: VIEW_OPERATOR_PRIVILEGED,
    canApproveAiActions: APPROVE_OPERATOR,
    canSendCampaigns: true,
    canChangeDiscoverability: true,
    canRevertFounderTruth: true,
    canViewAuditTrail: true,
  },
  operator_editor: {
    actorClass: "operator_editor",
    canViewVisibility: VIEW_OPERATOR_STANDARD,
    canApproveAiActions: APPROVE_EDITOR,
    canSendCampaigns: false,
    canChangeDiscoverability: false,
    canRevertFounderTruth: false,
    canViewAuditTrail: false,
  },
  operator_viewer: {
    actorClass: "operator_viewer",
    canViewVisibility: VIEW_OPERATOR_STANDARD,
    canApproveAiActions: APPROVE_NONE,
    canSendCampaigns: false,
    canChangeDiscoverability: false,
    canRevertFounderTruth: false,
    canViewAuditTrail: false,
  },
  portal_participant: {
    actorClass: "portal_participant",
    canViewVisibility: ["tenant_discoverable", "tenant_discoverable_masked"],
    canApproveAiActions: APPROVE_NONE,
    canSendCampaigns: false,
    canChangeDiscoverability: false,
    canRevertFounderTruth: false,
    canViewAuditTrail: false,
  },
  portal_observer: {
    actorClass: "portal_observer",
    canViewVisibility: ["tenant_discoverable", "tenant_discoverable_masked"],
    canApproveAiActions: APPROVE_NONE,
    canSendCampaigns: false,
    canChangeDiscoverability: false,
    canRevertFounderTruth: false,
    canViewAuditTrail: false,
  },
  tenant_member: {
    actorClass: "tenant_member",
    canViewVisibility: ["tenant_discoverable", "tenant_discoverable_masked"],
    canApproveAiActions: APPROVE_NONE,
    canSendCampaigns: false,
    canChangeDiscoverability: false,
    canRevertFounderTruth: false,
    canViewAuditTrail: false,
  },
  automation_account: {
    actorClass: "automation_account",
    canViewVisibility: ["operator_only", "tenant_discoverable", "tenant_discoverable_masked", "audit_only"],
    canApproveAiActions: APPROVE_NONE,
    canSendCampaigns: false,
    canChangeDiscoverability: false,
    canRevertFounderTruth: false,
    canViewAuditTrail: true,
  },
  ai_system: {
    actorClass: "ai_system",
    canViewVisibility: ["operator_only", "tenant_discoverable", "tenant_discoverable_masked"],
    canApproveAiActions: APPROVE_NONE,
    canSendCampaigns: false,
    canChangeDiscoverability: false,
    canRevertFounderTruth: false,
    canViewAuditTrail: false,
  },
  platform_admin: {
    actorClass: "platform_admin",
    canViewVisibility: VIEW_OPERATOR_PRIVILEGED,
    canApproveAiActions: APPROVE_OPERATOR,
    canSendCampaigns: true,
    canChangeDiscoverability: true,
    canRevertFounderTruth: true,
    canViewAuditTrail: true,
  },
};

export function resolveTrustPolicyActorClassForTenantRole(
  role: TenantRole,
): TrustPolicyActorClass {
  switch (role) {
    case "owner":
      return "operator_owner";
    case "admin":
      return "operator_admin";
    case "editor":
      return "operator_editor";
    default:
      return "operator_viewer";
  }
}

export function getTrustPolicyActorPermissions(
  actorClass: TrustPolicyActorClass,
) {
  return TRUST_POLICY_ACTOR_PERMISSIONS[actorClass];
}

export function canActorSatisfyApprovalRequirement(args: {
  actorClass: TrustPolicyActorClass;
  requirement: TrustPolicyApprovalRequirement;
}) {
  switch (args.requirement) {
    case "no_human_review":
      return true;
    case "founder_review_required":
      return args.actorClass === "founder" || args.actorClass === "platform_admin";
    case "operator_review_required":
      return args.actorClass === "operator_owner"
        || args.actorClass === "operator_admin"
        || args.actorClass === "platform_admin";
    case "founder_or_operator_review_required":
      return args.actorClass === "founder"
        || args.actorClass === "operator_owner"
        || args.actorClass === "operator_admin"
        || args.actorClass === "platform_admin";
    case "dual_review_required":
    case "forbidden":
    default:
      return false;
  }
}
