import type { AnalyticsHealthMetricKey } from "@/lib/accelerator/analytics-health/schema";
import {
  NETWORKING_AUTOMATION_RULE_ACTIONS,
  NETWORKING_AUTOMATION_RULE_AUDIENCES,
  NETWORKING_AUTOMATION_RULE_TRIGGERS,
  NETWORKING_EXPERIMENT_ASSIGNMENT_UNITS,
  NETWORKING_EXPERIMENT_KEYS,
  NETWORKING_EXPERIMENT_STATUSES,
  NETWORKING_FEATURE_FLAGS,
  TENANT_ROLLOUT_STATES,
} from "./constants";

export type NetworkingFeatureFlag = typeof NETWORKING_FEATURE_FLAGS[number];

export type TenantRolloutState = typeof TENANT_ROLLOUT_STATES[number];

export type NetworkingExperimentKey = typeof NETWORKING_EXPERIMENT_KEYS[number];

export type NetworkingExperimentStatus = typeof NETWORKING_EXPERIMENT_STATUSES[number];

export type ExperimentAssignmentUnit = typeof NETWORKING_EXPERIMENT_ASSIGNMENT_UNITS[number];

export type AutomationRuleTrigger = typeof NETWORKING_AUTOMATION_RULE_TRIGGERS[number];

export type AutomationRuleAction = typeof NETWORKING_AUTOMATION_RULE_ACTIONS[number];

export type AutomationRuleAudience = typeof NETWORKING_AUTOMATION_RULE_AUDIENCES[number];
export {
  NETWORKING_AUTOMATION_RULE_ACTIONS,
  NETWORKING_AUTOMATION_RULE_AUDIENCES,
  NETWORKING_AUTOMATION_RULE_TRIGGERS,
  NETWORKING_EXPERIMENT_ASSIGNMENT_UNITS,
  NETWORKING_EXPERIMENT_KEYS,
  NETWORKING_EXPERIMENT_STATUSES,
  NETWORKING_FEATURE_FLAGS,
  TENANT_ROLLOUT_STATES,
};

export type NetworkingSurfaceFamily =
  | "founder_portal"
  | "founder_network"
  | "operator_workspace"
  | "campaign_runtime"
  | "analytics"
  | "background_jobs";

export type NetworkingExperimentSurface =
  | "campaign_copy"
  | "context_agent"
  | "proposal_review"
  | "onboarding"
  | "portal_ready";

export type NetworkingMetricLink = {
  primaryMetric: AnalyticsHealthMetricKey;
  guardrailMetrics: readonly AnalyticsHealthMetricKey[];
};

export type NetworkingFeatureInventoryItem = {
  key: NetworkingFeatureFlag;
  label: string;
  description: string;
  minimumRolloutState: Exclude<TenantRolloutState, "paused">;
  defaultEnabled: boolean;
  highRisk: boolean;
  allowWhilePaused?: boolean;
  surfaceFamilies: readonly NetworkingSurfaceFamily[];
  metrics: NetworkingMetricLink;
};

export type NetworkingExperimentVariantDefinition = {
  key: string;
  label: string;
  description: string;
};

export type NetworkingExperimentDefinition = {
  key: NetworkingExperimentKey;
  label: string;
  description: string;
  surface: NetworkingExperimentSurface;
  assignmentUnit: ExperimentAssignmentUnit;
  variants: readonly NetworkingExperimentVariantDefinition[];
  metrics: NetworkingMetricLink;
  eligibilityFeature: NetworkingFeatureFlag | null;
};

export type TenantExperimentControl = {
  key: NetworkingExperimentKey;
  status: NetworkingExperimentStatus;
  variantKeys: readonly string[];
  note: string | null;
  startedAt: string | null;
};

export type TenantRolloutConfig = {
  tenantId: string;
  rolloutState: TenantRolloutState;
  enabledFeatureKeys: readonly NetworkingFeatureFlag[];
  pausedFeatureKeys: readonly NetworkingFeatureFlag[];
  experimentControls: readonly TenantExperimentControl[];
  metadata: Record<string, unknown>;
  updatedBy: string | null;
  updatedAt: string | null;
  createdAt: string | null;
};

export type TenantRolloutFeatureEvaluation = {
  key: NetworkingFeatureFlag;
  enabled: boolean;
  rolloutState: TenantRolloutState;
  source: "default" | "tenant_control" | "tenant_pause" | "platform_override" | "paused_state";
  reason: string;
};

export type TenantRolloutEvaluation = {
  tenantId: string;
  rolloutState: TenantRolloutState;
  features: Record<NetworkingFeatureFlag, TenantRolloutFeatureEvaluation>;
  experimentControls: readonly TenantExperimentControl[];
  updatedAt: string | null;
};

export type NetworkingExperimentAssignment = {
  experimentKey: NetworkingExperimentKey;
  variant: string;
  assignmentUnit: ExperimentAssignmentUnit;
  subjectId: string;
};

export type OperatorAutomationRule = {
  id: string;
  tenantId: string;
  trigger: AutomationRuleTrigger;
  action: AutomationRuleAction;
  audience: AutomationRuleAudience;
  isEnabled: boolean;
  cooldownHours: number;
  targetWidgetId: string | null;
  experimentKey: NetworkingExperimentKey | null;
  metadata: Record<string, unknown>;
  createdAt: string | null;
  updatedAt: string | null;
};

export type OperatorAutomationEvaluationRequest = {
  ruleId: string;
  trigger: AutomationRuleTrigger;
  action: AutomationRuleAction;
  audience: AutomationRuleAudience;
  portalId: string | null;
  targetWidgetId: string | null;
  summary: string;
  rationale: string;
  dedupeKey: string;
  experimentKey: NetworkingExperimentKey | null;
};

export type OperatorAutomationRequestResolutionStatus =
  | "acknowledged"
  | "completed"
  | "dismissed";

export type OperatorAutomationRequestStatus =
  | "requested"
  | "campaign_drafted"
  | OperatorAutomationRequestResolutionStatus;

export type OperatorAutomationRequest = {
  id: string;
  tenantId: string;
  ruleId: string;
  trigger: AutomationRuleTrigger;
  action: AutomationRuleAction;
  audience: AutomationRuleAudience;
  portalId: string | null;
  targetWidgetId: string | null;
  summary: string;
  rationale: string;
  dedupeKey: string;
  experimentKey: NetworkingExperimentKey | null;
  status: OperatorAutomationRequestStatus;
  campaignId: string | null;
  triggerCount: number;
  lastTriggeredAt: string | null;
  metadata: Record<string, unknown>;
  createdAt: string | null;
  updatedAt: string | null;
};

export type RolloutGuardrailLevel = "healthy" | "warning" | "tripped" | "unavailable";

export type RolloutMetricSummary = {
  key: AnalyticsHealthMetricKey;
  value: number | null;
  target: number | null;
  comparison: "at_least" | "at_most";
  status: RolloutGuardrailLevel;
};

export type RolloutFeatureHealthSummary = {
  key: NetworkingFeatureFlag;
  enabled: boolean;
  primaryMetric: RolloutMetricSummary;
  guardrails: readonly RolloutMetricSummary[];
};

export type RolloutExperimentHealthSummary = {
  key: NetworkingExperimentKey;
  status: NetworkingExperimentStatus;
  primaryMetric: RolloutMetricSummary;
  guardrails: readonly RolloutMetricSummary[];
};

export type TenantRolloutHealthSummary = {
  tenantId: string;
  rolloutState: TenantRolloutState;
  features: readonly RolloutFeatureHealthSummary[];
  experiments: readonly RolloutExperimentHealthSummary[];
};
