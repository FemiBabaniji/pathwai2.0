import {
  FOUNDER_HISTORY_TRACKED_FIELDS,
  type FounderHistoryProjection,
} from "@/lib/accelerator/founder-history";
import type {
  TenantPortfolioIndexFieldKey,
  TenantPortfolioIndexRecord,
} from "./schema";
import {
  clampTenantCapabilityScore,
  isLowSignalTenantPortfolioIndexRecord,
  normalizeTenantCapabilitySignalValues,
  readTenantCapabilityDateValue,
  readTenantCapabilityFreshnessWeight,
} from "./capability-helpers";

const RECENT_MATCH_SIGNAL_DAYS = 7;
const FOUNDER_NEED_FIELD_KEYS: readonly TenantPortfolioIndexFieldKey[] = [
  "supportAreas",
  "mentorExpertise",
  "growthAreas",
  "goals",
] as const;
const NETWORKING_INTENT_FIELD_KEYS: readonly TenantPortfolioIndexFieldKey[] = [
  "openTo",
] as const;

function readNormalizedStage(record: TenantPortfolioIndexRecord) {
  return record.stage?.trim().toLowerCase() ?? "";
}

function readNormalizedLocation(record: TenantPortfolioIndexRecord) {
  return record.founderLocation?.trim().toLowerCase() ?? "";
}

function readFounderNeedSignals(record: TenantPortfolioIndexRecord) {
  return normalizeTenantCapabilitySignalValues([
    ...record.supportAreas,
    ...record.growthAreas,
    ...record.mentorExpertise,
    ...record.goals,
  ]);
}

function readFounderStrengthSignals(record: TenantPortfolioIndexRecord) {
  return normalizeTenantCapabilitySignalValues([
    ...record.expertiseOffered,
    ...record.strengths,
    ...record.peerTopics,
  ]);
}

function wasFieldGroupUpdatedRecently(args: {
  record: TenantPortfolioIndexRecord;
  fieldKeys: readonly TenantPortfolioIndexFieldKey[];
  referenceAt: string | null;
  maxAgeDays?: number;
  founderHistory?: FounderHistoryProjection | null;
}) {
  const referenceTimestamp = readTenantCapabilityDateValue(args.referenceAt);
  if (!referenceTimestamp) return false;

  const latestFieldTimestamp = Math.max(
    ...args.fieldKeys.map((fieldKey) => (
      readTenantCapabilityDateValue(
        args.founderHistory
          && (FOUNDER_HISTORY_TRACKED_FIELDS as readonly string[]).includes(fieldKey)
          ? args.founderHistory.fieldRecency[fieldKey as keyof FounderHistoryProjection["fieldRecency"]]?.updatedAt ?? args.record.fieldSources?.[fieldKey]?.updatedAt ?? null
          : args.record.fieldSources?.[fieldKey]?.updatedAt ?? null,
      )
    )),
    0,
  );
  if (!latestFieldTimestamp) return false;

  const ageDays = (referenceTimestamp - latestFieldTimestamp) / (24 * 60 * 60 * 1000);
  return ageDays >= 0 && ageDays <= (args.maxAgeDays ?? RECENT_MATCH_SIGNAL_DAYS);
}

function roundConfidence(value: number) {
  return Math.round(value * 100) / 100;
}

export function buildFounderMatchConfidence(args: {
  score: number;
  matchedSignalCount: number;
  complementarySignals: number;
  industrySignals: number;
  freshnessWeight: number;
  stageMatch: boolean;
  locationMatch: boolean;
  lowSignal: boolean;
  sourceSignalCategoryCount: number;
  targetSignalCategoryCount: number;
}) {
  const averageSignalCategoryCount = (
    args.sourceSignalCategoryCount + args.targetSignalCategoryCount
  ) / 2;
  const richProfileIndustryAnchorBonus = (
    args.industrySignals > 0
    && args.complementarySignals === 0
    && args.matchedSignalCount <= 2
    && args.score <= 6
    && args.freshnessWeight >= 0
    && !args.lowSignal
    && Math.min(args.sourceSignalCategoryCount, args.targetSignalCategoryCount) >= 7
    && averageSignalCategoryCount >= 8
  ) ? 0.16 : 0;
  const confidence = clampTenantCapabilityScore(
    0.28
      + Math.min(args.score / 24, 0.38)
      + Math.min(args.matchedSignalCount, 6) * 0.035
      + Math.min(args.complementarySignals, 2) * 0.08
      + (args.stageMatch ? 0.03 : 0)
      + (args.locationMatch ? 0.02 : 0)
      + (args.freshnessWeight > 0 ? 0.04 : args.freshnessWeight < 0 ? -0.06 : 0)
      + richProfileIndustryAnchorBonus
      - (args.lowSignal ? 0.14 : 0),
    0.12,
    0.98,
  );

  return roundConfidence(confidence);
}

export function buildFounderMatchRecordSignals(args: {
  source: TenantPortfolioIndexRecord;
  target: TenantPortfolioIndexRecord;
  generatedAt: string | null;
  founderHistoryByPortalId?: ReadonlyMap<string, FounderHistoryProjection>;
}) {
  const industries = intersectTenantCapabilitySignalValues(
    args.source.industries,
    args.target.industries,
  );
  const supportAreas = intersectTenantCapabilitySignalValues(
    args.source.supportAreas,
    args.target.supportAreas,
  );
  const openTo = intersectTenantCapabilitySignalValues(
    args.source.openTo,
    args.target.openTo,
  );
  const complementarySignals = intersectTenantCapabilitySignalValues(
    readFounderNeedSignals(args.source),
    readFounderStrengthSignals(args.target),
  );
  const reciprocalSignals = intersectTenantCapabilitySignalValues(
    readFounderNeedSignals(args.target),
    readFounderStrengthSignals(args.source),
  );
  const sourceStage = readNormalizedStage(args.source);
  const targetStage = readNormalizedStage(args.target);
  const sourceLocation = readNormalizedLocation(args.source);
  const targetLocation = readNormalizedLocation(args.target);
  const stageMatch = Boolean(sourceStage && targetStage && sourceStage === targetStage);
  const locationMatch = Boolean(sourceLocation && targetLocation && sourceLocation === targetLocation);
  const freshnessWeight = readTenantCapabilityFreshnessWeight({
    updatedAt: args.target.updatedAt,
    referenceAt: args.generatedAt ?? args.source.updatedAt ?? args.target.updatedAt,
  });
  const readinessBoost = (
    typeof args.source.readinessScore === "number"
    && typeof args.target.readinessScore === "number"
    && args.source.readinessScore >= 70
    && args.target.readinessScore >= 70
  ) ? 1 : 0;
  const lowSignalPenalty = isLowSignalTenantPortfolioIndexRecord(args.target) ? 2 : 0;
  const sourceFounderHistory = args.founderHistoryByPortalId?.get(args.source.portalId) ?? null;
  const referenceAt = args.generatedAt ?? args.source.updatedAt ?? args.target.updatedAt;
  const founderNeedsRecentlyUpdated = wasFieldGroupUpdatedRecently({
    record: args.source,
    fieldKeys: FOUNDER_NEED_FIELD_KEYS,
    referenceAt,
    founderHistory: sourceFounderHistory,
  });
  const networkingIntentRecentlyUpdated = wasFieldGroupUpdatedRecently({
    record: args.source,
    fieldKeys: NETWORKING_INTENT_FIELD_KEYS,
    referenceAt,
    founderHistory: sourceFounderHistory,
  });
  const feedbackPenalty = readFeedbackPenalty({
    sourceHistory: sourceFounderHistory,
    targetPortalId: args.target.portalId,
  });

  return {
    complementarySignals,
    feedbackPenalty,
    founderNeedsRecentlyUpdated,
    freshnessWeight,
    industries,
    locationMatch,
    lowSignalPenalty,
    networkingIntentRecentlyUpdated,
    openTo,
    readinessBoost,
    reciprocalSignals,
    sourceLocation,
    sourceStage,
    stageMatch,
    supportAreas,
  };
}

function readFeedbackPenalty(args: {
  sourceHistory?: FounderHistoryProjection | null;
  targetPortalId: string;
}) {
  const feedback = args.sourceHistory?.matchFeedback.find((entry) => entry.targetPortalId === args.targetPortalId) ?? null;
  if (!feedback) return 0;
  if (feedback.notUsefulAt) return 5;
  if (feedback.usefulAt || feedback.metAt) return 2;
  if (feedback.repliedAt || feedback.acceptedAt) return 1;
  return 0;
}

function intersectTenantCapabilitySignalValues(
  left: readonly string[],
  right: readonly string[],
) {
  const rightValues = new Set(normalizeTenantCapabilitySignalValues(right));
  return normalizeTenantCapabilitySignalValues(left).filter((value) => rightValues.has(value));
}
