import type {
  PortfolioMatchOutcome,
  PortfolioMutationSource,
} from "@/lib/accelerator/portfolio/schema";

export const FOUNDER_HISTORY_TRACKED_FIELDS = [
  "headline",
  "founderBio",
  "stage",
  "revenueStatus",
  "industries",
  "openTo",
  "supportAreas",
  "supportQuestions",
  "mentorExpertise",
  "expertiseOffered",
  "strengths",
  "growthAreas",
  "goals",
  "qualitiesSought",
] as const;

export type FounderHistoryTrackedField = typeof FOUNDER_HISTORY_TRACKED_FIELDS[number];

export const FOUNDER_HISTORY_NETWORKING_FIELDS = [
  "openTo",
  "supportAreas",
  "supportQuestions",
  "mentorExpertise",
  "expertiseOffered",
  "strengths",
  "growthAreas",
  "goals",
  "qualitiesSought",
] as const satisfies readonly FounderHistoryTrackedField[];

export type FounderHistoryEventSource =
  | "founder_profile"
  | "founder_context"
  | "ai_proposal"
  | "ai_confirmation"
  | "operator_review"
  | "match_feedback"
  | "legacy_state";

export type FounderHistoryFieldSource =
  | PortfolioMutationSource
  | "ai_proposal"
  | "operator_review"
  | "published_snapshot"
  | "legacy_state";

export type FounderHistoryFieldRecency = {
  fieldKey: FounderHistoryTrackedField;
  updatedAt: string | null;
  source: FounderHistoryFieldSource;
  eventType: string | null;
  changeCount: number;
  latestEntryId: string | null;
};

export type FounderHistoryTimelineEntry = {
  id: string;
  at: string;
  eventType: string | null;
  source: FounderHistoryEventSource;
  title: string;
  summary: string;
  fieldKeys: readonly FounderHistoryTrackedField[];
  widgetId: string | null;
  actorLabel: string | null;
};

export type FounderHistoryRecentChange = Pick<
  FounderHistoryTimelineEntry,
  "id" | "at" | "eventType" | "source" | "title" | "summary" | "fieldKeys" | "widgetId"
>;

export type FounderHistoryMatchFeedbackSummary = {
  id: string;
  targetPortalId: string;
  targetFounderName: string | null;
  targetStartupName: string | null;
  acceptedAt: string | null;
  repliedAt: string | null;
  metAt: string | null;
  usefulAt: string | null;
  notUsefulAt: string | null;
  updatedAt: string;
  latestOutcome: PortfolioMatchOutcome | null;
  note: string | null;
};

export type FounderHistorySummary = {
  firstSeenAt: string | null;
  lastSeenAt: string | null;
  lastFounderSubmissionAt: string | null;
  lastFounderRefreshAt: string | null;
  lastNetworkingSignalUpdateAt: string | null;
  lastAiConfirmedUpdateAt: string | null;
  lastOperatorReviewAt: string | null;
  lastMatchFeedbackAt: string | null;
};

export type FounderHistoryProjection = {
  tenantId: string;
  portalId: string;
  portalSlug: string;
  founderName: string | null;
  startupName: string;
  generatedAt: string | null;
  lastEventAt: string | null;
  timelineEventCount: number;
  historyDepthScore: number;
  summary: FounderHistorySummary;
  fieldRecency: Partial<Record<FounderHistoryTrackedField, FounderHistoryFieldRecency>>;
  recentChanges: readonly FounderHistoryRecentChange[];
  timeline: readonly FounderHistoryTimelineEntry[];
  matchFeedback: readonly FounderHistoryMatchFeedbackSummary[];
};

const FIELD_LABELS: Record<FounderHistoryTrackedField, string> = {
  headline: "headline",
  founderBio: "founder bio",
  stage: "stage",
  revenueStatus: "revenue status",
  industries: "industries",
  openTo: "open intro goals",
  supportAreas: "support areas",
  supportQuestions: "support questions",
  mentorExpertise: "mentor expertise",
  expertiseOffered: "expertise offered",
  strengths: "strengths",
  growthAreas: "growth areas",
  goals: "goals",
  qualitiesSought: "qualities sought",
};

function readNullableTime(value: string | null | undefined) {
  if (!value) return Number.NEGATIVE_INFINITY;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : Number.NEGATIVE_INFINITY;
}

export function compareFounderHistoryEntries(
  left: Pick<FounderHistoryTimelineEntry, "at" | "id">,
  right: Pick<FounderHistoryTimelineEntry, "at" | "id">,
) {
  return readNullableTime(right.at) - readNullableTime(left.at)
    || left.id.localeCompare(right.id);
}

export function readFounderHistoryDateValue(value: string | null | undefined) {
  const parsed = Date.parse(value ?? "");
  return Number.isFinite(parsed) ? parsed : 0;
}

export function readFounderHistoryFieldLabel(fieldKey: FounderHistoryTrackedField) {
  return FIELD_LABELS[fieldKey];
}

export function isFounderHistoryTrackedField(value: unknown): value is FounderHistoryTrackedField {
  return typeof value === "string"
    && (FOUNDER_HISTORY_TRACKED_FIELDS as readonly string[]).includes(value);
}

export function isFounderHistoryNetworkingField(
  fieldKey: FounderHistoryTrackedField,
): fieldKey is typeof FOUNDER_HISTORY_NETWORKING_FIELDS[number] {
  return (FOUNDER_HISTORY_NETWORKING_FIELDS as readonly string[]).includes(fieldKey);
}

function compareNullableIso(left: string | null, right: string | null) {
  return readNullableTime(left) - readNullableTime(right);
}

export function resolveLatestFounderHistoryMatchOutcome(args: {
  acceptedAt: string | null;
  repliedAt: string | null;
  metAt: string | null;
  usefulAt: string | null;
  notUsefulAt: string | null;
}): PortfolioMatchOutcome | null {
  const candidates = [
    { outcome: "accepted" as const, at: args.acceptedAt },
    { outcome: "replied" as const, at: args.repliedAt },
    { outcome: "met" as const, at: args.metAt },
    { outcome: "useful" as const, at: args.usefulAt },
    { outcome: "not_useful" as const, at: args.notUsefulAt },
  ].filter((entry) => entry.at);

  if (candidates.length === 0) {
    return null;
  }

  candidates.sort((left, right) => compareNullableIso(right.at ?? null, left.at ?? null));
  return candidates[0]?.outcome ?? null;
}

export function mapFounderHistoryProjectionsByPortalId(
  projections: readonly FounderHistoryProjection[],
) {
  return new Map(
    projections.map((projection) => [projection.portalId, projection] as const),
  );
}
