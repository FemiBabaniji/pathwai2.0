import {
  clampTenantCapabilityScore,
  normalizeTenantCapabilitySignalValues,
  readTenantCapabilityDateValue,
} from "./capability-helpers";
import type {
  TenantMentorProfile,
  TenantPortfolioIndexFieldKey,
  TenantPortfolioIndexRecord,
} from "./schema";

const RECENT_MENTOR_MATCH_SIGNAL_DAYS = 7;
export const FOUNDER_NEED_FIELD_KEYS: readonly TenantPortfolioIndexFieldKey[] = [
  "supportAreas",
  "mentorExpertise",
  "growthAreas",
  "goals",
] as const;

export function readFounderNeedSignals(record: TenantPortfolioIndexRecord) {
  return normalizeTenantCapabilitySignalValues([
    ...record.supportAreas,
    ...record.growthAreas,
    ...record.mentorExpertise,
    ...record.goals,
  ]);
}

export function readMentorStrengthSignals(mentor: TenantMentorProfile) {
  return normalizeTenantCapabilitySignalValues([
    ...mentor.expertise,
    ...mentor.strengths,
    ...mentor.topics,
  ]);
}

export function readNormalizedStage(record: TenantPortfolioIndexRecord) {
  return record.stage?.trim().toLowerCase() ?? "";
}

export function wasFieldGroupUpdatedRecently(args: {
  record: TenantPortfolioIndexRecord;
  fieldKeys: readonly TenantPortfolioIndexFieldKey[];
  referenceAt: string | null;
  maxAgeDays?: number;
}) {
  const referenceTimestamp = readTenantCapabilityDateValue(args.referenceAt);
  if (!referenceTimestamp) return false;

  const latestFieldTimestamp = Math.max(
    ...args.fieldKeys.map((fieldKey) => (
      readTenantCapabilityDateValue(args.record.fieldSources?.[fieldKey]?.updatedAt ?? null)
    )),
    0,
  );
  if (!latestFieldTimestamp) return false;

  const ageDays = (referenceTimestamp - latestFieldTimestamp) / (24 * 60 * 60 * 1000);
  return ageDays >= 0 && ageDays <= (args.maxAgeDays ?? RECENT_MENTOR_MATCH_SIGNAL_DAYS);
}

function roundConfidence(value: number) {
  return Math.round(value * 100) / 100;
}

export function buildMentorMatchConfidence(args: {
  score: number;
  matchedSignalCount: number;
  freshnessWeight: number;
  stageFit: boolean;
  lowSignal: boolean;
  availability: TenantMentorProfile["availability"];
}) {
  const confidence = clampTenantCapabilityScore(
    0.3
      + Math.min(args.score / 22, 0.38)
      + Math.min(args.matchedSignalCount, 5) * 0.035
      + (args.stageFit ? 0.04 : 0)
      + (args.freshnessWeight > 0 ? 0.03 : args.freshnessWeight < 0 ? -0.05 : 0)
      + (args.availability === "available" ? 0.05 : args.availability === "limited" ? 0.01 : -0.08)
      - (args.lowSignal ? 0.12 : 0),
    0.12,
    0.98,
  );

  return roundConfidence(confidence);
}
