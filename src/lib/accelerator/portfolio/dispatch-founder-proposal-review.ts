import type { SupabaseClient } from "@supabase/supabase-js";
import {
  assertFounderProposalReviewAllowed,
  buildProposalTrustPolicyAuditContext,
} from "@/lib/accelerator/trust-policy";
import {
  buildUpdatedAcceleratorPortalStateWriteBundle,
  type AcceleratorPortalContext,
} from "@/lib/accelerator/update-packet/service";
import type { FounderEditableWidgetId, FounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import type { PortfolioEnrichmentProposal } from "./schema";
import {
  applyPortfolioProposalReviewAction,
  buildFounderDraftUpdatesFromProposal,
  buildPortfolioProposalMutationSummary,
  getPortfolioProposalById,
} from "./contextualization";
import { dispatchFounderProfileMutation } from "./dispatch-founder-profile-mutation";
import { applyAtomicAcceleratorPortalMutation } from "./apply-atomic-accelerator-portal-mutation";
import { applyApprovedDiscordProposal } from "@/lib/accelerator/discord-agent/apply-proposal";
import { isDiscordAgentReplyProposal } from "@/lib/accelerator/discord-agent/events";
import {
  buildAnalyticsHealthRefreshBackgroundJob,
  buildFounderProposalPersistBackgroundJob,
  buildFounderProposalReviewEventPayload,
  ensureFounderProposalActionAllowed,
  ensureFounderProposalScopeAllowsAction,
  eventTypeForFounderProposalReviewAction,
  syncAcceleratorRecordProposalReview,
  type FounderProposalReviewAction,
  type FounderProposalReviewChange,
} from "./dispatch-founder-proposal-review-helpers";
import { resolvePortfolioAppliedMutationSource } from "./source-policy";

export type { FounderProposalReviewAction, FounderProposalReviewChange } from "./dispatch-founder-proposal-review-helpers";

export type DispatchFounderProposalReviewResult = {
  action: FounderProposalReviewAction;
  proposal: PortfolioEnrichmentProposal;
  portalState: unknown;
  profile: FounderProfileDraft;
  updatedAt: string;
  eventId: string | null;
};

export async function dispatchFounderProposalReview(args: {
  db: SupabaseClient;
  context: AcceleratorPortalContext;
  currentDraft: FounderProfileDraft;
  proposalId: string;
  action: FounderProposalReviewAction;
  actorId: string;
  approvalActorType?: "founder" | "operator";
  changes?: readonly FounderProposalReviewChange[];
  selectedWidgetIds?: readonly FounderEditableWidgetId[];
  at?: string | null;
}) : Promise<DispatchFounderProposalReviewResult> {
  const updatedAt = args.at ?? new Date().toISOString();
  const currentProposal = getPortfolioProposalById({
    storedState: args.context.snapshot.portfolioState ?? null,
    proposalId: args.proposalId,
  });

  if (!currentProposal) {
    throw new Error("Proposal not found");
  }

  ensureFounderProposalActionAllowed(args.action, currentProposal.status);
  ensureFounderProposalScopeAllowsAction(args.action, currentProposal);
  assertFounderProposalReviewAllowed({
    proposal: currentProposal,
    action: args.action,
  });

  const { proposal, nextStoredState } = applyPortfolioProposalReviewAction({
    storedState: args.context.snapshot.portfolioState ?? null,
    proposalId: args.proposalId,
    action: args.action,
    at: updatedAt,
    changes: args.changes,
    selectedWidgetIds: args.selectedWidgetIds,
  });
  const trustPolicy = buildProposalTrustPolicyAuditContext({
    proposal,
    actorClass: "founder",
  });
  const tenantId = typeof args.context.portal.tenant_id === "string"
    ? args.context.portal.tenant_id
    : null;
  if (!tenantId) {
    throw new Error("Portal tenant could not be resolved for founder proposal review");
  }

  const eventType = eventTypeForFounderProposalReviewAction(args.action);
  const proposalPersistJob = buildFounderProposalPersistBackgroundJob({
    tenantId,
    portalId: args.context.portal.id,
    proposalId: proposal.id,
    updatedAt,
    action: args.action,
  });

  if (args.action === "confirm" || args.action === "revert") {
    if (args.action === "confirm" && isDiscordAgentReplyProposal(proposal)) {
      const mutation = await applyApprovedDiscordProposal({
        db: args.db,
        context: args.context,
        currentDraft: args.currentDraft,
        proposal,
        nextStoredState,
        actorId: args.actorId,
        approvedAt: updatedAt,
        approverType: args.approvalActorType ?? "founder",
      });

      await syncAcceleratorRecordProposalReview({
        db: args.db,
        tenantId,
        proposalId: proposal.id,
        action: args.action,
        actorId: args.actorId,
      });

      return {
        action: args.action,
        proposal,
        portalState: mutation.portalState,
        profile: mutation.nextProfile,
        updatedAt,
        eventId: mutation.eventId,
      };
    }

    const mode = args.action === "revert" ? "reverted" : "proposed";
    const source = resolvePortfolioAppliedMutationSource({
      approverType: args.approvalActorType ?? "founder",
    });
    const mutation = await dispatchFounderProfileMutation({
      db: args.db,
      context: args.context,
      currentDraft: args.currentDraft,
      basePortfolioState: nextStoredState,
      widgetId: proposal.widgetIds[0] ?? null,
      updates: buildFounderDraftUpdatesFromProposal({
        proposal,
        mode,
      }),
      source,
      markOperatorOverrides: args.approvalActorType === "operator" && args.action === "confirm",
      summary: buildPortfolioProposalMutationSummary({
        proposal,
        action: args.action,
      }),
      eventType,
      actorId: args.actorId,
      actorType: args.approvalActorType === "operator" ? "operator" : "user",
      at: updatedAt,
      additionalBackgroundJobs: [proposalPersistJob],
      buildEventPayload: ({ nextProfile, startupName, changedCanonicalPaths }) => ({
        ...buildFounderProposalReviewEventPayload({
          proposal,
          trustPolicy,
          changedCanonicalPaths,
          founderName: nextProfile.founderName,
          startupName,
        }),
      }),
    });

    await syncAcceleratorRecordProposalReview({
      db: args.db,
      tenantId,
      proposalId: proposal.id,
      action: args.action,
      actorId: args.actorId,
    });

    return {
      action: args.action,
      proposal,
      portalState: mutation.portalState,
      profile: mutation.nextProfile,
      updatedAt,
      eventId: mutation.eventId,
    };
  }

  const portalStateBundle = buildUpdatedAcceleratorPortalStateWriteBundle({
    context: args.context,
    portalName: args.context.portal.name,
    updateSource: "founder_portal_update",
    portfolioState: nextStoredState,
  });
  const { portalState, portalStateGated } = portalStateBundle;
  const mutationResult = await applyAtomicAcceleratorPortalMutation({
    db: args.db,
    engagementId: args.context.portal.id,
    tenantId,
    portalState,
    portalStateGated,
    events: [
      {
        eventType,
        payload: buildFounderProposalReviewEventPayload({
          proposal,
          trustPolicy,
        }),
        actorId: args.actorId,
        actorType: "user",
      },
    ],
    backgroundJobs: [
      proposalPersistJob,
      buildAnalyticsHealthRefreshBackgroundJob({
        tenantId,
        portalId: args.context.portal.id,
        updatedAt,
        action: args.action,
      }),
    ],
  });
  const eventId = mutationResult.eventIds[0] ?? null;

  await syncAcceleratorRecordProposalReview({
    db: args.db,
    tenantId,
    proposalId: proposal.id,
    action: args.action,
    actorId: args.actorId,
    changes: args.changes,
  });

  return {
    action: args.action,
    proposal,
    portalState,
    profile: args.currentDraft,
    updatedAt,
    eventId,
  };
}
