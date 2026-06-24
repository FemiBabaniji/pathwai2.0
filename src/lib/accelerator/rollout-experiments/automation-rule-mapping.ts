import type {
  AutomationRuleAction,
  AutomationRuleAudience,
  AutomationRuleTrigger,
  NetworkingExperimentKey,
  OperatorAutomationRule,
} from "./schema";

export type OperatorAutomationRuleRow = {
  id: string;
  tenant_id: string;
  trigger: string;
  action: string;
  audience: string;
  is_enabled: boolean;
  cooldown_hours: number;
  target_widget_id?: string | null;
  experiment_key?: string | null;
  metadata_json?: unknown;
  created_at?: string | null;
  updated_at?: string | null;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function normalizeTrigger(value: unknown): AutomationRuleTrigger | null {
  switch (value) {
    case "profile_became_stale":
    case "proposal_pending_too_long":
    case "portal_ready":
    case "onboarding_step_incomplete":
    case "no_match_signals_detected":
      return value;
    default:
      return null;
  }
}

function normalizeAction(value: unknown): AutomationRuleAction | null {
  switch (value) {
    case "send_notification":
    case "enqueue_campaign":
    case "create_operator_task":
    case "request_context_update":
      return value;
    default:
      return null;
  }
}

function normalizeAudience(value: unknown): AutomationRuleAudience | null {
  switch (value) {
    case "founder":
    case "operator":
      return value;
    default:
      return null;
  }
}

export function mapAutomationRuleRow(row: OperatorAutomationRuleRow | null): OperatorAutomationRule | null {
  if (!row) return null;
  const trigger = normalizeTrigger(row.trigger);
  const action = normalizeAction(row.action);
  const audience = normalizeAudience(row.audience);
  if (!trigger || !action || !audience) return null;

  return {
    id: row.id,
    tenantId: row.tenant_id,
    trigger,
    action,
    audience,
    isEnabled: Boolean(row.is_enabled),
    cooldownHours: Math.max(0, Math.min(24 * 90, Number.isFinite(row.cooldown_hours) ? row.cooldown_hours : 72)),
    targetWidgetId: readString(row.target_widget_id),
    experimentKey: readString(row.experiment_key) as NetworkingExperimentKey | null,
    metadata: asRecord(row.metadata_json),
    createdAt: readString(row.created_at),
    updatedAt: readString(row.updated_at),
  };
}
