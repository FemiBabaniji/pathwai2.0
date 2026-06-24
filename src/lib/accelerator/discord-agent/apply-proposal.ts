import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildFounderDraftUpdatesFromProposal,
  buildPortfolioProposalMutationSummary,
} from "@/lib/accelerator/portfolio/contextualization";
import type { PortfolioEnrichmentProposal } from "@/lib/accelerator/portfolio/schema";
import {
  dispatchFounderProfileMutation,
  type DispatchFounderProfileMutationResult,
} from "@/lib/accelerator/portfolio/dispatch-founder-profile-mutation";
import type { FounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import type { PortfolioStoredState } from "@/lib/accelerator/portfolio/provenance";
import { resolvePortfolioAppliedMutationSource } from "@/lib/accelerator/portfolio/source-policy";
import type { AcceleratorPortalContext } from "@/lib/accelerator/update-packet/service";
import { buildProposalTrustPolicyAuditContext } from "@/lib/accelerator/trust-policy";
import { dispatchAcceleratorApprovalGrantedEvent } from "@/lib/controller/dispatch-event";
import { dispatchTenantControllerEvent } from "@/lib/accelerator/tenant-controller/dispatch-tenant-controller-event";
import {
  buildDiscordProposalApprovalGrantedControllerEvent,
  buildDiscordProposalTenantIndexRefreshEvent,
  isDiscordAgentReplyProposal,
  readDiscordProposalPrimaryWidgetId,
} from "@/lib/accelerator/discord-agent/events";

export type ApplyApprovedDiscordProposalResult = DispatchFounderProfileMutationResult & {
  controllerEventId: string | null;
  tenantControllerEventIds: readonly string[];
};

export async function applyApprovedDiscordProposal(args: {
  db: SupabaseClient;
  context: AcceleratorPortalContext;
  currentDraft: FounderProfileDraft;
  proposal: PortfolioEnrichmentProposal;
  nextStoredState: PortfolioStoredState;
  actorId: string;
  approvedAt: string;
  approverType: "founder" | "operator";
}) : Promise<ApplyApprovedDiscordProposalResult> {
  if (!isDiscordAgentReplyProposal(args.proposal)) {
    throw new Error("applyApprovedDiscordProposal only supports Discord-origin proposals");
  }

  const trustPolicy = buildProposalTrustPolicyAuditContext({
    proposal: args.proposal,
    actorClass: args.approverType === "operator" ? "operator_admin" : "founder",
  });
  const tenantId = typeof args.context.portal.tenant_id === "string"
    ? args.context.portal.tenant_id
    : null;

  if (!tenantId) {
    throw new Error("Portal tenant could not be resolved for approved Discord proposal");
  }

  const mutation = await dispatchFounderProfileMutation({
    db: args.db,
    context: args.context,
    currentDraft: args.currentDraft,
    basePortfolioState: args.nextStoredState,
    widgetId: readDiscordProposalPrimaryWidgetId(args.proposal),
    updates: buildFounderDraftUpdatesFromProposal({
      proposal: args.proposal,
      mode: "proposed",
    }),
    source: resolvePortfolioAppliedMutationSource({
      approverType: args.approverType,
    }),
    markOperatorOverrides: args.approverType === "operator",
    summary: buildPortfolioProposalMutationSummary({
      proposal: args.proposal,
      action: "confirm",
    }),
    eventType: "founder_ai_enrichment_confirmed",
    actorId: args.actorId,
    actorType: args.approverType === "operator" ? "operator" : "user",
    at: args.approvedAt,
    additionalBackgroundJobs: [
      {
        jobType: "accelerator.proposal.persist",
        payload: {
          tenantId,
          portalId: args.context.portal.id,
          proposalId: args.proposal.id,
          reason: "founder_ai_enrichment_confirmed",
          triggerEventType: "founder_ai_enrichment_confirmed",
        },
        tenantId,
        idempotencyKey: `accelerator.proposal.persist:${args.context.portal.id}:${args.proposal.id}:${args.approvedAt}:founder_ai_enrichment_confirmed`,
      },
    ],
    buildEventPayload: ({ nextProfile, startupName, changedCanonicalPaths }) => ({
      proposalId: args.proposal.id,
      sourceSubmissionId: args.proposal.sourceSubmissionId,
      widgetIds: args.proposal.widgetIds,
      inputKind: args.proposal.inputKind,
      summary: args.proposal.summary,
      activitySummary: args.proposal.activitySummary ?? null,
      changes: args.proposal.changes,
      changedCanonicalPaths,
      founderName: nextProfile.founderName,
      startupName,
      status: args.proposal.status,
      metadata: args.proposal.metadata ?? {},
      trustPolicy,
    }),
  });

  let controllerEventId: string | null = null;
  try {
    const controllerEvent = buildDiscordProposalApprovalGrantedControllerEvent({
      portalId: args.context.portal.id,
      packetId: args.context.portal.id,
      actorId: args.actorId,
      approverType: args.approverType,
      proposal: args.proposal,
      changedCanonicalPaths: mutation.changedCanonicalPaths,
      approvedAt: mutation.updatedAt,
    });
    const controllerResult = await dispatchAcceleratorApprovalGrantedEvent({
      db: args.db,
      tenantId,
      actorId: args.actorId,
      event: controllerEvent,
    });
    if (controllerResult.ok) {
      controllerEventId = controllerResult.eventId;
    } else {
      console.error("[discord-agent] failed to record controller approval event:", controllerResult.error);
    }
  } catch (error) {
    console.error("[discord-agent] failed to dispatch controller approval event:", error);
  }

  let tenantControllerEventIds: readonly string[] = [];
  try {
    const refreshEvent = buildDiscordProposalTenantIndexRefreshEvent({
      tenantId,
      portalId: args.context.portal.id,
      proposal: args.proposal,
      approvedAt: mutation.updatedAt,
      approverType: args.approverType,
      actorId: args.actorId,
    });
    const refreshResult = await dispatchTenantControllerEvent({
      db: args.db,
      event: refreshEvent,
    });
    if (refreshResult.ok) {
      tenantControllerEventIds = refreshResult.eventIds;
    } else {
      console.error("[discord-agent] failed to dispatch tenant-controller refresh event:", refreshResult.error);
    }
  } catch (error) {
    console.error("[discord-agent] failed to dispatch tenant-controller refresh event:", error);
  }

  return {
    ...mutation,
    controllerEventId,
    tenantControllerEventIds,
  };
}
