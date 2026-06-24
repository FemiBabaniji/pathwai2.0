import {
  summarizeFounderWidgetLabel,
  type FounderEditableWidgetId,
} from "@/lib/accelerator/founder-profile-draft";
import {
  isPortfolioMutationSource,
  readPortfolioSourceTrustTier,
  resolvePortfolioSourceTrustTier,
} from "@/lib/accelerator/portfolio/source-policy";
import { truncatePortfolioCopy, type PortfolioEnrichmentProposal } from "@/lib/accelerator/portfolio/schema";
import { resolvePortfolioProposalEvidence } from "@/lib/accelerator/portfolio/proposal-evidence";
import { FOUNDER_ASSIGNED_MENTOR_REQUEST_EVENT_TYPE } from "@/lib/accelerator/mentors/portal-requests";
import {
  asRecord,
  isFounderEditableWidgetId,
  readString,
  type FounderPortalEventRow,
  type PortfolioChangeTimelineItem,
  type PortfolioContextSubmission,
} from "./founder-portal-session-shared";

function unique<T>(values: readonly T[]) {
  return [...new Set(values)];
}

function readProposalIdFromPayload(payload: Record<string, unknown>) {
  return readString(payload.proposalId);
}

function readSubmissionIdFromPayload(payload: Record<string, unknown>) {
  return readString(payload.submissionId) ?? readString(payload.sourceSubmissionId);
}

function readProposalTrustTier(args: { payload: Record<string, unknown>; proposal: PortfolioEnrichmentProposal | null }) {
  const payloadMetadata = asRecord(args.payload.metadata);
  const proposalMetadata = asRecord(args.proposal?.metadata);
  const explicitTrustTier = readPortfolioSourceTrustTier(args.payload.portfolioMutationTrustTier ?? proposalMetadata.sourceTrustTier ?? payloadMetadata.sourceTrustTier ?? args.payload.sourceTrustTier);
  if (explicitTrustTier) return explicitTrustTier;
  const source = readString(args.payload.portfolioMutationSource ?? proposalMetadata.source ?? payloadMetadata.source ?? args.payload.source);
  return isPortfolioMutationSource(source) ? resolvePortfolioSourceTrustTier(source) : null;
}

function isAiLabeledProposal(args: { payload: Record<string, unknown>; proposal: PortfolioEnrichmentProposal | null }) {
  const trustTier = readProposalTrustTier(args);
  return trustTier === null || trustTier === "ai_inferred_unconfirmed";
}

function readWidgetLabels(args: {
  payload: Record<string, unknown>;
  proposal: PortfolioEnrichmentProposal | null;
  submission: PortfolioContextSubmission | null;
}) {
  const widgetIds = unique([
    ...(Array.isArray(args.payload.widgetIds) ? args.payload.widgetIds.filter((value): value is FounderEditableWidgetId => isFounderEditableWidgetId(value)) : []),
    ...(isFounderEditableWidgetId(args.payload.widgetId) ? [args.payload.widgetId] : []),
    ...(Array.isArray(args.payload.sections) ? args.payload.sections.filter((value): value is FounderEditableWidgetId => isFounderEditableWidgetId(value)) : []),
    ...(args.proposal?.widgetIds ?? []),
    ...(args.submission?.widgetId && isFounderEditableWidgetId(args.submission.widgetId) ? [args.submission.widgetId] : []),
  ]);
  return widgetIds.map((widgetId) => summarizeFounderWidgetLabel(widgetId));
}

function readTimelineSummary(args: {
  eventType: string;
  payload: Record<string, unknown>;
  proposal: PortfolioEnrichmentProposal | null;
  submission: PortfolioContextSubmission | null;
  evidence: ReturnType<typeof resolvePortfolioProposalEvidence>;
}) {
  if (args.eventType === "founder_portal_updated") return null;
  if (args.eventType === FOUNDER_ASSIGNED_MENTOR_REQUEST_EVENT_TYPE) {
    return truncatePortfolioCopy(readString(args.payload.topic) ?? readString(args.payload.message) ?? readString(args.payload.mentorName), 180);
  }
  if (args.eventType === "founder_requested_help") {
    return truncatePortfolioCopy(
      readString(args.payload.requestTitle)
        ?? readString(args.payload.requestDescription)
        ?? readString(args.payload.summary),
      180,
    );
  }
  if (args.eventType === "founder_questionnaire_submitted") {
    return truncatePortfolioCopy(readString(args.payload.requestTitle) ?? readString(args.payload.questionnaireTitle) ?? readString(args.payload.submissionChannel), 180);
  }
  return truncatePortfolioCopy(readString(args.payload.activitySummary) ?? readString(args.payload.summary) ?? args.evidence?.excerpt ?? args.evidence?.supportingNote ?? args.submission?.text, 180);
}

function buildTimelineTitle(args: {
  eventType: string;
  widgetLabels: readonly string[];
  submission: PortfolioContextSubmission | null;
  proposal: PortfolioEnrichmentProposal | null;
  payload: Record<string, unknown>;
}) {
  const widgetLabel = args.widgetLabels[0] ?? null;
  switch (args.eventType) {
    case "founder_questionnaire_submitted":
      return "You answered a founder questionnaire";
    case "founder_requested_help":
      return "You submitted a help request";
    case FOUNDER_ASSIGNED_MENTOR_REQUEST_EVENT_TYPE:
      return "You sent a mentor request";
    case "founder_context_submitted":
      switch (args.submission?.kind) {
        case "document": return "You shared a document";
        case "context": return "You shared background context";
        case "update": return "You shared a founder update";
        default: return "You added a founder note";
      }
    case "founder_ai_enrichment_proposed":
      if (!isAiLabeledProposal({ payload: args.payload, proposal: args.proposal })) {
        return widgetLabel ? `Your update to ${widgetLabel} is awaiting review` : "Your profile update is awaiting review";
      }
      return widgetLabel ? `Pathwai AI proposed a change to ${widgetLabel}` : "Pathwai AI drafted a profile update";
    case "founder_ai_enrichment_edited":
      return widgetLabel ? `You edited the proposed ${widgetLabel} update` : "You edited the proposed profile update";
    case "founder_ai_enrichment_confirmed":
      return widgetLabel ? `You confirmed changes to ${widgetLabel}` : "You confirmed the profile update";
    case "founder_ai_enrichment_rejected":
      return widgetLabel ? `You rejected the proposed ${widgetLabel} update` : "You rejected the proposed profile update";
    case "founder_ai_enrichment_reverted":
      return widgetLabel ? `You reverted changes to ${widgetLabel}` : "You reverted a profile update";
    default:
      return widgetLabel ? `You updated ${widgetLabel}` : "You updated your founder profile";
  }
}

export function buildFounderChangeTimeline(args: {
  events: readonly FounderPortalEventRow[];
  proposals: readonly PortfolioEnrichmentProposal[];
  submissions: readonly PortfolioContextSubmission[];
}): PortfolioChangeTimelineItem[] {
  const relevantEventTypes = new Set(["founder_questionnaire_submitted", "founder_requested_help", "founder_context_submitted", FOUNDER_ASSIGNED_MENTOR_REQUEST_EVENT_TYPE, "founder_ai_enrichment_proposed", "founder_ai_enrichment_edited", "founder_ai_enrichment_confirmed", "founder_ai_enrichment_rejected", "founder_ai_enrichment_reverted", "founder_portal_updated"]);
  const proposalById = new Map(args.proposals.map((proposal) => [proposal.id, proposal] as const));
  const submissionById = new Map(args.submissions.map((submission) => [submission.id, submission] as const));
  return args.events.flatMap((event) => {
    if (!event.eventType || !relevantEventTypes.has(event.eventType)) return [];
    const at = readString(event.createdAt);
    if (!at) return [];
    const payload = asRecord(event.payload);
    const proposal = proposalById.get(readProposalIdFromPayload(payload) ?? "") ?? null;
    const submission = submissionById.get(readSubmissionIdFromPayload(payload) ?? "") ?? (proposal?.sourceSubmissionId ? submissionById.get(proposal.sourceSubmissionId) ?? null : null);
    const evidence = resolvePortfolioProposalEvidence({ proposal, submission });
    const widgetLabels = readWidgetLabels({ payload, proposal, submission });
    const aiLabeledProposal = event.eventType === "founder_ai_enrichment_proposed" && isAiLabeledProposal({ payload, proposal });
    return [{
      id: event.id,
      at,
      actorType: aiLabeledProposal ? "pathwai_ai" : "founder",
      actorLabel: aiLabeledProposal ? "Pathwai AI" : "You",
      status: event.eventType === "founder_questionnaire_submitted" || event.eventType === "founder_requested_help" || event.eventType === "founder_context_submitted" ? "submitted" : event.eventType === "founder_ai_enrichment_proposed" ? "proposed" : event.eventType === "founder_ai_enrichment_edited" ? "edited" : event.eventType === "founder_ai_enrichment_confirmed" ? "confirmed" : event.eventType === "founder_ai_enrichment_rejected" ? "rejected" : event.eventType === "founder_ai_enrichment_reverted" ? "reverted" : "updated",
      title: buildTimelineTitle({ eventType: event.eventType, widgetLabels, submission, proposal, payload }),
      description: readTimelineSummary({ eventType: event.eventType, payload, proposal, submission, evidence }),
      widgetLabels,
      proposalId: proposal?.id ?? readProposalIdFromPayload(payload) ?? null,
      submissionId: submission?.id ?? readSubmissionIdFromPayload(payload) ?? null,
      evidenceLabel: evidence?.label ?? null,
      evidenceTitle: evidence?.title ?? null,
      evidenceExcerpt: evidence?.excerpt ?? null,
      fileRef: evidence?.fileRef ?? null,
      documentClassificationLabel: evidence?.documentClassificationLabel ?? null,
    } satisfies PortfolioChangeTimelineItem];
  }).sort((left, right) => new Date(right.at).getTime() - new Date(left.at).getTime() || left.id.localeCompare(right.id)).slice(0, 16);
}
