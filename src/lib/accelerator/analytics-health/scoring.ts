import type {
  CampaignPerformanceMetrics,
  FounderProfileAnalyticsSnapshot,
  FounderProfileHealthScore,
  MatchAndSearchMetrics,
  PortalHealthMetrics,
  ProfileFreshnessMetrics,
  ProposalFunnelMetrics,
  TenantCohortHealthScore,
} from "./schema";
import { clamp, roundTo, weightedAverage } from "./utils";

function scoreFreshness(daysSinceMeaningfulUpdate: number | null) {
  if (daysSinceMeaningfulUpdate === null) return 20;
  if (daysSinceMeaningfulUpdate <= 14) return 100;
  if (daysSinceMeaningfulUpdate <= 45) return roundTo(100 - ((daysSinceMeaningfulUpdate - 14) / 31) * 25, 2);
  if (daysSinceMeaningfulUpdate <= 120) return roundTo(75 - ((daysSinceMeaningfulUpdate - 45) / 75) * 35, 2);
  if (daysSinceMeaningfulUpdate <= 240) return roundTo(40 - ((daysSinceMeaningfulUpdate - 120) / 120) * 25, 2);
  return 10;
}

function scoreDuration(duration: number | null, fastHours: number, slowHours: number) {
  if (duration === null) return null;
  if (duration <= fastHours) return 100;
  if (duration >= slowHours) return 0;
  return roundTo(100 - ((duration - fastHours) / (slowHours - fastHours)) * 100, 2);
}

function neutralIfNull(value: number | null, neutral = 50) {
  return value ?? neutral;
}

export function buildFounderProfileHealthScore(profile: Omit<FounderProfileAnalyticsSnapshot, "healthScore">) : FounderProfileHealthScore {
  const completeness = clamp(roundTo(weightedAverage([
    [profile.readinessScore, 0.6],
    [profile.averageWidgetCompleteness === null ? null : profile.averageWidgetCompleteness * 100, 0.4],
  ]) ?? 0, 2), 0, 100);
  const freshness = clamp(scoreFreshness(profile.daysSinceMeaningfulProfileUpdate), 0, 100);
  const signalCoverageScore = clamp((profile.signalCategoryCount / 5) * 100, 0, 100);
  const confidence = clamp(roundTo(weightedAverage([
    [signalCoverageScore, 0.5],
    [profile.intakeOnly ? 40 : 95, 0.25],
    [profile.lowSignal ? 30 : 90, 0.25],
  ]) ?? 0, 2), 0, 100);
  const discoverability = clamp(roundTo(weightedAverage([
    [signalCoverageScore, 0.45],
    [profile.intakeOnly ? 35 : 90, 0.2],
    [profile.averageWidgetCompleteness === null ? null : profile.averageWidgetCompleteness * 100, 0.35],
  ]) ?? 0, 2), 0, 100);
  const matchability = clamp(roundTo(weightedAverage([
    [profile.topMatchConfidence === null ? null : profile.topMatchConfidence * 100, 0.55],
    [profile.topMatchConfidence === null && profile.topMatchScore !== null ? Math.min(profile.topMatchScore / 8, 1) * 100 : null, 0.55],
    [discoverability, 0.2],
    [completeness, 0.25],
  ]) ?? 25, 2), 0, 100);
  const overall = clamp(roundTo(weightedAverage([
    [completeness, 0.25],
    [freshness, 0.2],
    [confidence, 0.2],
    [discoverability, 0.2],
    [matchability, 0.15],
  ]) ?? 0, 2), 0, 100);

  return {
    overall,
    completeness,
    freshness,
    confidence,
    discoverability,
    matchability,
  };
}

export function buildTenantCohortHealthScore(args: {
  portalHealth: PortalHealthMetrics;
  proposalFunnel: ProposalFunnelMetrics;
  profileFreshness: ProfileFreshnessMetrics;
  matchAndSearch: MatchAndSearchMetrics;
  campaignPerformance: CampaignPerformanceMetrics;
  lifecycleStrongProfileHours: number | null;
}) : TenantCohortHealthScore {
  const completion = roundTo(weightedAverage([
    [args.portalHealth.portalCompletionRate * 100, 0.45],
    [args.portalHealth.networkReadyRate * 100, 0.55],
  ]) ?? 0, 2);
  const freshness = roundTo(weightedAverage([
    [(1 - args.profileFreshness.staleProfileRate) * 100, 0.55],
    [(1 - args.profileFreshness.intakeOnlyProfileRate) * 100, 0.2],
    [(1 - args.profileFreshness.lowSignalProfileRate) * 100, 0.25],
  ]) ?? 0, 2);
  const proposalFlow = roundTo(weightedAverage([
    [args.proposalFunnel.proposalConfirmRate * 100, 0.55],
    [scoreDuration(args.proposalFunnel.medianTimeToProposalDecisionMinutes, 60, 60 * 24 * 14), 0.3],
    [args.proposalFunnel.proposalEditBeforeConfirmRate * 100, 0.15],
  ]) ?? 50, 2);
  const discoveryHealth = roundTo(weightedAverage([
    [(1 - args.matchAndSearch.lowConfidenceMatchRate) * 100, 0.3],
    [(1 - args.matchAndSearch.zeroMatchProfileRate) * 100, 0.35],
    [args.matchAndSearch.searchUsageRate * 100, 0.15],
    [neutralIfNull(args.matchAndSearch.introActionRate === null ? null : args.matchAndSearch.introActionRate * 100, 50), 0.2],
  ]) ?? 0, 2);
  const campaignEffectiveness = roundTo(weightedAverage([
    [neutralIfNull(args.campaignPerformance.deliverySuccessRate === null ? null : args.campaignPerformance.deliverySuccessRate * 100, 50), 0.45],
    [neutralIfNull(args.campaignPerformance.campaignResponseRate === null ? null : args.campaignPerformance.campaignResponseRate * 100, 50), 0.25],
    [neutralIfNull(args.campaignPerformance.updateAfterCampaignRate === null ? null : args.campaignPerformance.updateAfterCampaignRate * 100, 50), 0.3],
  ]) ?? 50, 2);
  const overall = roundTo(weightedAverage([
    [completion, 0.25],
    [freshness, 0.2],
    [proposalFlow, 0.15],
    [discoveryHealth, 0.2],
    [campaignEffectiveness, 0.2],
    [scoreDuration(args.lifecycleStrongProfileHours, 24 * 2, 24 * 45), 0.1],
  ]) ?? 0, 2);

  return {
    overall,
    completion: clamp(completion, 0, 100),
    freshness: clamp(freshness, 0, 100),
    proposalFlow: clamp(proposalFlow, 0, 100),
    discoveryHealth: clamp(discoveryHealth, 0, 100),
    campaignEffectiveness: clamp(campaignEffectiveness, 0, 100),
  };
}

