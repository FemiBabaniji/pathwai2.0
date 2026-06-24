import {
  FOUNDER_HISTORY_TRACKED_FIELDS,
  compareFounderHistoryEntries,
  readFounderHistoryDateValue,
  type FounderHistoryRecentChange,
  type FounderHistorySummary,
  type FounderHistoryTimelineEntry,
} from "./schema";

const MAX_RECENT_CHANGES = 6;

export function maxIso(left: string | null, right: string | null) {
  if (!left) return right;
  if (!right) return left;
  return readFounderHistoryDateValue(left) >= readFounderHistoryDateValue(right) ? left : right;
}

export function minIso(left: string | null, right: string | null) {
  if (!left) return right;
  if (!right) return left;
  return readFounderHistoryDateValue(left) <= readFounderHistoryDateValue(right) ? left : right;
}

export function computeHistoryDepthScore(args: {
  timelineEventCount: number;
  trackedFieldCount: number;
  summary: FounderHistorySummary;
  matchFeedbackCount: number;
}) {
  const eventDepth = Math.min(args.timelineEventCount, 12) / 12;
  const fieldCoverage = Math.min(args.trackedFieldCount, FOUNDER_HISTORY_TRACKED_FIELDS.length)
    / FOUNDER_HISTORY_TRACKED_FIELDS.length;
  const lifecycleSignals = [
    args.summary.lastFounderSubmissionAt,
    args.summary.lastFounderRefreshAt,
    args.summary.lastNetworkingSignalUpdateAt,
    args.summary.lastAiConfirmedUpdateAt,
    args.summary.lastOperatorReviewAt,
    args.summary.lastMatchFeedbackAt,
  ].filter(Boolean).length;
  const lifecycleScore = lifecycleSignals / 6;
  const feedbackScore = args.matchFeedbackCount > 0 ? Math.min(args.matchFeedbackCount, 4) / 4 : 0;

  return Math.round((
    eventDepth * 0.4
    + fieldCoverage * 0.3
    + lifecycleScore * 0.2
    + feedbackScore * 0.1
  ) * 100);
}

export function buildRecentChanges(timeline: readonly FounderHistoryTimelineEntry[]) {
  return timeline
    .filter((entry) => (
      entry.fieldKeys.length > 0
      || entry.source === "founder_context"
      || entry.source === "match_feedback"
    ))
    .sort(compareFounderHistoryEntries)
    .slice(0, MAX_RECENT_CHANGES)
    .map((entry) => ({
      id: entry.id,
      at: entry.at,
      eventType: entry.eventType,
      source: entry.source,
      title: entry.title,
      summary: entry.summary,
      fieldKeys: entry.fieldKeys,
      widgetId: entry.widgetId,
    }) satisfies FounderHistoryRecentChange);
}
