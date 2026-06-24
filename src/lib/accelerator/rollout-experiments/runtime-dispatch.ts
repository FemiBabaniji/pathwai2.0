import type { SupabaseClient } from "@supabase/supabase-js";
import type { AcceleratorAdminSettings } from "@/lib/accelerator/admin-settings";
import type { TenantPortfolioIndex } from "@/lib/accelerator/tenant-controller/schema";
import type {
  OperatorAutomationEvaluationRequest,
  OperatorAutomationRequest,
} from "./schema";
import {
  canDraftFounderCampaign,
  normalizeAutomationRequestRow,
  type OperatorAutomationRequestRow,
} from "./runtime-shared";
import {
  ensureFounderAutomationCampaign,
  recordOperatorTaskRequest,
} from "./runtime-campaigns";

export async function dispatchOperatorAutomationRequests(args: {
  db: SupabaseClient;
  index: TenantPortfolioIndex;
  requests: readonly OperatorAutomationEvaluationRequest[];
  adminSettings?: AcceleratorAdminSettings | null;
  now?: Date;
}) {
  const nowIso = (args.now ?? new Date()).toISOString();
  const dispatched: OperatorAutomationRequest[] = [];
  let draftedCampaignCount = 0;
  let operatorTaskCount = 0;

  for (const request of args.requests) {
    const { data, error } = await args.db
      .from("accelerator_rollout_automation_requests")
      .upsert({
        tenant_id: args.index.tenant.id,
        rule_id: request.ruleId,
        trigger: request.trigger,
        action: request.action,
        audience: request.audience,
        portal_id: request.portalId,
        target_widget_id: request.targetWidgetId ?? null,
        summary: request.summary,
        rationale: request.rationale,
        dedupe_key: request.dedupeKey,
        experiment_key: request.experimentKey,
        status: "requested",
        last_triggered_at: nowIso,
        metadata_json: {
          source: "rollout_automation",
        },
      }, {
        onConflict: "tenant_id,dedupe_key",
      })
      .select("*")
      .maybeSingle();

    if (error) {
      throw new Error(error.message || "Failed to persist accelerator rollout automation request");
    }

    const requestRow = normalizeAutomationRequestRow((data as OperatorAutomationRequestRow | null) ?? null);
    if (!requestRow) {
      continue;
    }

    let finalRequestRow = requestRow;
    if (canDraftFounderCampaign(request)) {
      const updated = await ensureFounderAutomationCampaign({
        db: args.db,
        index: args.index,
        requestRow,
        request,
        adminSettings: args.adminSettings,
      });
      if (updated) {
        finalRequestRow = updated;
      }
      draftedCampaignCount += 1;
    } else if (request.action === "create_operator_task") {
      await recordOperatorTaskRequest({
        db: args.db,
        request,
      });
      operatorTaskCount += 1;
    }

    dispatched.push(finalRequestRow);
  }

  return {
    requests: dispatched.sort((left, right) => (
      (right.lastTriggeredAt ?? "").localeCompare(left.lastTriggeredAt ?? "")
      || left.dedupeKey.localeCompare(right.dedupeKey)
    )),
    draftedCampaignCount,
    operatorTaskCount,
  };
}
