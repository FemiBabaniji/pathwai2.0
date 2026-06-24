export const NETWORKING_FEATURE_FLAGS = [
  "founder_context_agent",
  "founder_ai_search",
  "founder_intro_recommendations",
  "mentor_matching",
  "operator_recommendation_panel",
  "proposal_review_v2",
  "network_health_dashboard",
] as const;

export const TENANT_ROLLOUT_STATES = [
  "disabled",
  "internal_only",
  "pilot",
  "enabled",
  "paused",
] as const;

export const NETWORKING_EXPERIMENT_KEYS = [
  "stale_profile_nudge_copy",
  "context_refresh_prompt",
  "proposal_confirm_cta",
  "onboarding_step_copy",
  "portal_ready_email",
] as const;

export const NETWORKING_EXPERIMENT_STATUSES = [
  "draft",
  "running",
  "paused",
  "completed",
] as const;

export const NETWORKING_EXPERIMENT_ASSIGNMENT_UNITS = [
  "tenant",
  "founder",
  "portal",
] as const;

export const NETWORKING_AUTOMATION_RULE_TRIGGERS = [
  "profile_became_stale",
  "proposal_pending_too_long",
  "portal_ready",
  "onboarding_step_incomplete",
  "no_match_signals_detected",
] as const;

export const NETWORKING_AUTOMATION_RULE_ACTIONS = [
  "send_notification",
  "enqueue_campaign",
  "create_operator_task",
  "request_context_update",
] as const;

export const NETWORKING_AUTOMATION_RULE_AUDIENCES = [
  "founder",
  "operator",
] as const;
