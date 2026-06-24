import type {
  FounderProposalReviewAction,
} from "@/lib/accelerator/portfolio/dispatch-founder-proposal-review";
import type { PortfolioEnrichmentProposal } from "@/lib/accelerator/portfolio/schema";
import type { OperatorProposalReviewAction } from "@/lib/accelerator/operator-workspace/dispatch-operator-proposal-review";
import type {
  FounderNotificationCampaignPurpose,
} from "@/lib/accelerator/notifications/founder-campaigns";
import type { TenantControllerEventRequest } from "@/lib/accelerator/tenant-controller/schema";
import type { TenantRole } from "@/lib/tenant/auth";
import {
  canActorSatisfyApprovalRequirement,
  getTrustPolicyActorPermissions,
  resolveTrustPolicyActorClassForTenantRole,
} from "./actors";
import { resolvePortfolioCanonicalFieldPolicyRule } from "./field-policy";
import type {
  TrustPolicyActorClass,
  TrustPolicyAiActionClass,
  TrustPolicyApprovalRequirement,
} from "./types";

const APPROVAL_ORDER: Record<TrustPolicyApprovalRequirement, number> = {
  no_human_review: 0,
  founder_review_required: 1,
  operator_review_required: 2,
  founder_or_operator_review_required: 3,
  dual_review_required: 4,
  forbidden: 5,
};

function maxApprovalRequirement(
  left: TrustPolicyApprovalRequirement,
  right: TrustPolicyApprovalRequirement,
) {
  return APPROVAL_ORDER[left] >= APPROVAL_ORDER[right] ? left : right;
}

export function resolvePortfolioProposalApprovalRequirement(
  proposal: PortfolioEnrichmentProposal,
) {
  return proposal.changes.reduce<TrustPolicyApprovalRequirement>((requirement, change) => (
    maxApprovalRequirement(
      requirement,
      resolvePortfolioCanonicalFieldPolicyRule(change.canonicalPath).aiApprovalRequirement,
    )
  ), proposal.changes.length > 0 ? "no_human_review" : "founder_review_required");
}

export function resolvePortfolioProposalActionClass(
  proposal: PortfolioEnrichmentProposal,
): TrustPolicyAiActionClass {
  const hasDiscoverabilitySensitiveChange = proposal.changes.some((change) => {
    const rule = resolvePortfolioCanonicalFieldPolicyRule(change.canonicalPath);
    return rule.tenantDiscoverySafety === "discoverable_after_founder_confirmation"
      || rule.tenantDiscoverySafety === "discoverable_after_operator_approval";
  });

  return hasDiscoverabilitySensitiveChange
    ? "change_discoverability"
    : "propose_widget_update";
}

function canActorApproveActionClass(args: {
  actorClass: TrustPolicyActorClass;
  actionClass: TrustPolicyAiActionClass;
}) {
  return getTrustPolicyActorPermissions(args.actorClass).canApproveAiActions.includes(args.actionClass);
}

function assertApprovalAllowed(args: {
  actorClass: TrustPolicyActorClass;
  requirement: TrustPolicyApprovalRequirement;
  actionClass: TrustPolicyAiActionClass;
  message: string;
}) {
  if (!canActorSatisfyApprovalRequirement({
    actorClass: args.actorClass,
    requirement: args.requirement,
  })) {
    throw new Error(args.message);
  }

  if (!canActorApproveActionClass({
    actorClass: args.actorClass,
    actionClass: args.actionClass,
  }) && args.requirement !== "no_human_review") {
    throw new Error(args.message);
  }
}

export function assertFounderProposalReviewAllowed(args: {
  proposal: PortfolioEnrichmentProposal;
  action: FounderProposalReviewAction;
}) {
  if (args.action !== "confirm" && args.action !== "revert") {
    return;
  }

  const requirement = resolvePortfolioProposalApprovalRequirement(args.proposal);
  const actionClass = resolvePortfolioProposalActionClass(args.proposal);

  assertApprovalAllowed({
    actorClass: "founder",
    requirement,
    actionClass,
    message: requirement === "forbidden"
      ? "This proposal cannot be published from the founder portal."
      : "This proposal requires operator review before it can be published.",
  });
}

export function assertOperatorProposalReviewAllowed(args: {
  proposal: PortfolioEnrichmentProposal;
  action: OperatorProposalReviewAction;
  tenantRole: TenantRole;
}) {
  if (args.action !== "approve" && args.action !== "save_edit" && args.action !== "reject" && args.action !== "defer") {
    return;
  }

  if (args.action !== "approve") {
    return;
  }

  const actorClass = resolveTrustPolicyActorClassForTenantRole(args.tenantRole);
  const requirement = resolvePortfolioProposalApprovalRequirement(args.proposal);
  const actionClass = resolvePortfolioProposalActionClass(args.proposal);

  assertApprovalAllowed({
    actorClass,
    requirement,
    actionClass,
    message: requirement === "forbidden"
      ? "This proposal cannot be approved by an operator."
      : requirement === "founder_review_required"
        ? "This proposal requires founder review before it can be published."
        : "You do not have permission to approve this proposal.",
  });
}

export function resolveFounderCampaignActionClass(args: {
  action: "create" | "schedule" | "send";
}) : TrustPolicyAiActionClass {
  return args.action === "create"
    ? "propose_campaign_segment"
    : "send_founder_notification";
}

export function resolveFounderCampaignApprovalRequirement(args: {
  action: "create" | "schedule" | "send";
  purpose: FounderNotificationCampaignPurpose;
}) : TrustPolicyApprovalRequirement {
  if (args.action === "create") {
    return "no_human_review";
  }

  if (args.purpose === "update_request" || args.purpose === "context_refresh" || args.purpose === "stale_profile_nudge" || args.purpose === "portal_ready") {
    return "operator_review_required";
  }

  return "operator_review_required";
}

export function assertFounderCampaignActionAllowed(args: {
  tenantRole: TenantRole;
  action: "create" | "schedule" | "send";
  purpose: FounderNotificationCampaignPurpose;
}) {
  const actorClass = resolveTrustPolicyActorClassForTenantRole(args.tenantRole);
  const requirement = resolveFounderCampaignApprovalRequirement(args);
  const actionClass = resolveFounderCampaignActionClass(args);

  if (args.action === "create") {
    if (!canActorApproveActionClass({ actorClass, actionClass })) {
      throw new Error("You do not have permission to create founder campaign drafts.");
    }
    return;
  }

  if (!getTrustPolicyActorPermissions(actorClass).canSendCampaigns) {
    throw new Error("Only owner or admin operators can schedule or send founder campaigns.");
  }

  assertApprovalAllowed({
    actorClass,
    requirement,
    actionClass,
    message: "This founder campaign requires operator approval from an owner or admin.",
  });
}

export function resolveTenantControllerEventPolicy(args: {
  event: TenantControllerEventRequest;
}) {
  switch (args.event.kind) {
    case "TENANT_PORTAL_ENRICHMENT_REQUESTED":
      return {
        actionClass: "change_discoverability" as const,
        approvalRequirement: "operator_review_required" as const,
      };
    case "TENANT_MATCHES_RECOMPUTED":
      return {
        actionClass: "propose_match" as const,
        approvalRequirement: "no_human_review" as const,
      };
    case "TENANT_INSIGHT_PROPOSED":
      return {
        actionClass: "propose_operator_insight" as const,
        approvalRequirement: args.event.writePolicy === "apply_via_portal_event"
          ? "operator_review_required" as const
          : "no_human_review" as const,
      };
    case "TENANT_INDEX_REFRESH_REQUESTED":
    default:
      return {
        actionClass: "summarize" as const,
        approvalRequirement: "no_human_review" as const,
      };
  }
}
