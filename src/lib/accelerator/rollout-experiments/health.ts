import type { AnalyticsHealthMetricKey, AnalyticsHealthSnapshot } from "@/lib/accelerator/analytics-health/schema";
import { NETWORKING_EXPERIMENT_DEFINITIONS, NETWORKING_EXPERIMENT_DEFINITIONS_BY_KEY } from "./experiments";
import { NETWORKING_FEATURE_INVENTORY } from "./feature-flags";
import type {
  RolloutMetricSummary,
  TenantRolloutEvaluation,
  TenantRolloutHealthSummary,
} from "./schema";

type MetricThreshold = {
  target: number;
  comparison: "at_least" | "at_most";
  warningDelta: number;
};

const FEATURE_PRIMARY_THRESHOLDS: Partial<Record<string, MetricThreshold>> = {
  proposalConfirmRate: { target: 45, comparison: "at_least", warningDelta: 10 },
  searchUsageRate: { target: 18, comparison: "at_least", warningDelta: 5 },
  matchViewRate: { target: 20, comparison: "at_least", warningDelta: 5 },
  networkReadyRate: { target: 55, comparison: "at_least", warningDelta: 10 },
};

const FEATURE_GUARDRAIL_THRESHOLDS: Partial<Record<string, MetricThreshold>> = {
  proposalRejectRate: { target: 45, comparison: "at_most", warningDelta: 10 },
  proposalRevertRate: { target: 12, comparison: "at_most", warningDelta: 4 },
  lowConfidenceMatchRate: { target: 45, comparison: "at_most", warningDelta: 10 },
  zeroMatchProfileRate: { target: 35, comparison: "at_most", warningDelta: 10 },
  staleProfileRate: { target: 35, comparison: "at_most", warningDelta: 10 },
  lowSignalProfileRate: { target: 35, comparison: "at_most", warningDelta: 10 },
  suppressionRate: { target: 8, comparison: "at_most", warningDelta: 3 },
  failureRate: { target: 8, comparison: "at_most", warningDelta: 3 },
  campaignResponseRate: { target: 20, comparison: "at_least", warningDelta: 5 },
  updateAfterCampaignRate: { target: 15, comparison: "at_least", warningDelta: 5 },
  portalCompletionRate: { target: 65, comparison: "at_least", warningDelta: 10 },
  medianTimeFromIntakeToStrongNetworkingProfileHours: { target: 336, comparison: "at_most", warningDelta: 48 },
};

function readMetricValue(snapshot: AnalyticsHealthSnapshot, key: AnalyticsHealthMetricKey) {
  switch (key) {
    case "portalCompletionRate":
      return snapshot.metrics.portalHealth.portalCompletionRate;
    case "networkReadyRate":
      return snapshot.metrics.portalHealth.networkReadyRate;
    case "averageReadinessScore":
      return snapshot.metrics.portalHealth.averageReadinessScore;
    case "averageWidgetCompleteness":
      return snapshot.metrics.portalHealth.averageWidgetCompleteness;
    case "lowConfidenceProfileRate":
      return snapshot.metrics.portalHealth.lowConfidenceProfileRate;
    case "profileFreshnessRate":
      return snapshot.metrics.portalHealth.profileFreshnessRate;
    case "proposalCreatedCount":
      return snapshot.metrics.proposalFunnel.proposalCreatedCount;
    case "proposalConfirmRate":
      return snapshot.metrics.proposalFunnel.proposalConfirmRate;
    case "proposalRejectRate":
      return snapshot.metrics.proposalFunnel.proposalRejectRate;
    case "proposalRevertRate":
      return snapshot.metrics.proposalFunnel.proposalRevertRate;
    case "proposalEditBeforeConfirmRate":
      return snapshot.metrics.proposalFunnel.proposalEditBeforeConfirmRate;
    case "medianTimeToProposalDecisionMinutes":
      return snapshot.metrics.proposalFunnel.medianTimeToProposalDecisionMinutes;
    case "staleProfileRate":
      return snapshot.metrics.profileFreshness.staleProfileRate;
    case "intakeOnlyProfileRate":
      return snapshot.metrics.profileFreshness.intakeOnlyProfileRate;
    case "lowSignalProfileRate":
      return snapshot.metrics.profileFreshness.lowSignalProfileRate;
    case "medianDaysSinceMeaningfulProfileUpdate":
      return snapshot.metrics.profileFreshness.medianDaysSinceMeaningfulProfileUpdate;
    case "searchQueryCount":
      return snapshot.metrics.matchAndSearch.searchQueryCount;
    case "searchUsageRate":
      return snapshot.metrics.matchAndSearch.searchUsageRate;
    case "matchViewRate":
      return snapshot.metrics.matchAndSearch.matchViewRate;
    case "introRecommendationCount":
      return snapshot.metrics.matchAndSearch.introRecommendationCount;
    case "introActionRate":
      return snapshot.metrics.matchAndSearch.introActionRate;
    case "lowConfidenceMatchRate":
      return snapshot.metrics.matchAndSearch.lowConfidenceMatchRate;
    case "zeroMatchProfileRate":
      return snapshot.metrics.matchAndSearch.zeroMatchProfileRate;
    case "campaignSendCount":
      return snapshot.metrics.campaignPerformance.campaignSendCount;
    case "deliverySuccessRate":
      return snapshot.metrics.campaignPerformance.deliverySuccessRate;
    case "suppressionRate":
      return snapshot.metrics.campaignPerformance.suppressionRate;
    case "failureRate":
      return snapshot.metrics.campaignPerformance.failureRate;
    case "campaignResponseRate":
      return snapshot.metrics.campaignPerformance.campaignResponseRate;
    case "updateAfterCampaignRate":
      return snapshot.metrics.campaignPerformance.updateAfterCampaignRate;
    case "medianTimeFromIntakeToPortalReadyHours":
      return snapshot.metrics.lifecycle.medianTimeFromIntakeToPortalReadyHours;
    case "medianTimeFromIntakeToStrongNetworkingProfileHours":
      return snapshot.metrics.lifecycle.medianTimeFromIntakeToStrongNetworkingProfileHours;
    case "medianTimeFromPortalReadyToFirstMeaningfulUpdateHours":
      return snapshot.metrics.lifecycle.medianTimeFromPortalReadyToFirstMeaningfulUpdateHours;
    default:
      return null;
  }
}

function evaluateThreshold(args: {
  key: AnalyticsHealthMetricKey;
  value: number | null;
  threshold: MetricThreshold | null;
}) : RolloutMetricSummary {
  if (!args.threshold || args.value === null || !Number.isFinite(args.value)) {
    return {
      key: args.key,
      value: args.value,
      target: args.threshold?.target ?? null,
      comparison: args.threshold?.comparison ?? "at_least",
      status: "unavailable",
    };
  }

  const { target, comparison, warningDelta } = args.threshold;
  const healthy = comparison === "at_least"
    ? args.value >= target
    : args.value <= target;
  const warning = comparison === "at_least"
    ? args.value >= (target - warningDelta)
    : args.value <= (target + warningDelta);

  return {
    key: args.key,
    value: args.value,
    target,
    comparison,
    status: healthy ? "healthy" : warning ? "warning" : "tripped",
  };
}

export function buildTenantRolloutHealthSummary(args: {
  snapshot: AnalyticsHealthSnapshot | null;
  rollout: TenantRolloutEvaluation;
}) : TenantRolloutHealthSummary {
  const snapshot = args.snapshot;

  return {
    tenantId: args.rollout.tenantId,
    rolloutState: args.rollout.rolloutState,
    features: NETWORKING_FEATURE_INVENTORY.map((feature) => {
      const primaryKey = feature.metrics.primaryMetric;
      return {
        key: feature.key,
        enabled: args.rollout.features[feature.key]?.enabled ?? false,
        primaryMetric: evaluateThreshold({
          key: primaryKey,
          value: snapshot ? readMetricValue(snapshot, primaryKey) : null,
          threshold: FEATURE_PRIMARY_THRESHOLDS[primaryKey] ?? FEATURE_GUARDRAIL_THRESHOLDS[primaryKey] ?? null,
        }),
        guardrails: feature.metrics.guardrailMetrics.map((metricKey) => evaluateThreshold({
          key: metricKey,
          value: snapshot ? readMetricValue(snapshot, metricKey) : null,
          threshold: FEATURE_GUARDRAIL_THRESHOLDS[metricKey] ?? FEATURE_PRIMARY_THRESHOLDS[metricKey] ?? null,
        })),
      };
    }),
    experiments: args.rollout.experimentControls.map((control) => {
      const definition = NETWORKING_EXPERIMENT_DEFINITIONS_BY_KEY.get(control.key);
      if (!definition) {
        return {
          key: control.key,
          status: control.status,
          primaryMetric: evaluateThreshold({
            key: "proposalConfirmRate",
            value: null,
            threshold: null,
          }),
          guardrails: [],
        };
      }

      const primaryKey = definition.metrics.primaryMetric;
      return {
        key: control.key,
        status: control.status,
        primaryMetric: evaluateThreshold({
          key: primaryKey,
          value: snapshot ? readMetricValue(snapshot, primaryKey) : null,
          threshold: FEATURE_PRIMARY_THRESHOLDS[primaryKey] ?? FEATURE_GUARDRAIL_THRESHOLDS[primaryKey] ?? null,
        }),
        guardrails: definition.metrics.guardrailMetrics.map((metricKey) => evaluateThreshold({
          key: metricKey,
          value: snapshot ? readMetricValue(snapshot, metricKey) : null,
          threshold: FEATURE_GUARDRAIL_THRESHOLDS[metricKey] ?? FEATURE_PRIMARY_THRESHOLDS[metricKey] ?? null,
        })),
      };
    }),
  };
}

export function listFeatureInventoryKeys() {
  return NETWORKING_FEATURE_INVENTORY.map((feature) => feature.key);
}

export function listExperimentDefinitionKeys() {
  return NETWORKING_EXPERIMENT_DEFINITIONS.map((definition) => definition.key);
}

