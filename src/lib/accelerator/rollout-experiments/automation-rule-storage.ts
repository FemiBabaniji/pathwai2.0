import type { SupabaseClient } from "@supabase/supabase-js";
import {
  isMissingSupabaseRelationError,
  warnSupabaseMissingRelation,
} from "@/lib/accelerator/schema-fallback";
import type {
  AutomationRuleAction,
  AutomationRuleAudience,
  AutomationRuleTrigger,
  OperatorAutomationRule,
} from "./schema";
import {
  mapAutomationRuleRow,
  type OperatorAutomationRuleRow,
} from "./automation-rule-mapping";

export function assertOperatorAutomationRuleConfigAllowed(args: {
  trigger: AutomationRuleTrigger;
  action: AutomationRuleAction;
  audience: AutomationRuleAudience;
  cooldownHours: number;
  targetWidgetId?: string | null;
}) {
  if (!Number.isInteger(args.cooldownHours) || args.cooldownHours < 0 || args.cooldownHours > 24 * 90) {
    throw new Error("Automation rule cooldownHours must be between 0 and 2160");
  }

  if (args.action === "enqueue_campaign" && args.audience !== "founder") {
    throw new Error("Campaign automation rules must target founders");
  }

  if (args.action === "request_context_update" && args.audience !== "founder") {
    throw new Error("Context-update rules must target founders");
  }

  if (args.action === "create_operator_task" && args.audience !== "operator") {
    throw new Error("Operator-task rules must target operators");
  }

  if (args.trigger === "onboarding_step_incomplete" && args.action === "request_context_update") {
    throw new Error("Onboarding rules may not request founder context updates directly");
  }

  if (args.targetWidgetId && args.action !== "send_notification" && args.action !== "request_context_update") {
    throw new Error("targetWidgetId is only allowed for founder notification or context-update rules");
  }
}

export function buildDefaultOperatorAutomationRules(tenantId: string): OperatorAutomationRule[] {
  const now = new Date().toISOString();
  return [
    {
      id: `${tenantId}:profile_became_stale:request_context_update:founder`,
      tenantId,
      trigger: "profile_became_stale",
      action: "request_context_update",
      audience: "founder",
      isEnabled: true,
      cooldownHours: 24 * 7,
      targetWidgetId: "latest_activity",
      experimentKey: "stale_profile_nudge_copy",
      metadata: {
        recommendedPurpose: "stale_profile_nudge",
      },
      createdAt: now,
      updatedAt: now,
    },
    {
      id: `${tenantId}:proposal_pending_too_long:create_operator_task:operator`,
      tenantId,
      trigger: "proposal_pending_too_long",
      action: "create_operator_task",
      audience: "operator",
      isEnabled: true,
      cooldownHours: 24,
      targetWidgetId: null,
      experimentKey: null,
      metadata: {
        proposalPendingHours: 72,
      },
      createdAt: now,
      updatedAt: now,
    },
    {
      id: `${tenantId}:portal_ready:send_notification:founder`,
      tenantId,
      trigger: "portal_ready",
      action: "send_notification",
      audience: "founder",
      isEnabled: true,
      cooldownHours: 0,
      targetWidgetId: null,
      experimentKey: "portal_ready_email",
      metadata: {
        recommendedPurpose: "portal_ready",
      },
      createdAt: now,
      updatedAt: now,
    },
    {
      id: `${tenantId}:no_match_signals_detected:create_operator_task:operator`,
      tenantId,
      trigger: "no_match_signals_detected",
      action: "create_operator_task",
      audience: "operator",
      isEnabled: true,
      cooldownHours: 24 * 3,
      targetWidgetId: "program_goals",
      experimentKey: null,
      metadata: {},
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export async function loadOperatorAutomationRules(args: {
  db: SupabaseClient;
  tenantId: string;
}) {
  const { data, error } = await args.db
    .from("accelerator_operator_automation_rules")
    .select("id, tenant_id, trigger, action, audience, is_enabled, cooldown_hours, target_widget_id, experiment_key, metadata_json, created_at, updated_at")
    .eq("tenant_id", args.tenantId)
    .order("created_at", { ascending: true });

  if (error) {
    if (isMissingSupabaseRelationError(error, "accelerator_operator_automation_rules")) {
      warnSupabaseMissingRelation({
        error,
        table: "accelerator_operator_automation_rules",
        fallback: "default operator automation rules",
      });
      return buildDefaultOperatorAutomationRules(args.tenantId);
    }

    throw new Error(error.message || "Failed to load accelerator operator automation rules");
  }

  const rules = ((data ?? []) as OperatorAutomationRuleRow[])
    .map((row) => mapAutomationRuleRow(row))
    .filter((row): row is OperatorAutomationRule => Boolean(row));

  return rules.length > 0 ? rules : buildDefaultOperatorAutomationRules(args.tenantId);
}

export async function persistOperatorAutomationRule(args: {
  db: SupabaseClient;
  rule: OperatorAutomationRule;
  actorUserId?: string | null;
}) {
  assertOperatorAutomationRuleConfigAllowed({
    trigger: args.rule.trigger,
    action: args.rule.action,
    audience: args.rule.audience,
    cooldownHours: args.rule.cooldownHours,
    targetWidgetId: args.rule.targetWidgetId,
  });

  const { error } = await args.db
    .from("accelerator_operator_automation_rules")
    .upsert({
      id: args.rule.id,
      tenant_id: args.rule.tenantId,
      trigger: args.rule.trigger,
      action: args.rule.action,
      audience: args.rule.audience,
      is_enabled: args.rule.isEnabled,
      cooldown_hours: args.rule.cooldownHours,
      target_widget_id: args.rule.targetWidgetId,
      experiment_key: args.rule.experimentKey,
      metadata_json: args.rule.metadata,
      updated_by: args.actorUserId ?? null,
      created_by: args.actorUserId ?? null,
    }, {
      onConflict: "id",
    });

  if (error) {
    throw new Error(error.message || "Failed to persist accelerator operator automation rule");
  }

  return loadOperatorAutomationRules({
    db: args.db,
    tenantId: args.rule.tenantId,
  });
}
