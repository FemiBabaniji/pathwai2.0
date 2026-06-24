import { normalizePortfolioStoredState } from "@/lib/accelerator/portfolio/provenance";
import {
  resolveLatestFounderHistoryMatchOutcome,
  type FounderHistoryFieldRecency,
  type FounderHistoryMatchFeedbackSummary,
  type FounderHistoryProjection,
  type FounderHistoryRecentChange,
  type FounderHistorySummary,
  type FounderHistoryTimelineEntry,
  type FounderHistoryTrackedField,
} from "@/lib/accelerator/founder-history";

export type FounderHistoryProjectionRow = {
  tenant_id: string;
  portal_id: string;
  portal_slug?: string | null;
  founder_name?: string | null;
  startup_name?: string | null;
  generated_at?: string | null;
  refreshed_at?: string | null;
  last_event_at?: string | null;
  timeline_event_count?: number | null;
  history_depth_score?: number | null;
  projection_json?: unknown;
};

export type FounderHistoryPortalRow = {
  id: string;
  slug?: string | null;
  portal_state?: unknown;
  portal_state_gated?: unknown;
};

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function readTrackedFieldArray(value: unknown) {
  return Array.isArray(value)
    ? value.filter((entry): entry is FounderHistoryTrackedField => typeof entry === "string")
    : [];
}

function normalizeTimelineEntry(value: unknown): FounderHistoryTimelineEntry | null {
  const record = asRecord(value);
  const id = readString(record.id);
  const at = readString(record.at);
  const title = readString(record.title);
  const summary = readString(record.summary);
  const source = readString(record.source);

  if (!id || !at || !title || !summary || !source) {
    return null;
  }

  return {
    id,
    at,
    eventType: readString(record.eventType),
    source: source as FounderHistoryTimelineEntry["source"],
    title,
    summary,
    fieldKeys: readTrackedFieldArray(record.fieldKeys),
    widgetId: readString(record.widgetId),
    actorLabel: readString(record.actorLabel),
  };
}

function normalizeRecentChange(value: unknown): FounderHistoryRecentChange | null {
  const entry = normalizeTimelineEntry(value);
  if (!entry) return null;

  return {
    id: entry.id,
    at: entry.at,
    eventType: entry.eventType,
    source: entry.source,
    title: entry.title,
    summary: entry.summary,
    fieldKeys: entry.fieldKeys,
    widgetId: entry.widgetId,
  };
}

function normalizeFieldRecency(value: unknown, fieldKey: FounderHistoryTrackedField): FounderHistoryFieldRecency | null {
  const record = asRecord(value);
  const source = readString(record.source);
  if (!source) return null;

  return {
    fieldKey,
    updatedAt: readString(record.updatedAt),
    source: source as FounderHistoryFieldRecency["source"],
    eventType: readString(record.eventType),
    changeCount: typeof record.changeCount === "number" ? record.changeCount : 0,
    latestEntryId: readString(record.latestEntryId),
  };
}

function normalizeSummary(value: unknown): FounderHistorySummary {
  const record = asRecord(value);
  return {
    firstSeenAt: readString(record.firstSeenAt),
    lastSeenAt: readString(record.lastSeenAt),
    lastFounderSubmissionAt: readString(record.lastFounderSubmissionAt),
    lastFounderRefreshAt: readString(record.lastFounderRefreshAt),
    lastNetworkingSignalUpdateAt: readString(record.lastNetworkingSignalUpdateAt),
    lastAiConfirmedUpdateAt: readString(record.lastAiConfirmedUpdateAt),
    lastOperatorReviewAt: readString(record.lastOperatorReviewAt),
    lastMatchFeedbackAt: readString(record.lastMatchFeedbackAt),
  };
}

function normalizeMatchFeedback(value: unknown): FounderHistoryMatchFeedbackSummary | null {
  const record = asRecord(value);
  const id = readString(record.id);
  const targetPortalId = readString(record.targetPortalId);
  const updatedAt = readString(record.updatedAt);

  if (!id || !targetPortalId || !updatedAt) {
    return null;
  }

  return {
    id,
    targetPortalId,
    targetFounderName: readString(record.targetFounderName),
    targetStartupName: readString(record.targetStartupName),
    acceptedAt: readString(record.acceptedAt),
    repliedAt: readString(record.repliedAt),
    metAt: readString(record.metAt),
    usefulAt: readString(record.usefulAt),
    notUsefulAt: readString(record.notUsefulAt),
    updatedAt,
    latestOutcome: resolveLatestFounderHistoryMatchOutcome({
      acceptedAt: readString(record.acceptedAt),
      repliedAt: readString(record.repliedAt),
      metAt: readString(record.metAt),
      usefulAt: readString(record.usefulAt),
      notUsefulAt: readString(record.notUsefulAt),
    }),
    note: readString(record.note),
  };
}

function normalizeProjection(value: unknown): FounderHistoryProjection | null {
  const record = asRecord(value);
  const tenantId = readString(record.tenantId);
  const portalId = readString(record.portalId);
  const portalSlug = readString(record.portalSlug);
  const startupName = readString(record.startupName);

  if (!tenantId || !portalId || !portalSlug || !startupName) {
    return null;
  }

  const fieldRecencyRecord = asRecord(record.fieldRecency);
  const fieldRecency: Partial<Record<FounderHistoryTrackedField, FounderHistoryFieldRecency>> = {};
  for (const [fieldKey, fieldValue] of Object.entries(fieldRecencyRecord)) {
    const normalized = normalizeFieldRecency(fieldValue, fieldKey as FounderHistoryTrackedField);
    if (normalized) {
      fieldRecency[fieldKey as FounderHistoryTrackedField] = normalized;
    }
  }

  return {
    tenantId,
    portalId,
    portalSlug,
    founderName: readString(record.founderName),
    startupName,
    generatedAt: readString(record.generatedAt),
    lastEventAt: readString(record.lastEventAt),
    timelineEventCount: typeof record.timelineEventCount === "number" ? record.timelineEventCount : 0,
    historyDepthScore: typeof record.historyDepthScore === "number" ? record.historyDepthScore : 0,
    summary: normalizeSummary(record.summary),
    fieldRecency,
    recentChanges: Array.isArray(record.recentChanges)
      ? record.recentChanges
          .map((item) => normalizeRecentChange(item))
          .filter((item): item is FounderHistoryRecentChange => Boolean(item))
      : [],
    timeline: Array.isArray(record.timeline)
      ? record.timeline
          .map((item) => normalizeTimelineEntry(item))
          .filter((item): item is FounderHistoryTimelineEntry => Boolean(item))
      : [],
    matchFeedback: Array.isArray(record.matchFeedback)
      ? record.matchFeedback
          .map((item) => normalizeMatchFeedback(item))
          .filter((item): item is FounderHistoryMatchFeedbackSummary => Boolean(item))
      : [],
  };
}

export function mapProjectionRow(row: FounderHistoryProjectionRow | null): FounderHistoryProjection | null {
  if (!row) return null;
  const projection = normalizeProjection(row.projection_json);
  if (!projection) return null;

  return {
    ...projection,
    tenantId: row.tenant_id,
    portalId: row.portal_id,
    portalSlug: readString(row.portal_slug) ?? projection.portalSlug,
    founderName: readString(row.founder_name) ?? projection.founderName,
    startupName: readString(row.startup_name) ?? projection.startupName,
    generatedAt: readString(row.generated_at) ?? projection.generatedAt ?? readString(row.refreshed_at),
    lastEventAt: readString(row.last_event_at) ?? projection.lastEventAt,
    timelineEventCount: typeof row.timeline_event_count === "number"
      ? row.timeline_event_count
      : projection.timelineEventCount,
    historyDepthScore: typeof row.history_depth_score === "number"
      ? row.history_depth_score
      : projection.historyDepthScore,
  };
}

export function readPortalStatePortfolioState(portalState: unknown) {
  return normalizePortfolioStoredState(asRecord(portalState).portfolioState);
}
