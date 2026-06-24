import type { PortfolioWidgetId } from "@/lib/accelerator/portfolio/schema";

export const SYSTEM_JOURNEY_CHECKPOINTS = [
  "intake_submitted",
  "portal_bootstrapped",
  "portal_ready_notified",
  "founder_opened_portal",
  "widget_gap_detected",
  "context_submitted",
  "proposal_created",
  "proposal_confirmed",
  "tenant_index_refreshed",
  "matches_recomputed",
  "campaign_sent",
  "founder_responded",
  "profile_became_strong",
] as const;

export type SystemJourneyCheckpoint = (typeof SYSTEM_JOURNEY_CHECKPOINTS)[number];

export const SYSTEM_CONNECTION_HANDOFFS = [
  {
    key: "intake_to_portfolio_truth",
    label: "Intake -> Portfolio truth",
    owner: "portfolio/intake/bootstrap layer",
  },
  {
    key: "portfolio_truth_to_widget_render",
    label: "Portfolio truth -> Widget render",
    owner: "shared portfolio widget/render-model layer",
  },
  {
    key: "context_submission_to_proposal",
    label: "Context submission -> Proposal object",
    owner: "contextualization/proposal layer",
  },
  {
    key: "proposal_confirm_to_canonical_mutation",
    label: "Proposal confirm -> Canonical mutation",
    owner: "controller-backed mutation path",
  },
  {
    key: "canonical_mutation_to_tenant_refresh",
    label: "Canonical mutation -> Tenant refresh",
    owner: "tenant-controller event and job layer",
  },
  {
    key: "tenant_refresh_to_search_and_match",
    label: "Tenant refresh -> Search, match, and recommendations",
    owner: "tenant-controller capability layer",
  },
  {
    key: "health_and_recommendations_to_operator_queue",
    label: "Health + recommendations -> Operator queue",
    owner: "operator workspace snapshot/selectors",
  },
  {
    key: "campaign_decision_to_delivery_runtime",
    label: "Operator campaign decision -> Delivery runtime",
    owner: "campaign/runtime and background-jobs layer",
  },
  {
    key: "events_to_analytics_snapshots",
    label: "User/system events -> Analytics snapshots",
    owner: "analytics and health-scoring layer",
  },
  {
    key: "rollout_config_to_runtime_behavior",
    label: "Rollout config -> Surface and runtime behavior",
    owner: "rollout and experimentation layer",
  },
] as const;

export type SystemConnectionHandoffKey = (typeof SYSTEM_CONNECTION_HANDOFFS)[number]["key"];

export const SYSTEM_JOURNEYS = [
  {
    key: "intake_to_portal_ready",
    title: "Intake to portal ready",
    handoffs: ["intake_to_portfolio_truth", "portfolio_truth_to_widget_render"] as const,
  },
  {
    key: "weak_widget_to_better_profile",
    title: "Weak widget to better profile",
    handoffs: ["portfolio_truth_to_widget_render", "context_submission_to_proposal"] as const,
  },
  {
    key: "contextualization_to_confirmed_update",
    title: "Contextualization to confirmed update",
    handoffs: [
      "context_submission_to_proposal",
      "proposal_confirm_to_canonical_mutation",
      "events_to_analytics_snapshots",
    ] as const,
  },
  {
    key: "confirmed_update_to_better_discovery",
    title: "Confirmed update to better discovery",
    handoffs: [
      "proposal_confirm_to_canonical_mutation",
      "canonical_mutation_to_tenant_refresh",
      "tenant_refresh_to_search_and_match",
    ] as const,
  },
  {
    key: "search_and_matching_to_useful_next_step",
    title: "Search and matching to useful next step",
    handoffs: ["tenant_refresh_to_search_and_match", "rollout_config_to_runtime_behavior"] as const,
  },
  {
    key: "operator_attention_to_action",
    title: "Operator attention to action",
    handoffs: [
      "health_and_recommendations_to_operator_queue",
      "proposal_confirm_to_canonical_mutation",
      "events_to_analytics_snapshots",
    ] as const,
  },
  {
    key: "campaign_decision_to_founder_response",
    title: "Campaign decision to founder response",
    handoffs: [
      "campaign_decision_to_delivery_runtime",
      "events_to_analytics_snapshots",
      "rollout_config_to_runtime_behavior",
    ] as const,
  },
  {
    key: "governance_and_rollout_support",
    title: "Governance and rollout support",
    handoffs: ["events_to_analytics_snapshots", "rollout_config_to_runtime_behavior"] as const,
  },
  {
    key: "preset_to_connected_journey",
    title: "Preset to connected journey",
    handoffs: [
      "portfolio_truth_to_widget_render",
      "campaign_decision_to_delivery_runtime",
      "rollout_config_to_runtime_behavior",
    ] as const,
  },
] as const;

export type SystemJourneyKey = (typeof SYSTEM_JOURNEYS)[number]["key"];

export type SystemJourneyStatus =
  | "healthy"
  | "needs_attention"
  | "pending_async"
  | "blocked";

export type SystemJourneyCheckpointEvidence = {
  checkpoint: SystemJourneyCheckpoint;
  covered: boolean;
  evidence: string | null;
};

export type JourneyAuditResult = {
  journeyKey: SystemJourneyKey;
  title: string;
  status: SystemJourneyStatus;
  checkpointCoverage: Record<SystemJourneyCheckpoint, boolean>;
  checkpoints: readonly SystemJourneyCheckpointEvidence[];
  blockers: readonly string[];
  downstreamBreaks: readonly string[];
  nextStep: string | null;
  ownerHandoffs: readonly SystemConnectionHandoffKey[];
  highlightedWidgetId?: PortfolioWidgetId | null;
};

export type SystemConnectionHealth = {
  overallStatus: SystemJourneyStatus;
  healthyCount: number;
  needsAttentionCount: number;
  pendingAsyncCount: number;
  blockedCount: number;
  blockers: readonly string[];
  nextStep: string | null;
};

export type FounderSystemConnectionSummary = {
  audits: readonly JourneyAuditResult[];
  health: SystemConnectionHealth;
  currentMatchCount: number | null;
  zeroMatchState: boolean;
  refreshPending: boolean;
  highlightedWidgetId: PortfolioWidgetId | null;
};

export type OperatorSystemConnectionSummary = {
  audits: readonly JourneyAuditResult[];
  health: SystemConnectionHealth;
  founderJourneyCoverageCount: number;
  blockedDeliveryCount: number;
  pendingFounderResponseCount: number;
  staleProfileCount: number;
  lowSignalProfileCount: number;
};
