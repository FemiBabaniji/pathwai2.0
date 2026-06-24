export type AnalyticsHealthMetricProgram =
  | "portal_health"
  | "proposal_funnel"
  | "profile_freshness"
  | "match_and_search"
  | "campaign_performance"
  | "lifecycle";

export type AnalyticsHealthMetricKey =
  | "portalCompletionRate"
  | "networkReadyRate"
  | "averageReadinessScore"
  | "averageWidgetCompleteness"
  | "lowConfidenceProfileRate"
  | "profileFreshnessRate"
  | "proposalCreatedCount"
  | "proposalConfirmRate"
  | "proposalRejectRate"
  | "proposalRevertRate"
  | "proposalEditBeforeConfirmRate"
  | "medianTimeToProposalDecisionMinutes"
  | "staleProfileRate"
  | "intakeOnlyProfileRate"
  | "lowSignalProfileRate"
  | "medianDaysSinceMeaningfulProfileUpdate"
  | "searchQueryCount"
  | "searchUsageRate"
  | "matchViewRate"
  | "introRecommendationCount"
  | "introActionRate"
  | "lowConfidenceMatchRate"
  | "zeroMatchProfileRate"
  | "campaignSendCount"
  | "deliverySuccessRate"
  | "suppressionRate"
  | "failureRate"
  | "campaignResponseRate"
  | "updateAfterCampaignRate"
  | "medianTimeFromIntakeToPortalReadyHours"
  | "medianTimeFromIntakeToStrongNetworkingProfileHours"
  | "medianTimeFromPortalReadyToFirstMeaningfulUpdateHours";

export type AnalyticsHealthMetricDefinition = {
  key: AnalyticsHealthMetricKey;
  program: AnalyticsHealthMetricProgram;
  label: string;
  description: string;
  formula: string;
  eventSources: readonly string[];
  projectionSources: readonly string[];
  notes?: readonly string[];
};

export type PortalCompletionThreshold = {
  version: string;
  minimumReadinessScore: number;
  minimumAverageWidgetCompleteness: number;
  minimumSignalCategories: number;
};

export type StrongNetworkingProfileThreshold = {
  version: string;
  minimumReadinessScore: number;
  minimumAverageWidgetCompleteness: number;
  minimumSignalCategories: number;
  maximumStaleDays: number;
  requiresPostIntakeRefinement: boolean;
};

export type PortalHealthMetrics = {
  portalCompletionRate: number;
  networkReadyRate: number;
  averageReadinessScore: number | null;
  averageWidgetCompleteness: number | null;
  lowConfidenceProfileRate: number;
  profileFreshnessRate: number;
};

export type ProposalFunnelMetrics = {
  proposalCreatedCount: number;
  proposalConfirmRate: number;
  proposalRejectRate: number;
  proposalRevertRate: number;
  proposalEditBeforeConfirmRate: number;
  medianTimeToProposalDecisionMinutes: number | null;
};

export type ProfileFreshnessMetrics = {
  staleProfileRate: number;
  intakeOnlyProfileRate: number;
  lowSignalProfileRate: number;
  medianDaysSinceMeaningfulProfileUpdate: number | null;
};

export type MatchAndSearchMetrics = {
  searchQueryCount: number;
  searchUsageRate: number;
  matchViewRate: number;
  introRecommendationCount: number;
  introActionRate: number | null;
  lowConfidenceMatchRate: number;
  zeroMatchProfileRate: number;
};

export type CampaignPerformanceMetrics = {
  campaignSendCount: number;
  deliverySuccessRate: number | null;
  suppressionRate: number | null;
  failureRate: number | null;
  campaignResponseRate: number | null;
  updateAfterCampaignRate: number | null;
};

export type LifecycleMetrics = {
  medianTimeFromIntakeToPortalReadyHours: number | null;
  medianTimeFromIntakeToStrongNetworkingProfileHours: number | null;
  medianTimeFromPortalReadyToFirstMeaningfulUpdateHours: number | null;
};

export type FounderProfileHealthScore = {
  overall: number;
  completeness: number;
  freshness: number;
  confidence: number;
  discoverability: number;
  matchability: number;
};

export type TenantCohortHealthScore = {
  overall: number;
  completion: number;
  freshness: number;
  proposalFlow: number;
  discoveryHealth: number;
  campaignEffectiveness: number;
};

export type AnalyticsHealthSnapshotMetrics = {
  portalHealth: PortalHealthMetrics;
  proposalFunnel: ProposalFunnelMetrics;
  profileFreshness: ProfileFreshnessMetrics;
  matchAndSearch: MatchAndSearchMetrics;
  campaignPerformance: CampaignPerformanceMetrics;
  lifecycle: LifecycleMetrics;
};
