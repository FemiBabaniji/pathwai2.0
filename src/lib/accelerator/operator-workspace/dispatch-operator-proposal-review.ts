import type { SupabaseClient } from "@supabase/supabase-js";
import { buildFounderProfileDraft, type FounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import {
  assertOperatorProposalReviewAllowed,
  buildProposalTrustPolicyAuditContext,
  resolveTrustPolicyActorClassForTenantRole,
} from "@/lib/accelerator/trust-policy";
import type { AcceleratorPortalContext } from "@/lib/accelerator/update-packet/service";
import type { TenantRole } from "@/lib/tenant/auth";
import { getPortfolioProposalById } from "@/lib/accelerator/portfolio/contextualization";
import type { PortfolioEnrichmentProposal } from "@/lib/accelerator/portfolio/schema";
import { dispatchFounderProposalReview } from "@/lib/accelerator/portfolio/dispatch-founder-proposal-review";

export type OperatorProposalReviewAction =
  | "approve"
  | "reject"
  | "save_edit"
  | "defer";

export type DispatchOperatorProposalReviewResult = {
  action: OperatorProposalReviewAction;
  proposal: PortfolioEnrichmentProposal;
  portalState: unknown;
  profile: FounderProfileDraft;
  updatedAt: string;
  mutationEventId: string | null;
  operatorEventId: string | null;
  eventTypes: readonly string[];
};

function mapOperatorActionToFounderAction(action: OperatorProposalReviewAction) {
  switch (action) {
    case "approve":
      return "confirm" as const;
    case "reject":
      return "reject" as const;
    case "save_edit":
      return "save_edit" as const;
    default:
      return null;
  }
}

function buildOperatorEventType(action: OperatorProposalReviewAction) {
  switch (action) {
    case "approve":
      return "operator_proposal_approved";
    case "reject":
      return "operator_proposal_rejected";
    case "save_edit":
      return "operator_proposal_edited";
    default:
      return "operator_proposal_deferred";
  }
}

function buildOperatorEventSummary(action: OperatorProposalReviewAction, proposal: PortfolioEnrichmentProposal) {
  switch (action) {
    case "approve":
      return `Operator approved proposal: ${proposal.summary}`;
    case "reject":
      return `Operator rejected proposal: ${proposal.summary}`;
    case "save_edit":
      return `Operator edited proposal: ${proposal.summary}`;
    default:
      return `Operator deferred proposal review: ${proposal.summary}`;
  }
}

function buildFounderEventType(action: Exclude<OperatorProposalReviewAction, "defer">) {
  switch (action) {
    case "approve":
      return "founder_ai_enrichment_confirmed";
    case "reject":
      return "founder_ai_enrichment_rejected";
    default:
      return "founder_ai_enrichment_edited";
  }
}

async function recordOperatorProposalEvent(args: {
  db: SupabaseClient;
  portalId: string;
  proposal: PortfolioEnrichmentProposal;
  action: OperatorProposalReviewAction;
  actorId: string;
  tenantRole: TenantRole;
}) {
  const trustPolicy = buildProposalTrustPolicyAuditContext({
    proposal: args.proposal,
    actorClass: resolveTrustPolicyActorClassForTenantRole(args.tenantRole),
  });
  const { data, error } = await args.db.rpc("insert_engagement_event", {
    p_engagement_id: args.portalId,
    p_event_type: buildOperatorEventType(args.action),
    p_payload: {
      proposalId: args.proposal.id,
      sourceSubmissionId: args.proposal.sourceSubmissionId,
      widgetIds: args.proposal.widgetIds,
      summary: args.proposal.summary,
      action: args.action,
      status: args.proposal.status,
      metadata: args.proposal.metadata ?? {},
      trustPolicy,
    },
    p_actor_id: args.actorId,
    p_actor_type: "user",
  });

  if (error) {
    throw new Error(error.message || "Failed to record operator proposal review event");
  }

  return typeof data === "string" ? data : null;
}

export async function dispatchOperatorProposalReview(args: {
  db: SupabaseClient;
  context: AcceleratorPortalContext;
  proposalId: string;
  action: OperatorProposalReviewAction;
  actorId: string;
  tenantRole: TenantRole;
  currentDraft?: FounderProfileDraft | null;
  changes?: readonly {
    draftKey: string;
    canonicalPath: string;
    proposedValue: string | null;
  }[];
}) : Promise<DispatchOperatorProposalReviewResult> {
  const currentDraft = args.currentDraft ?? buildFounderProfileDraft(args.context.snapshot.acceleratorDataPack);
  const currentProposal = getPortfolioProposalById({
    storedState: args.context.snapshot.portfolioState ?? null,
    proposalId: args.proposalId,
  });

  if (!currentProposal) {
    throw new Error("Proposal not found");
  }

  assertOperatorProposalReviewAllowed({
    proposal: currentProposal,
    action: args.action,
    tenantRole: args.tenantRole,
  });

  if (args.action === "defer") {
    const operatorEventId = await recordOperatorProposalEvent({
      db: args.db,
      portalId: args.context.portal.id,
      proposal: currentProposal,
      action: args.action,
      actorId: args.actorId,
      tenantRole: args.tenantRole,
    });

    return {
      action: args.action,
      proposal: currentProposal,
      portalState: args.context.snapshot,
      profile: currentDraft,
      updatedAt: new Date().toISOString(),
      mutationEventId: null,
      operatorEventId,
      eventTypes: [
        buildOperatorEventType(args.action),
      ],
    };
  }

  const founderAction = mapOperatorActionToFounderAction(args.action);
  if (!founderAction) {
    throw new Error("Unsupported operator proposal review action");
  }

  const result = await dispatchFounderProposalReview({
    db: args.db,
    context: args.context,
    currentDraft,
    proposalId: args.proposalId,
    action: founderAction,
    actorId: args.actorId,
    approvalActorType: "operator",
    changes: args.changes,
  });

  const operatorEventId = await recordOperatorProposalEvent({
    db: args.db,
    portalId: args.context.portal.id,
    proposal: result.proposal,
    action: args.action,
    actorId: args.actorId,
    tenantRole: args.tenantRole,
  });

  return {
    action: args.action,
    proposal: result.proposal,
    portalState: result.portalState,
    profile: result.profile,
    updatedAt: result.updatedAt,
    mutationEventId: result.eventId,
    operatorEventId,
    eventTypes: [
      buildFounderEventType(args.action),
      buildOperatorEventType(args.action),
    ],
  };
}
