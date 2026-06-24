import type {
  FounderNotificationCampaignPurpose,
  FounderNotificationCampaignTarget,
} from "@/lib/accelerator/notifications/founder-campaigns";
import type {
  TenantPortfolioIndexRecord,
} from "@/lib/accelerator/tenant-controller/schema";
import type {
  AutomationRuleAction,
  AutomationRuleAudience,
  AutomationRuleTrigger,
  NetworkingExperimentKey,
  OperatorAutomationEvaluationRequest,
  OperatorAutomationRequest,
  OperatorAutomationRequestResolutionStatus,
  OperatorAutomationRequestStatus,
} from "./schema";

export const AUTOMATION_SYSTEM_ACTOR_ID = "accelerator_rollout_automation";

export type OperatorAutomationRequestRow = {
  id: string;
  tenant_id: string;
  rule_id: string;
  trigger: string;
  action: string;
  audience: string;
  portal_id?: string | null;
  target_widget_id?: string | null;
  summary?: string | null;
  rationale?: string | null;
  dedupe_key: string;
  experiment_key?: string | null;
  status?: string | null;
  campaign_id?: string | null;
  trigger_count?: number | null;
  last_triggered_at?: string | null;
  metadata_json?: unknown;
  created_at?: string | null;
  updated_at?: string | null;
};

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

export function asRecordArray(value: unknown) {
  return Array.isArray(value)
    ? value
      .filter((entry) => entry && typeof entry === "object" && !Array.isArray(entry))
      .map((entry) => entry as Record<string, unknown>)
    : [];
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

function normalizeStatus(value: unknown): OperatorAutomationRequestStatus | null {
  switch (value) {
    case "requested":
    case "campaign_drafted":
    case "acknowledged":
    case "completed":
    case "dismissed":
      return value;
    default:
      return null;
  }
}

export function isResolutionStatus(
  value: OperatorAutomationRequestStatus | null | undefined,
): value is OperatorAutomationRequestResolutionStatus {
  return value === "acknowledged" || value === "completed" || value === "dismissed";
}

export function normalizeAutomationRequestRow(row: OperatorAutomationRequestRow | null): OperatorAutomationRequest | null {
  if (!row) return null;
  const trigger = normalizeTrigger(row.trigger);
  const action = normalizeAction(row.action);
  const audience = normalizeAudience(row.audience);
  const status = normalizeStatus(row.status);
  const tenantId = readString(row.tenant_id);
  const ruleId = readString(row.rule_id);
  const dedupeKey = readString(row.dedupe_key);
  const summary = readString(row.summary);
  const rationale = readString(row.rationale);

  if (!trigger || !action || !audience || !status || !tenantId || !ruleId || !dedupeKey || !summary || !rationale) {
    return null;
  }

  return {
    id: row.id,
    tenantId,
    ruleId,
    trigger,
    action,
    audience,
    portalId: readString(row.portal_id),
    targetWidgetId: readString(row.target_widget_id),
    summary,
    rationale,
    dedupeKey,
    experimentKey: readString(row.experiment_key) as NetworkingExperimentKey | null,
    status,
    campaignId: readString(row.campaign_id),
    triggerCount: typeof row.trigger_count === "number" ? row.trigger_count : 1,
    lastTriggeredAt: readString(row.last_triggered_at),
    metadata: asRecord(row.metadata_json),
    createdAt: readString(row.created_at),
    updatedAt: readString(row.updated_at),
  };
}

export function canDraftFounderCampaign(request: OperatorAutomationEvaluationRequest) {
  return request.audience === "founder"
    && Boolean(request.portalId)
    && (
      request.action === "send_notification"
      || request.action === "enqueue_campaign"
      || request.action === "request_context_update"
    );
}

export function deriveFounderCampaignPurpose(
  request: OperatorAutomationEvaluationRequest,
): FounderNotificationCampaignPurpose {
  if (request.trigger === "portal_ready") {
    return "portal_ready";
  }
  if (request.trigger === "profile_became_stale") {
    return "stale_profile_nudge";
  }
  if (request.action === "request_context_update") {
    return "context_refresh";
  }
  return "update_request";
}

export function buildCampaignTarget(
  record: TenantPortfolioIndexRecord,
  request: OperatorAutomationEvaluationRequest,
): FounderNotificationCampaignTarget {
  return {
    portalId: record.portalId,
    portalSlug: record.portalSlug,
    founderName: record.founderName,
    founderEmail: record.founderEmail,
    startupName: record.startupName,
    targetWidgetId: request.targetWidgetId ?? null,
    rationale: request.rationale,
  };
}
