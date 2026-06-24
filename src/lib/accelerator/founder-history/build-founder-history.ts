import type { PortfolioStoredState } from "@/lib/accelerator/portfolio/provenance";
import type {
  TenantPortfolioIndex,
  TenantPortfolioIndexRecord,
} from "@/lib/accelerator/tenant-controller/schema";
import {
  compareFounderHistoryEntries,
  isFounderHistoryNetworkingField,
  mapFounderHistoryProjectionsByPortalId,
  readFounderHistoryDateValue,
  type FounderHistoryFieldRecency,
  type FounderHistoryProjection,
  type FounderHistorySummary,
  type FounderHistoryTimelineEntry,
  type FounderHistoryTrackedField,
} from "./schema";
import {
  asRecord,
  readString,
} from "./build-founder-history-payload";
import {
  buildFieldRecencyFromIndexRecord,
  registerFieldUpdate,
  applyProvenanceGapFill,
} from "./build-founder-history-recency";
import {
  buildRecentChanges,
  computeHistoryDepthScore,
  maxIso,
  minIso,
} from "./build-founder-history-summary";
import {
  buildMatchFeedbackSummary,
  buildSyntheticTimelineEntries,
} from "./build-founder-history-synthetic";
import {
  buildTimelineEntryFromEvent,
} from "./build-founder-history-timeline";
import type {
  FounderHistoryEngagementEvent,
  FounderHistoryPortalStateRecord,
} from "./build-founder-history-types";

const MAX_TIMELINE_ITEMS = 24;

export type {
  FounderHistoryEngagementEvent,
  FounderHistoryPortalStateRecord,
} from "./build-founder-history-types";
export { listFounderHistoryEventTypes } from "./build-founder-history-payload";
export { mapFounderHistoryEventsByPortalId } from "./build-founder-history-timeline";
export { mapFounderHistoryPortalStatesByPortalId } from "./build-founder-history-synthetic";

export function buildFounderHistoryProjection(args: {
  record: TenantPortfolioIndexRecord;
  storedState: PortfolioStoredState | null;
  events: readonly FounderHistoryEngagementEvent[];
  generatedAt?: string | null;
}) : FounderHistoryProjection {
  const fieldRecency = buildFieldRecencyFromIndexRecord(args.record);
  const timelineEntries: FounderHistoryTimelineEntry[] = [];
  const seenSubmissionIds = new Set<string>();
  const seenProposalIds = new Set<string>();
  const seenMatchFeedbackKeys = new Set<string>();
  const summary: FounderHistorySummary = {
    firstSeenAt: args.record.publishedAt ?? args.record.updatedAt ?? args.record.lastActivityAt ?? null,
    lastSeenAt: args.record.updatedAt ?? args.record.lastActivityAt ?? args.record.publishedAt ?? null,
    lastFounderSubmissionAt: null,
    lastFounderRefreshAt: null,
    lastNetworkingSignalUpdateAt: null,
    lastAiConfirmedUpdateAt: null,
    lastOperatorReviewAt: null,
    lastMatchFeedbackAt: null,
  };

  for (const event of args.events) {
    const entry = buildTimelineEntryFromEvent(event);
    if (!entry) continue;

    const payload = asRecord(event.payload);
    const submissionId = readString(payload.submissionId) ?? readString(payload.sourceSubmissionId);
    const proposalId = readString(payload.proposalId);
    const feedbackKey = readString(payload.targetPortalId) && event.createdAt
      ? `${readString(payload.targetPortalId)}:${event.createdAt}`
      : null;
    if (submissionId) {
      seenSubmissionIds.add(submissionId);
    }
    if (proposalId) {
      seenProposalIds.add(proposalId);
    }
    if (feedbackKey) {
      seenMatchFeedbackKeys.add(feedbackKey);
    }

    timelineEntries.push(entry);
    registerFieldUpdate({
      fieldRecency,
      entry,
    });
    summary.firstSeenAt = minIso(summary.firstSeenAt, entry.at);
    summary.lastSeenAt = maxIso(summary.lastSeenAt, entry.at);

    switch (event.eventType) {
      case "founder_questionnaire_submitted":
      case "founder_context_submitted":
        summary.lastFounderSubmissionAt = maxIso(summary.lastFounderSubmissionAt, entry.at);
        summary.lastFounderRefreshAt = maxIso(summary.lastFounderRefreshAt, entry.at);
        break;
      case "founder_portal_updated":
      case "founder_ai_enrichment_confirmed":
      case "founder_ai_enrichment_edited":
      case "founder_ai_enrichment_reverted":
        summary.lastFounderRefreshAt = maxIso(summary.lastFounderRefreshAt, entry.at);
        break;
      default:
        break;
    }

    if (event.eventType === "founder_ai_enrichment_confirmed") {
      summary.lastAiConfirmedUpdateAt = maxIso(summary.lastAiConfirmedUpdateAt, entry.at);
    }
    if (event.eventType?.startsWith("operator_proposal_")) {
      summary.lastOperatorReviewAt = maxIso(summary.lastOperatorReviewAt, entry.at);
    }
    if (event.eventType === "accelerator_founder_network_outcome_recorded") {
      summary.lastMatchFeedbackAt = maxIso(summary.lastMatchFeedbackAt, entry.at);
    }
  }

  const syntheticEntries = buildSyntheticTimelineEntries({
    storedState: args.storedState,
    seenSubmissionIds,
    seenProposalIds,
    seenMatchFeedbackKeys,
  });
  for (const entry of syntheticEntries) {
    timelineEntries.push(entry);
    registerFieldUpdate({
      fieldRecency,
      entry,
    });
    summary.firstSeenAt = minIso(summary.firstSeenAt, entry.at);
    summary.lastSeenAt = maxIso(summary.lastSeenAt, entry.at);

    if (entry.eventType === "founder_context_submitted") {
      summary.lastFounderSubmissionAt = maxIso(summary.lastFounderSubmissionAt, entry.at);
      summary.lastFounderRefreshAt = maxIso(summary.lastFounderRefreshAt, entry.at);
    }
    if (entry.eventType === "founder_ai_enrichment_confirmed") {
      summary.lastFounderRefreshAt = maxIso(summary.lastFounderRefreshAt, entry.at);
      summary.lastAiConfirmedUpdateAt = maxIso(summary.lastAiConfirmedUpdateAt, entry.at);
    }
    if (entry.eventType === "accelerator_founder_network_outcome_recorded") {
      summary.lastMatchFeedbackAt = maxIso(summary.lastMatchFeedbackAt, entry.at);
    }
  }

  applyProvenanceGapFill({
    fieldRecency,
    storedState: args.storedState,
  });

  for (const activity of args.storedState?.latestActivity ?? []) {
    summary.firstSeenAt = minIso(summary.firstSeenAt, activity.at ?? null);
    summary.lastSeenAt = maxIso(summary.lastSeenAt, activity.at ?? null);
  }

  for (const submission of args.storedState?.contextSubmissions ?? []) {
    summary.firstSeenAt = minIso(summary.firstSeenAt, submission.createdAt);
    summary.lastSeenAt = maxIso(summary.lastSeenAt, submission.createdAt);
    if (submission.actorType === "founder") {
      summary.lastFounderSubmissionAt = maxIso(summary.lastFounderSubmissionAt, submission.createdAt);
      summary.lastFounderRefreshAt = maxIso(summary.lastFounderRefreshAt, submission.createdAt);
    }
  }

  for (const proposal of args.storedState?.proposals ?? []) {
    summary.firstSeenAt = minIso(summary.firstSeenAt, proposal.createdAt);
    summary.lastSeenAt = maxIso(summary.lastSeenAt, proposal.confirmedAt ?? proposal.createdAt);
    if (proposal.status === "confirmed") {
      summary.lastAiConfirmedUpdateAt = maxIso(summary.lastAiConfirmedUpdateAt, proposal.confirmedAt ?? proposal.createdAt);
      summary.lastFounderRefreshAt = maxIso(summary.lastFounderRefreshAt, proposal.confirmedAt ?? proposal.createdAt);
    }
  }

  const matchFeedback = [...(args.storedState?.matchFeedback ?? [])]
    .map((feedback) => buildMatchFeedbackSummary(feedback))
    .sort((left, right) => readFounderHistoryDateValue(right.updatedAt) - readFounderHistoryDateValue(left.updatedAt));
  for (const feedback of matchFeedback) {
    summary.firstSeenAt = minIso(summary.firstSeenAt, feedback.updatedAt);
    summary.lastSeenAt = maxIso(summary.lastSeenAt, feedback.updatedAt);
    summary.lastMatchFeedbackAt = maxIso(summary.lastMatchFeedbackAt, feedback.updatedAt);
  }

  for (const [fieldKey, recency] of Object.entries(fieldRecency) as Array<[FounderHistoryTrackedField, FounderHistoryFieldRecency]>) {
    if (!recency.updatedAt || !isFounderHistoryNetworkingField(fieldKey)) continue;
    summary.lastNetworkingSignalUpdateAt = maxIso(summary.lastNetworkingSignalUpdateAt, recency.updatedAt);
  }

  const sortedTimeline = [...timelineEntries].sort(compareFounderHistoryEntries);
  const lastEventAt = sortedTimeline[0]?.at ?? args.record.lastActivityAt ?? args.record.updatedAt ?? null;
  const recentChanges = buildRecentChanges(sortedTimeline);
  const historyDepthScore = computeHistoryDepthScore({
    timelineEventCount: sortedTimeline.length,
    trackedFieldCount: Object.values(fieldRecency).filter((value) => Boolean(value?.updatedAt)).length,
    summary,
    matchFeedbackCount: matchFeedback.length,
  });

  return {
    tenantId: args.record.tenantId,
    portalId: args.record.portalId,
    portalSlug: args.record.portalSlug,
    founderName: args.record.founderName,
    startupName: args.record.startupName,
    generatedAt: args.generatedAt ?? null,
    lastEventAt,
    timelineEventCount: sortedTimeline.length,
    historyDepthScore,
    summary,
    fieldRecency,
    recentChanges,
    timeline: sortedTimeline.slice(0, MAX_TIMELINE_ITEMS),
    matchFeedback,
  };
}

export function buildFounderHistoryProjections(args: {
  index: TenantPortfolioIndex;
  portalStatesByPortalId?: ReadonlyMap<string, FounderHistoryPortalStateRecord>;
  eventsByPortalId?: ReadonlyMap<string, readonly FounderHistoryEngagementEvent[]>;
  generatedAt?: string | null;
}) {
  return args.index.records.map((record) => buildFounderHistoryProjection({
    record,
    storedState: args.portalStatesByPortalId?.get(record.portalId)?.portfolioState ?? null,
    events: args.eventsByPortalId?.get(record.portalId) ?? [],
    generatedAt: args.generatedAt ?? args.index.generatedAt ?? null,
  }));
}

export function mapFounderHistoryByPortalId(
  projections: readonly FounderHistoryProjection[],
) {
  return mapFounderHistoryProjectionsByPortalId(projections);
}
