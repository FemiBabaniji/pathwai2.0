import type { PortfolioEnrichmentProposal } from "@/lib/accelerator/portfolio/schema";
import type { FounderNotificationCampaign } from "@/lib/accelerator/notifications/founder-campaigns";
import type { TenantControllerEventRequest } from "@/lib/accelerator/tenant-controller/schema";
import { resolveTrustPolicyActorClassForTenantRole } from "./actors";
import {
  resolveFounderCampaignActionClass,
  resolveFounderCampaignApprovalRequirement,
  resolvePortfolioProposalActionClass,
  resolvePortfolioProposalApprovalRequirement,
  resolveTenantControllerEventPolicy,
} from "./approval";
import { resolvePortfolioCanonicalFieldPolicyRule } from "./field-policy";
import { TRUST_POLICY_VERSION, type TrustPolicyActorClass, type TrustPolicyAuditContext } from "./types";

function unique<T>(values: readonly T[]) {
  return [...new Set(values)];
}

export function buildProposalTrustPolicyAuditContext(args: {
  proposal: PortfolioEnrichmentProposal;
  actorClass?: TrustPolicyActorClass | null;
}) : TrustPolicyAuditContext {
  const fieldRules = args.proposal.changes.map((change) => resolvePortfolioCanonicalFieldPolicyRule(change.canonicalPath));

  return {
    policyVersion: TRUST_POLICY_VERSION,
    actorClass: args.actorClass ?? null,
    actionClass: resolvePortfolioProposalActionClass(args.proposal),
    approvalRequirement: resolvePortfolioProposalApprovalRequirement(args.proposal),
    fieldKeys: unique(fieldRules.map((rule) => rule.fieldKey)),
    visibilities: unique(fieldRules.map((rule) => rule.visibility)),
    tenantDiscoverySafety: unique(fieldRules.map((rule) => rule.tenantDiscoverySafety)),
    revertClasses: unique(fieldRules.map((rule) => rule.revertClass)),
  };
}

export function buildFounderCampaignTrustPolicyAuditContext(args: {
  campaign: FounderNotificationCampaign;
  action: "create" | "schedule" | "send";
  tenantRole?: "owner" | "admin" | "editor" | "viewer" | null;
}) : TrustPolicyAuditContext {
  return {
    policyVersion: TRUST_POLICY_VERSION,
    actorClass: args.tenantRole ? resolveTrustPolicyActorClassForTenantRole(args.tenantRole) : null,
    actionClass: resolveFounderCampaignActionClass({
      action: args.action,
    }),
    approvalRequirement: resolveFounderCampaignApprovalRequirement({
      action: args.action,
      purpose: args.campaign.purpose,
    }),
    fieldKeys: ["campaign.subject", "campaign.body", "campaign.targets"],
    visibilities: ["operator_only"],
    tenantDiscoverySafety: ["never_discoverable"],
    revertClasses: ["approval_required"],
  };
}

export function buildTenantControllerTrustPolicyAuditContext(args: {
  event: TenantControllerEventRequest;
  actorClass?: TrustPolicyActorClass | null;
}) : TrustPolicyAuditContext {
  const policy = resolveTenantControllerEventPolicy({
    event: args.event,
  });

  return {
    policyVersion: TRUST_POLICY_VERSION,
    actorClass: args.actorClass ?? null,
    actionClass: policy.actionClass,
    approvalRequirement: policy.approvalRequirement,
    fieldKeys: args.event.kind === "TENANT_PORTAL_ENRICHMENT_REQUESTED"
      ? ["tenantController.targetPortalEnrichment"]
      : [`tenantController.${args.event.kind}`],
    visibilities: ["operator_only"],
    tenantDiscoverySafety: ["operator_only_discoverable"],
    revertClasses: ["approval_required"],
  };
}
