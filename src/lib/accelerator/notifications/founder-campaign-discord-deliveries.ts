import type { AdminDb } from "@/lib/supabase/admin";
import type { TrustPolicyAuditContext } from "@/lib/accelerator/trust-policy";
import { enqueueFounderCampaignDispatchJob } from "@/lib/queue/wrappers";
import type {
  FounderNotificationCampaign,
} from "./founder-campaigns";
import {
  buildDiscordDeliveryRows,
  loadPortalAccessRows,
  readString,
  type FounderCampaignDiscordQueueResult,
  type FounderCampaignDiscordResolvedTarget,
} from "./founder-campaign-discord-deliveries-shared";

export {
  resolveFounderNotificationCampaignDiscordTargets,
} from "./founder-campaign-discord-deliveries-resolve";
export {
  sendFounderNotificationCampaignDiscordMessage,
} from "./founder-campaign-discord-deliveries-send";
export type {
  DiscordFounderCampaignSendResult,
  FounderCampaignDiscordQueueResult,
  FounderCampaignDiscordResolvedTarget,
} from "./founder-campaign-discord-deliveries-shared";

export async function queueFounderNotificationCampaignDiscordDeliveries(args: {
  db: AdminDb;
  campaign: FounderNotificationCampaign;
  targets: readonly FounderCampaignDiscordResolvedTarget[];
  tenantName: string;
  tenantSlug: string;
  tenantHostname?: string | null;
  actorUserId: string;
  currentHost?: string | null;
  policyContext?: TrustPolicyAuditContext;
}): Promise<FounderCampaignDiscordQueueResult> {
  const tenantHostname = readString(args.tenantHostname) ?? `${args.tenantSlug}.coarray.com`;
  const portalAccessByPortalId = await loadPortalAccessRows({
    db: args.db,
    tenantId: args.campaign.tenantId,
    portalIds: args.targets.map((target) => target.portalId),
  });

  const rows = buildDiscordDeliveryRows({
    campaign: args.campaign,
    targets: args.targets,
    tenantName: args.tenantName,
    tenantHostname,
    actorUserId: args.actorUserId,
    portalAccessByPortalId,
    currentHost: args.currentHost ?? null,
    policyContext: args.policyContext ?? null,
  });

  const queuedRows = rows.filter((row) => row.status === "pending");
  const skippedRows = rows.filter((row) => row.status === "skipped");
  if (queuedRows.length === 0) {
    throw new Error("No founder campaign recipients had a valid Discord delivery path");
  }

  const { error: insertError } = await args.db
    .from("accelerator_founder_campaign_deliveries")
    .insert(rows);

  if (insertError) {
    throw new Error(insertError.message || "Failed to save founder Discord campaign deliveries");
  }

  try {
    const jobResult = await enqueueFounderCampaignDispatchJob(args.db, {
      tenantId: args.campaign.tenantId,
      campaignId: args.campaign.id,
      scheduledFor: queuedRows[0]?.scheduled_for ?? null,
    });

    return {
      deliveryCount: rows.length,
      queuedDeliveries: queuedRows.length,
      skippedDeliveries: skippedRows.length,
      jobId: jobResult.jobId,
      scheduledFor: jobResult.scheduledFor,
      deliveryIds: rows.map((row) => row.id),
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to queue founder campaign dispatch job";

    await args.db
      .from("accelerator_founder_campaign_deliveries")
      .update({
        status: "failed",
        error_message: message,
        processed_at: new Date().toISOString(),
      })
      .eq("tenant_id", args.campaign.tenantId)
      .eq("campaign_id", args.campaign.id)
      .eq("channel", "discord")
      .eq("status", "pending");

    throw error;
  }
}
