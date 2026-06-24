import type { SupabaseClient } from "@supabase/supabase-js";
import type { AcceleratorAdminSettings } from "@/lib/accelerator/admin-settings";
import {
  buildFounderNotificationCampaign,
  isFounderNotificationPurposeAllowedByAdminSettings,
  isFounderNotificationPurposeEnabled,
  recordFounderNotificationCampaign,
} from "@/lib/accelerator/notifications/founder-campaigns";
import { persistFounderNotificationCampaignRecord } from "@/lib/accelerator/notifications/founder-campaign-records";
import {
  resolveAcceleratorNotificationPresetFromConfig,
} from "@/lib/accelerator/productization";
import { loadAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-load";
import type { TenantPortfolioIndex } from "@/lib/accelerator/tenant-controller/schema";
import type {
  OperatorAutomationEvaluationRequest,
  OperatorAutomationRequest,
} from "./schema";
import {
  AUTOMATION_SYSTEM_ACTOR_ID,
  buildCampaignTarget,
  deriveFounderCampaignPurpose,
  normalizeAutomationRequestRow,
  type OperatorAutomationRequestRow,
} from "./runtime-shared";

export async function ensureFounderAutomationCampaign(args: {
  db: SupabaseClient;
  index: TenantPortfolioIndex;
  requestRow: OperatorAutomationRequest;
  request: OperatorAutomationEvaluationRequest;
  adminSettings?: AcceleratorAdminSettings | null;
}) {
  const portalId = args.request.portalId;
  if (!portalId) {
    return null;
  }

  const record = args.index.records.find((candidate) => candidate.portalId === portalId) ?? null;
  if (!record) {
    return null;
  }

  const purpose = deriveFounderCampaignPurpose(args.request);
  if (!isFounderNotificationPurposeAllowedByAdminSettings({
    purpose,
    settings: args.adminSettings,
  })) {
    return null;
  }

  const productConfig = await loadAcceleratorTenantProductConfig({
    db: args.db,
    tenantId: args.index.tenant.id,
  });
  const notificationPreset = productConfig
    ? resolveAcceleratorNotificationPresetFromConfig(productConfig)
    : null;
  if (!isFounderNotificationPurposeEnabled({ purpose, notificationPreset })) {
    return null;
  }

  const campaignId = args.requestRow.campaignId ?? args.requestRow.id;
  const campaign = buildFounderNotificationCampaign({
    tenantId: args.index.tenant.id,
    audience: "specific_portals",
    purpose,
    status: "draft",
    targetPortalIds: [portalId],
    notificationPreset,
  });
  const resolvedCampaign = { ...campaign, id: campaignId };
  const target = buildCampaignTarget(record, args.request);

  await persistFounderNotificationCampaignRecord({
    db: args.db,
    campaign: resolvedCampaign,
    targets: [target],
    targetCount: 1,
    actorUserId: null,
    metadata: {
      source: "rollout_automation",
      ruleId: args.request.ruleId,
      dedupeKey: args.request.dedupeKey,
      experimentKey: args.request.experimentKey,
      rolloutTrigger: args.request.trigger,
      rolloutAction: args.request.action,
    },
  });
  await recordFounderNotificationCampaign({
    db: args.db,
    campaign: resolvedCampaign,
    targets: [target],
    actorId: AUTOMATION_SYSTEM_ACTOR_ID,
    actorType: "system",
  });

  const { data, error } = await args.db
    .from("accelerator_rollout_automation_requests")
    .update({
      campaign_id: campaignId,
      status: "campaign_drafted",
      metadata_json: {
        ...args.requestRow.metadata,
        source: "rollout_automation",
        campaignPurpose: purpose,
      },
    })
    .eq("tenant_id", args.requestRow.tenantId)
    .eq("dedupe_key", args.requestRow.dedupeKey)
    .select("*")
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to update accelerator rollout automation request with campaign metadata");
  }

  return normalizeAutomationRequestRow((data as OperatorAutomationRequestRow | null) ?? null);
}

export async function recordOperatorTaskRequest(args: {
  db: SupabaseClient;
  request: OperatorAutomationEvaluationRequest;
}) {
  if (!args.request.portalId || args.request.action !== "create_operator_task") {
    return;
  }

  const { error } = await args.db.rpc("insert_engagement_event", {
    p_engagement_id: args.request.portalId,
    p_event_type: "accelerator_rollout_operator_task_requested",
    p_payload: {
      ruleId: args.request.ruleId,
      dedupeKey: args.request.dedupeKey,
      trigger: args.request.trigger,
      action: args.request.action,
      audience: args.request.audience,
      summary: args.request.summary,
      rationale: args.request.rationale,
      targetWidgetId: args.request.targetWidgetId ?? null,
      experimentKey: args.request.experimentKey,
    },
    p_actor_id: AUTOMATION_SYSTEM_ACTOR_ID,
    p_actor_type: "system",
  });

  if (error) {
    throw new Error(error.message || "Failed to record accelerator rollout operator-task request");
  }
}
