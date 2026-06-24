import type { SupabaseClient } from "@supabase/supabase-js";
import {
  loadPersistedPortfolioProposalProjectionsForPortal,
  mergePortfolioProposalLifecycle,
} from "@/lib/accelerator/background-jobs/proposal-projections";
import { buildFounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import { filterPortfolioStoredStateForViewer } from "@/lib/accelerator/portfolio/provenance";
import { isPortfolioContextScopePublishable } from "@/lib/accelerator/portfolio/schema";
import { FOUNDER_ASSIGNED_MENTOR_REQUEST_EVENT_TYPE } from "@/lib/accelerator/mentors/portal-requests";
import type { AcceleratorPortalContext } from "@/lib/accelerator/update-packet/service";
import {
  readString,
  type FounderPortalActivitySnapshot,
} from "./founder-portal-session-shared";
import { buildFounderQuestionnaireSubmissionLog } from "./founder-portal-session-questionnaires";
import { buildFounderRequestInbox } from "./founder-portal-session-request-inbox";
import { buildFounderChangeTimeline } from "./founder-portal-session-timeline";

export async function loadFounderPortalActivitySnapshot(args: {
  db: SupabaseClient;
  context: AcceleratorPortalContext;
  portalId?: string | null;
}): Promise<FounderPortalActivitySnapshot> {
  const portalId = readString(args.portalId) ?? args.context.portal.id;
  const tenantId = readString(args.context.portal.tenant_id);
  const founderLabel = buildFounderProfileDraft(args.context.snapshot.acceleratorDataPack).founderName || "Founder";
  if (!tenantId) throw new Error("Portal tenant could not be resolved");

  const [persistedProposals, eventRows] = await Promise.all([
    loadPersistedPortfolioProposalProjectionsForPortal({ db: args.db, tenantId, portalId }),
    args.db.from("engagement_events").select("id, event_type, payload, created_at").eq("engagement_id", portalId).in("event_type", [
      "accelerator_founder_intake_received", "accelerator_founder_airtable_ingested", "accelerator_intake_received",
      "founder_networking_portal_bootstrapped", "founder_networking_portal_ready_notification_requested",
      "founder_networking_portal_ready_notification_sent", "founder_notification_delivery_sent", "portal_viewed",
      "founder_questionnaire_submitted", "founder_requested_help", "founder_context_submitted", FOUNDER_ASSIGNED_MENTOR_REQUEST_EVENT_TYPE,
      "founder_ai_enrichment_proposed", "founder_ai_enrichment_edited", "founder_ai_enrichment_confirmed",
      "founder_ai_enrichment_rejected", "founder_ai_enrichment_reverted", "founder_portal_updated",
      "founder_context_refresh_requested", "founder_bulk_update_requested", "founder_sparse_profile_nudge_requested",
    ]).order("created_at", { ascending: false }),
  ]);
  if (eventRows.error) {
    throw new Error(eventRows.error instanceof Error ? eventRows.error.message : "Failed to load founder portal connection events");
  }

  const founderVisiblePortfolioState = filterPortfolioStoredStateForViewer({ storedState: args.context.snapshot.portfolioState ?? null, viewer: { scopes: [] } });
  const proposalLifecycle = mergePortfolioProposalLifecycle({ storedState: founderVisiblePortfolioState, persistedProjections: persistedProposals });
  const activeProposal = proposalLifecycle.proposals.find((proposal) => (proposal.status === "proposed" || proposal.status === "edited" || proposal.status === "confirmed") && isPortfolioContextScopePublishable(proposal.metadata?.visibilityScope)) ?? null;
  const activeContextSubmission = activeProposal ? proposalLifecycle.sourceSubmissionByProposalId.get(activeProposal.id) ?? null : null;
  const rawEventRows = Array.isArray(eventRows.data)
    ? (eventRows.data as Array<Record<string, unknown>>).map((row) => ({ id: readString(row.id) ?? crypto.randomUUID(), eventType: readString(row.event_type), payload: row.payload ?? null, createdAt: readString(row.created_at) }))
    : [];
  const requestInbox = buildFounderRequestInbox({
    events: rawEventRows,
    proposals: proposalLifecycle.proposals,
    submissions: proposalLifecycle.contextSubmissions,
    questionnaireDrafts: args.context.snapshot.acceleratorDataPack.questionnaires?.drafts ?? [],
    questionnaireResponses: args.context.snapshot.acceleratorDataPack.questionnaires?.responses ?? [],
    activeProposal,
    activeContextSubmission,
  });
  const questionnaireSubmissionLog = buildFounderQuestionnaireSubmissionLog({ events: rawEventRows, requestInbox, founderLabel });

  return {
    events: rawEventRows,
    proposals: proposalLifecycle.proposals,
    submissions: proposalLifecycle.contextSubmissions,
    activeProposal,
    activeContextSubmission,
    requestInbox,
    questionnaireSubmissionLog,
    changeTimeline: buildFounderChangeTimeline({ events: rawEventRows, proposals: proposalLifecycle.proposals, submissions: proposalLifecycle.contextSubmissions }),
  };
}
