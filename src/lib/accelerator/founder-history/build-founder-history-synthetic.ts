import type { PortfolioMatchFeedback } from "@/lib/accelerator/portfolio/schema";
import type { PortfolioStoredState } from "@/lib/accelerator/portfolio/provenance";
import {
  isAiLabeledProposalPayload,
  readTrackedFieldsFromCanonicalPath,
  readTrackedFieldsFromDraftKey,
  readTrackedFieldsFromWidgetId,
  unique,
} from "./build-founder-history-payload";
import {
  buildContextTitle,
  buildEventSummary,
  buildEventTitle,
  readTimelineSource,
  truncateText,
} from "./build-founder-history-timeline";
import type {
  FounderHistoryPortalStateRecord,
} from "./build-founder-history-types";
import {
  resolveLatestFounderHistoryMatchOutcome,
  type FounderHistoryMatchFeedbackSummary,
  type FounderHistoryTimelineEntry,
} from "./schema";

function buildMatchFeedbackTimelineSummary(feedback: PortfolioMatchFeedback) {
  const latestOutcome = resolveLatestFounderHistoryMatchOutcome(feedback);
  if (!latestOutcome) {
    return "Founder recorded intro feedback.";
  }

  const targetLabel = feedback.targetStartupName ?? feedback.targetFounderName ?? "a founder match";
  return `Founder marked ${targetLabel} as ${latestOutcome.replace(/_/g, " ")}.`;
}

export function buildSyntheticTimelineEntries(args: {
  storedState: PortfolioStoredState | null;
  seenSubmissionIds: ReadonlySet<string>;
  seenProposalIds: ReadonlySet<string>;
  seenMatchFeedbackKeys: ReadonlySet<string>;
}) {
  const storedState = args.storedState;
  if (!storedState) return [];

  const entries: FounderHistoryTimelineEntry[] = [];

  for (const submission of storedState.contextSubmissions) {
    if (!submission.createdAt || args.seenSubmissionIds.has(submission.id)) continue;

    entries.push({
      id: `submission:${submission.id}`,
      at: submission.createdAt,
      eventType: "founder_context_submitted",
      source: "founder_context",
      title: buildContextTitle(submission.kind),
      summary: truncateText(submission.text) ?? "Founder shared new context for review.",
      fieldKeys: readTrackedFieldsFromWidgetId(submission.widgetId),
      widgetId: submission.widgetId ?? null,
      actorLabel: submission.actorType === "operator" ? "Operator" : "Founder",
    });
  }

  for (const proposal of storedState.proposals) {
    if (args.seenProposalIds.has(proposal.id)) continue;
    const at = proposal.confirmedAt ?? proposal.createdAt;
    if (!at) continue;

    const eventType = proposal.status === "confirmed"
      ? "founder_ai_enrichment_confirmed"
      : proposal.status === "edited"
        ? "founder_ai_enrichment_edited"
        : proposal.status === "rejected"
          ? "founder_ai_enrichment_rejected"
          : proposal.status === "reverted"
            ? "founder_ai_enrichment_reverted"
            : "founder_ai_enrichment_proposed";
    const fieldKeys = unique(proposal.changes.flatMap((change) => (
      unique([
        ...readTrackedFieldsFromDraftKey(change.draftKey),
        ...readTrackedFieldsFromCanonicalPath(change.canonicalPath),
      ])
    )));

    entries.push({
      id: `proposal:${proposal.id}:${proposal.status}`,
      at,
      eventType,
      source: readTimelineSource(eventType, { metadata: proposal.metadata ?? {} }),
      title: buildEventTitle(eventType, { metadata: proposal.metadata ?? {} }, fieldKeys),
      summary: truncateText(proposal.summary ?? proposal.activitySummary)
        ?? buildEventSummary(eventType, { metadata: proposal.metadata ?? {} }, fieldKeys)
        ?? "Founder proposal recorded.",
      fieldKeys,
      widgetId: proposal.widgetIds[0] ?? null,
      actorLabel: eventType === "founder_ai_enrichment_proposed" && isAiLabeledProposalPayload({
        metadata: proposal.metadata ?? {},
      })
        ? "Pathwai AI"
        : "Founder",
    });
  }

  for (const feedback of storedState.matchFeedback) {
    const feedbackKey = `${feedback.targetPortalId}:${feedback.updatedAt}`;
    if (args.seenMatchFeedbackKeys.has(feedbackKey)) continue;

    entries.push({
      id: `match_feedback:${feedback.id}`,
      at: feedback.updatedAt,
      eventType: "accelerator_founder_network_outcome_recorded",
      source: "match_feedback",
      title: "Founder recorded intro feedback",
      summary: buildMatchFeedbackTimelineSummary(feedback),
      fieldKeys: [],
      widgetId: null,
      actorLabel: "Founder",
    });
  }

  return entries;
}

export function buildMatchFeedbackSummary(
  feedback: PortfolioMatchFeedback,
): FounderHistoryMatchFeedbackSummary {
  return {
    id: feedback.id,
    targetPortalId: feedback.targetPortalId,
    targetFounderName: feedback.targetFounderName ?? null,
    targetStartupName: feedback.targetStartupName ?? null,
    acceptedAt: feedback.acceptedAt ?? null,
    repliedAt: feedback.repliedAt ?? null,
    metAt: feedback.metAt ?? null,
    usefulAt: feedback.usefulAt ?? null,
    notUsefulAt: feedback.notUsefulAt ?? null,
    updatedAt: feedback.updatedAt,
    latestOutcome: resolveLatestFounderHistoryMatchOutcome(feedback),
    note: feedback.note ?? null,
  };
}

export function mapFounderHistoryPortalStatesByPortalId(
  records: readonly FounderHistoryPortalStateRecord[],
) {
  return new Map(records.map((record) => [record.portalId, record] as const));
}
