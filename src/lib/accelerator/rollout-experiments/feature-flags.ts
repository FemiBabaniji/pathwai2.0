import type { NetworkingFeatureInventoryItem } from "./schema";

export const NETWORKING_FEATURE_INVENTORY: readonly NetworkingFeatureInventoryItem[] = [
  {
    key: "founder_context_agent",
    label: "Founder context agent",
    description: "Lets founders submit text, documents, context, and updates through the shared contextualization agent.",
    minimumRolloutState: "pilot",
    defaultEnabled: true,
    highRisk: true,
    surfaceFamilies: ["founder_portal", "campaign_runtime", "background_jobs"],
    metrics: {
      primaryMetric: "proposalConfirmRate",
      guardrailMetrics: ["proposalRejectRate", "proposalRevertRate"],
    },
  },
  {
    key: "founder_ai_search",
    label: "Founder AI search",
    description: "Enables query-driven founder search and AI-ranked directory answers.",
    minimumRolloutState: "pilot",
    defaultEnabled: true,
    highRisk: true,
    surfaceFamilies: ["founder_network", "background_jobs", "analytics"],
    metrics: {
      primaryMetric: "searchUsageRate",
      guardrailMetrics: ["lowConfidenceMatchRate"],
    },
  },
  {
    key: "founder_intro_recommendations",
    label: "Founder intro recommendations",
    description: "Shows controller-ranked founder introductions and tenant-wide connection suggestions.",
    minimumRolloutState: "pilot",
    defaultEnabled: true,
    highRisk: true,
    surfaceFamilies: ["founder_network", "background_jobs", "analytics"],
    metrics: {
      primaryMetric: "matchViewRate",
      guardrailMetrics: ["zeroMatchProfileRate", "lowConfidenceMatchRate"],
    },
  },
  {
    key: "mentor_matching",
    label: "Mentor matching",
    description: "Reserved rollout key for future mentor matching surfaces.",
    minimumRolloutState: "enabled",
    defaultEnabled: false,
    highRisk: false,
    surfaceFamilies: ["founder_network", "operator_workspace"],
    metrics: {
      primaryMetric: "matchViewRate",
      guardrailMetrics: ["lowConfidenceMatchRate"],
    },
  },
  {
    key: "operator_recommendation_panel",
    label: "Operator recommendation panel",
    description: "Exposes controller recommendations, rollout state, and automation readiness inside the operator workspace.",
    minimumRolloutState: "internal_only",
    defaultEnabled: true,
    highRisk: false,
    allowWhilePaused: true,
    surfaceFamilies: ["operator_workspace", "analytics"],
    metrics: {
      primaryMetric: "networkReadyRate",
      guardrailMetrics: ["staleProfileRate"],
    },
  },
  {
    key: "proposal_review_v2",
    label: "Proposal review V2",
    description: "Enables experimentable founder-facing proposal-review messaging and confirmation framing.",
    minimumRolloutState: "pilot",
    defaultEnabled: true,
    highRisk: true,
    surfaceFamilies: ["founder_portal", "analytics"],
    metrics: {
      primaryMetric: "proposalConfirmRate",
      guardrailMetrics: ["proposalRejectRate", "proposalRevertRate"],
    },
  },
  {
    key: "network_health_dashboard",
    label: "Network health dashboard",
    description: "Shows durable networking health, rollout health, and guardrails inside operator surfaces.",
    minimumRolloutState: "internal_only",
    defaultEnabled: true,
    highRisk: false,
    allowWhilePaused: true,
    surfaceFamilies: ["operator_workspace", "analytics"],
    metrics: {
      primaryMetric: "networkReadyRate",
      guardrailMetrics: ["staleProfileRate", "lowSignalProfileRate"],
    },
  },
] as const;

export const NETWORKING_FEATURE_INVENTORY_BY_KEY = new Map(
  NETWORKING_FEATURE_INVENTORY.map((feature) => [feature.key, feature] as const),
);

