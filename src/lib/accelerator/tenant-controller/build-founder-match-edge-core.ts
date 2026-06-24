import type { FounderHistoryProjection } from "@/lib/accelerator/founder-history";
import type {
  TenantFounderMatchEdge,
  TenantPortfolioIndexRecord,
} from "./schema";
import {
  countTenantPortfolioIndexRecordSignalCategories,
  humanizeTenantCapabilityValues,
} from "./capability-helpers";
import {
  buildFounderMatchConfidence,
  buildFounderMatchRecordSignals,
} from "./build-founder-match-edges-shared";

type FounderMatchEvidence = {
  reason: string;
  weight: number;
  matchedSignals: string[];
};

export function buildFounderMatchEdge(args: {
  source: TenantPortfolioIndexRecord;
  target: TenantPortfolioIndexRecord;
  generatedAt: string | null;
  founderHistoryByPortalId?: ReadonlyMap<string, FounderHistoryProjection>;
}) : TenantFounderMatchEdge | null {
  if (args.source.portalId === args.target.portalId || args.source.tenantId !== args.target.tenantId) {
    return null;
  }

  const signals = buildFounderMatchRecordSignals(args);
  const baseScore = (
    signals.industries.length * 4
    + signals.supportAreas.length * 3
    + signals.openTo.length * 2
    + signals.complementarySignals.length * 5
    + signals.reciprocalSignals.length * 2
    + (signals.stageMatch ? 2 : 0)
    + (signals.locationMatch ? 1 : 0)
  );
  if (baseScore <= 0) {
    return null;
  }

  const score = Math.max(0, (
    baseScore
    + signals.freshnessWeight
    + signals.readinessBoost
    + (signals.founderNeedsRecentlyUpdated && signals.complementarySignals.length > 0 ? 1 : 0)
    + (signals.networkingIntentRecentlyUpdated && signals.openTo.length > 0 ? 1 : 0)
    - signals.lowSignalPenalty
    - signals.feedbackPenalty
  ));
  if (score <= 0) {
    return null;
  }

  const evidence: FounderMatchEvidence[] = [];

  if (signals.founderNeedsRecentlyUpdated && signals.complementarySignals.length > 0) {
    evidence.push({
      weight: 7,
      reason: `Recent founder ask fit: ${humanizeTenantCapabilityValues(signals.complementarySignals).join(" / ")}`,
      matchedSignals: signals.complementarySignals.map((value) => `recent_ask:${value}`),
    });
  }

  if (signals.complementarySignals.length > 0) {
    evidence.push({
      weight: 6,
      reason: `Can help with ${humanizeTenantCapabilityValues(signals.complementarySignals).join(" / ")} right now`,
      matchedSignals: signals.complementarySignals.map((value) => `need_to_offer:${value}`),
    });
  }

  if (signals.industries.length > 0) {
    evidence.push({
      weight: 5,
      reason: `Shared industry fit: ${humanizeTenantCapabilityValues(signals.industries).join(" / ")}`,
      matchedSignals: signals.industries.map((value) => `industry:${value}`),
    });
  }

  if (signals.supportAreas.length > 0) {
    evidence.push({
      weight: 4,
      reason: `Common support areas: ${humanizeTenantCapabilityValues(signals.supportAreas).join(" / ")}`,
      matchedSignals: signals.supportAreas.map((value) => `support_area:${value}`),
    });
  }

  if (signals.openTo.length > 0) {
    evidence.push({
      weight: signals.networkingIntentRecentlyUpdated ? 4 : 3,
      reason: signals.networkingIntentRecentlyUpdated
        ? `Current intro goal: ${humanizeTenantCapabilityValues(signals.openTo).join(" / ")}`
        : `Aligned networking intent: ${humanizeTenantCapabilityValues(signals.openTo).join(" / ")}`,
      matchedSignals: signals.openTo.map((value) => `open_to:${value}`),
    });
  }

  if (signals.reciprocalSignals.length > 0) {
    evidence.push({
      weight: 3,
      reason: `Likely to value your ${humanizeTenantCapabilityValues(signals.reciprocalSignals).join(" / ")} experience too`,
      matchedSignals: signals.reciprocalSignals.map((value) => `reciprocal_value:${value}`),
    });
  }

  if (signals.stageMatch) {
    evidence.push({
      weight: 2,
      reason: "At a similar venture stage right now",
      matchedSignals: [`stage:${signals.sourceStage}`],
    });
  }

  if (signals.locationMatch) {
    evidence.push({
      weight: 1,
      reason: "Located in the same market",
      matchedSignals: [`location:${signals.sourceLocation}`],
    });
  }

  const reasons = [...evidence]
    .sort((left, right) => right.weight - left.weight || left.reason.localeCompare(right.reason))
    .slice(0, 3)
    .map((entry) => entry.reason);
  const matchedSignals = [...evidence]
    .flatMap((entry) => entry.matchedSignals)
    .filter((value, index, values) => values.indexOf(value) === index);
  const confidence = buildFounderMatchConfidence({
    score,
    matchedSignalCount: matchedSignals.length,
    complementarySignals: signals.complementarySignals.length,
    industrySignals: signals.industries.length,
    freshnessWeight: signals.freshnessWeight,
    stageMatch: signals.stageMatch,
    locationMatch: signals.locationMatch,
    lowSignal: signals.lowSignalPenalty > 0,
    sourceSignalCategoryCount: countTenantPortfolioIndexRecordSignalCategories(args.source),
    targetSignalCategoryCount: countTenantPortfolioIndexRecordSignalCategories(args.target),
  });

  return {
    tenantId: args.source.tenantId,
    sourcePortalId: args.source.portalId,
    targetPortalId: args.target.portalId,
    score,
    matchedSignals,
    reasons,
    generatedAt: args.generatedAt,
    inferenceMode: "rules",
    inferenceProvider: null,
    inferenceModel: null,
    confidence,
  };
}
