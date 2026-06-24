import { describe, expect, it } from "vitest";
import { buildTenantRolloutHealthSummary } from "@/lib/accelerator/rollout-experiments";
import type { AnalyticsHealthSnapshot } from "@/lib/accelerator/analytics-health/schema";
import type { TenantRolloutEvaluation } from "@/lib/accelerator/rollout-experiments";

const snapshot: AnalyticsHealthSnapshot = {
  definitionVersion: "v1",
  tenant: {
    id: "tenant-1",
    slug: "tenant-one",
    name: "Tenant One",
    hostname: null,
  },
  generatedAt: "2026-04-30T12:00:00.000Z",
  thresholds: {
    portalCompletion: {
      version: "v1",
      minimumReadinessScore: 60,
      minimumAverageWidgetCompleteness: 60,
      minimumSignalCategories: 3,
    },
    strongNetworkingProfile: {
      version: "v1",
      minimumReadinessScore: 70,
      minimumAverageWidgetCompleteness: 70,
      minimumSignalCategories: 4,
      maximumStaleDays: 30,
      requiresPostIntakeRefinement: true,
    },
  },
  dataFreshness: {
    indexGeneratedAt: "2026-04-30T12:00:00.000Z",
    capabilityGeneratedAt: "2026-04-30T12:00:00.000Z",
    latestEventAt: "2026-04-30T12:00:00.000Z",
    latestDeliveryAt: "2026-04-30T12:00:00.000Z",
  },
  metricDefinitions: [],
  metrics: {
    portalHealth: {
      portalCompletionRate: 68,
      networkReadyRate: 57,
      averageReadinessScore: 72,
      averageWidgetCompleteness: 70,
      lowConfidenceProfileRate: 15,
      profileFreshnessRate: 61,
    },
    proposalFunnel: {
      proposalCreatedCount: 18,
      proposalConfirmRate: 49,
      proposalRejectRate: 21,
      proposalRevertRate: 6,
      proposalEditBeforeConfirmRate: 18,
      medianTimeToProposalDecisionMinutes: 90,
    },
    profileFreshness: {
      staleProfileRate: 22,
      intakeOnlyProfileRate: 14,
      lowSignalProfileRate: 19,
      medianDaysSinceMeaningfulProfileUpdate: 11,
    },
    matchAndSearch: {
      searchQueryCount: 42,
      searchUsageRate: 24,
      matchViewRate: 31,
      introRecommendationCount: 16,
      introActionRate: 12,
      lowConfidenceMatchRate: 18,
      zeroMatchProfileRate: 14,
    },
    campaignPerformance: {
      campaignSendCount: 24,
      deliverySuccessRate: 92,
      suppressionRate: 3,
      failureRate: 2,
      campaignResponseRate: 23,
      updateAfterCampaignRate: 19,
    },
    lifecycle: {
      medianTimeFromIntakeToPortalReadyHours: 16,
      medianTimeFromIntakeToStrongNetworkingProfileHours: 120,
      medianTimeFromPortalReadyToFirstMeaningfulUpdateHours: 36,
    },
  },
  tenantHealthScore: {
    overall: 79,
    completion: 76,
    freshness: 78,
    proposalFlow: 80,
    discoveryHealth: 81,
    campaignEffectiveness: 77,
  },
  founderProfiles: [],
};

const rollout: TenantRolloutEvaluation = {
  tenantId: "tenant-1",
  rolloutState: "pilot",
  updatedAt: null,
  features: {
    founder_context_agent: { key: "founder_context_agent", enabled: true, rolloutState: "pilot", source: "default", reason: "" },
    founder_ai_search: { key: "founder_ai_search", enabled: true, rolloutState: "pilot", source: "default", reason: "" },
    founder_intro_recommendations: { key: "founder_intro_recommendations", enabled: true, rolloutState: "pilot", source: "default", reason: "" },
    mentor_matching: { key: "mentor_matching", enabled: false, rolloutState: "pilot", source: "default", reason: "" },
    operator_recommendation_panel: { key: "operator_recommendation_panel", enabled: true, rolloutState: "pilot", source: "default", reason: "" },
    proposal_review_v2: { key: "proposal_review_v2", enabled: true, rolloutState: "pilot", source: "default", reason: "" },
    network_health_dashboard: { key: "network_health_dashboard", enabled: true, rolloutState: "pilot", source: "default", reason: "" },
  },
  experimentControls: [
    {
      key: "context_refresh_prompt",
      status: "running",
      variantKeys: [],
      note: null,
      startedAt: "2026-04-30T12:00:00.000Z",
    },
  ],
};

describe("accelerator rollout health", () => {
  it("links active rollout controls to analytics health summaries", () => {
    const summary = buildTenantRolloutHealthSummary({
      snapshot,
      rollout,
    });

    expect(summary.features.find((feature) => feature.key === "founder_context_agent")?.primaryMetric.status).toBe("healthy");
    expect(summary.experiments[0]?.status).toBe("running");
    expect(summary.experiments[0]?.primaryMetric.key).toBe("proposalConfirmRate");
  });
});
