import type { FounderCampaignDeliveryRecord } from "@/lib/accelerator/notifications/founder-campaign-deliveries";
import type { FounderNotificationCampaignRecord } from "@/lib/accelerator/notifications/founder-campaign-records";
import type {
  AnalyticsHealthBuildInput,
  AnalyticsHealthDataFreshness,
  AnalyticsHealthEventRow,
  AnalyticsHealthPortalStateRecord,
  AnalyticsHealthSnapshot,
} from "./schema";
import {
  ANALYTICS_HEALTH_DEFINITION_VERSION,
  PORTAL_COMPLETION_THRESHOLD_V1,
  STRONG_NETWORKING_PROFILE_THRESHOLD_V1,
  analyticsHealthMetricDefinitions,
} from "./metric-definitions";
import { buildCampaignPerformanceMetrics } from "./campaign-metrics";
import { buildLifecycleMetrics } from "./lifecycle-metrics";
import { buildMatchAndSearchMetrics } from "./match-metrics";
import {
  buildFounderProfileAnalyticsSnapshots,
  buildPortalHealthMetrics,
  buildProfileFreshnessMetrics,
} from "./portfolio-health";
import { buildProposalFunnelMetrics } from "./proposal-metrics";
import { buildTenantCohortHealthScore } from "./scoring";
import { readDateMs } from "./utils";

function readLatestAt(values: ReadonlyArray<string | null | undefined>) {
  return values
    .filter((value): value is string => Boolean(value))
    .sort((left, right) => (readDateMs(right) ?? 0) - (readDateMs(left) ?? 0))[0] ?? null;
}

export function buildAnalyticsHealthDataFreshness(args: {
  indexGeneratedAt: string | null;
  capabilityGeneratedAt?: string | null;
  events: readonly AnalyticsHealthEventRow[];
  deliveries: readonly FounderCampaignDeliveryRecord[];
}) : AnalyticsHealthDataFreshness {
  return {
    indexGeneratedAt: args.indexGeneratedAt,
    capabilityGeneratedAt: args.capabilityGeneratedAt ?? null,
    latestEventAt: readLatestAt(args.events.map((event) => event.createdAt)),
    latestDeliveryAt: readLatestAt(args.deliveries.map((delivery) => delivery.processedAt ?? delivery.sentAt ?? delivery.scheduledFor)),
  };
}

export function buildAnalyticsHealthSnapshot(args: AnalyticsHealthBuildInput) : AnalyticsHealthSnapshot {
  const generatedAt = args.generatedAt ?? new Date().toISOString();
  const founderProfiles = buildFounderProfileAnalyticsSnapshots({
    portalStates: args.portalStates,
    events: args.events,
    matchEdges: args.matchEdges,
    generatedAt,
  });
  const portalHealth = buildPortalHealthMetrics(founderProfiles);
  const profileFreshness = buildProfileFreshnessMetrics(founderProfiles);
  const proposalFunnel = buildProposalFunnelMetrics(args.events);
  const matchAndSearch = buildMatchAndSearchMetrics({
    index: args.index,
    events: args.events,
    matchEdges: args.matchEdges,
    recommendations: args.recommendations,
  });
  const campaignPerformance = buildCampaignPerformanceMetrics({
    deliveries: args.deliveries,
    events: args.events,
    generatedAt,
  });
  const lifecycle = buildLifecycleMetrics(founderProfiles);
  const tenantHealthScore = buildTenantCohortHealthScore({
    portalHealth,
    proposalFunnel,
    profileFreshness,
    matchAndSearch,
    campaignPerformance,
    lifecycleStrongProfileHours: lifecycle.medianTimeFromIntakeToStrongNetworkingProfileHours,
  });

  return {
    definitionVersion: ANALYTICS_HEALTH_DEFINITION_VERSION,
    tenant: args.index.tenant,
    generatedAt,
    thresholds: {
      portalCompletion: PORTAL_COMPLETION_THRESHOLD_V1,
      strongNetworkingProfile: STRONG_NETWORKING_PROFILE_THRESHOLD_V1,
    },
    dataFreshness: buildAnalyticsHealthDataFreshness({
      indexGeneratedAt: args.index.generatedAt,
      capabilityGeneratedAt: args.capabilityGeneratedAt ?? null,
      events: args.events,
      deliveries: args.deliveries,
    }),
    metricDefinitions: analyticsHealthMetricDefinitions,
    metrics: {
      portalHealth,
      proposalFunnel,
      profileFreshness,
      matchAndSearch,
      campaignPerformance,
      lifecycle,
    },
    tenantHealthScore,
    founderProfiles,
  };
}

export function mapPortalStates(args: {
  portalStates: readonly AnalyticsHealthPortalStateRecord[];
}) {
  return new Map(args.portalStates.map((portal) => [portal.portalId, portal] as const));
}

export type AnalyticsHealthSnapshotContext = {
  portalStates: readonly AnalyticsHealthPortalStateRecord[];
  events: readonly AnalyticsHealthEventRow[];
  deliveries: readonly FounderCampaignDeliveryRecord[];
  campaigns: readonly FounderNotificationCampaignRecord[];
};

