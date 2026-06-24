import type { FounderCampaignDeliveryRecord } from "@/lib/accelerator/notifications/founder-campaign-deliveries";
import type { FounderNotificationCampaignRecord } from "@/lib/accelerator/notifications/founder-campaign-records";
import type { PortfolioStoredState } from "@/lib/accelerator/portfolio/provenance";
import type { AcceleratorPublishedSnapshot } from "@/lib/accelerator/published-snapshot";
import type {
  TenantControllerInsight,
  TenantControllerRecommendation,
  TenantFounderMatchEdge,
  TenantPortfolioIndex,
  TenantPortfolioIndexRecord,
  TenantPortfolioIndexTenant,
} from "@/lib/accelerator/tenant-controller/schema";
import type {
  AnalyticsHealthMetricDefinition,
  AnalyticsHealthSnapshotMetrics,
  FounderProfileHealthScore,
  PortalCompletionThreshold,
  StrongNetworkingProfileThreshold,
  TenantCohortHealthScore,
} from "@/lib/accelerator/analytics-health/metric-types";
export type {
  AnalyticsHealthMetricDefinition,
  AnalyticsHealthMetricKey,
  AnalyticsHealthMetricProgram,
  AnalyticsHealthSnapshotMetrics,
  CampaignPerformanceMetrics,
  FounderProfileHealthScore,
  LifecycleMetrics,
  MatchAndSearchMetrics,
  PortalCompletionThreshold,
  PortalHealthMetrics,
  ProfileFreshnessMetrics,
  ProposalFunnelMetrics,
  StrongNetworkingProfileThreshold,
  TenantCohortHealthScore,
} from "@/lib/accelerator/analytics-health/metric-types";

export type AnalyticsHealthEventRow = {
  portalId: string;
  eventType: string;
  payload: Record<string, unknown>;
  createdAt: string | null;
  actorId?: string | null;
  actorType?: string | null;
};

export type AnalyticsHealthPortalStateRecord = {
  portalId: string;
  portalSlug: string;
  portalName: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  record: TenantPortfolioIndexRecord;
  snapshot: AcceleratorPublishedSnapshot | null;
  portfolioState: PortfolioStoredState | null;
};

export type FounderProfileLifecycleSnapshot = {
  intakeAt: string | null;
  portalReadyAt: string | null;
  firstMeaningfulUpdateAt: string | null;
  lastMeaningfulUpdateAt: string | null;
  strongProfileReachedAt: string | null;
};

export type FounderProfileAnalyticsSnapshot = {
  portalId: string;
  portalSlug: string;
  founderName: string | null;
  startupName: string;
  readinessScore: number | null;
  readinessLabel: string | null;
  averageWidgetCompleteness: number | null;
  signalCategoryCount: number;
  topMatchScore: number | null;
  topMatchConfidence: number | null;
  daysSinceMeaningfulProfileUpdate: number | null;
  intakeOnly: boolean;
  lowSignal: boolean;
  stale: boolean;
  completionQualified: boolean;
  strongNetworkingProfile: boolean;
  lifecycle: FounderProfileLifecycleSnapshot;
  healthScore: FounderProfileHealthScore;
};

export type AnalyticsHealthDataFreshness = {
  indexGeneratedAt: string | null;
  capabilityGeneratedAt: string | null;
  latestEventAt: string | null;
  latestDeliveryAt: string | null;
};

export type AnalyticsHealthSnapshot = {
  definitionVersion: string;
  tenant: TenantPortfolioIndexTenant;
  generatedAt: string;
  thresholds: {
    portalCompletion: PortalCompletionThreshold;
    strongNetworkingProfile: StrongNetworkingProfileThreshold;
  };
  dataFreshness: AnalyticsHealthDataFreshness;
  metricDefinitions: readonly AnalyticsHealthMetricDefinition[];
  metrics: AnalyticsHealthSnapshotMetrics;
  tenantHealthScore: TenantCohortHealthScore;
  founderProfiles: readonly FounderProfileAnalyticsSnapshot[];
};

export type AnalyticsHealthBuildInput = {
  index: TenantPortfolioIndex;
  portalStates: readonly AnalyticsHealthPortalStateRecord[];
  events: readonly AnalyticsHealthEventRow[];
  deliveries: readonly FounderCampaignDeliveryRecord[];
  campaigns?: readonly FounderNotificationCampaignRecord[];
  matchEdges: readonly TenantFounderMatchEdge[];
  insights: readonly TenantControllerInsight[];
  recommendations: readonly TenantControllerRecommendation[];
  capabilityGeneratedAt?: string | null;
  generatedAt?: string | null;
};

export type AnalyticsHealthDashboardSummary = {
  tenantId: string;
  tenantName: string;
  generatedAt: string;
  cohortHealthScore: number;
  completedPortalCount: number;
  networkReadyCount: number;
  staleProfileCount: number;
  lowSignalProfileCount: number;
  proposalConfirmRate: number;
  campaignResponseRate: number | null;
  medianTimeToStrongProfileHours: number | null;
};
