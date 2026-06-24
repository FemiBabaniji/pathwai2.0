import type { DiscordWebhookInstallationResolution } from "@/lib/accelerator/discord-agent/resolve-installation";
import {
  asRecord,
  normalizeDeliveryContext,
  normalizeReplyContext,
  readString,
  resolveReplyToMessageId,
  validateResolvedContext,
} from "@/lib/accelerator/discord-agent/reply-context-helpers";
import type {
  DiscordFounderInteractionSource,
  DiscordFounderReplyContextResolution,
  DiscordReplyMessageLike,
  FounderCampaignDeliveryRow,
} from "@/lib/accelerator/discord-agent/reply-context-types";
import type { AdminDb } from "@/lib/supabase/admin";
export type {
  DiscordFounderInteractionSource,
  DiscordFounderReplyContext,
  DiscordFounderReplyContextResolution,
} from "@/lib/accelerator/discord-agent/reply-context-types";

export async function resolveDiscordFounderReplyContext(args: {
  db: AdminDb;
  installation: Extract<DiscordWebhookInstallationResolution, { status: "ready" }>;
  message: DiscordReplyMessageLike;
}) : Promise<DiscordFounderReplyContextResolution> {
  const replyToMessageId = resolveReplyToMessageId(args.message);
  if (!replyToMessageId) {
    return {
      status: "none",
      reason: "not_a_reply",
    };
  }

  const { data, error } = await args.db
    .from("accelerator_founder_campaign_deliveries")
    .select("id, tenant_id, portal_id, campaign_id, campaign_purpose, channel, notification_key, founder_name, startup_name, portal_slug, target_widget_id, rationale, action_url, subject, body_text, provider_message_id, metadata_json")
    .eq("portal_id", args.installation.engagementId)
    .eq("channel", "discord")
    .eq("provider_message_id", replyToMessageId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to resolve Discord founder reply context");
  }

  const row = (data ?? null) as FounderCampaignDeliveryRow | null;
  if (!row) {
    return {
      status: "none",
      reason: "no_campaign_delivery",
    };
  }

  if (!readString(row.provider_message_id)) {
    return {
      status: "none",
      reason: "provider_message_missing",
    };
  }

  const context = normalizeReplyContext({
    row,
    message: args.message,
  });
  if (!context) {
    return {
      status: "none",
      reason: "campaign_message_missing",
    };
  }

  return validateResolvedContext({
    context,
    metadata: asRecord(row.metadata_json),
  });
}

export async function resolveDiscordFounderDeliveryContext(args: {
  db: AdminDb;
  installation: Extract<DiscordWebhookInstallationResolution, { status: "ready" }>;
  deliveryId: string;
  source: DiscordFounderInteractionSource;
}) : Promise<DiscordFounderReplyContextResolution> {
  const { data, error } = await args.db
    .from("accelerator_founder_campaign_deliveries")
    .select("id, tenant_id, portal_id, campaign_id, campaign_purpose, channel, notification_key, founder_name, startup_name, portal_slug, target_widget_id, rationale, action_url, subject, body_text, provider_message_id, metadata_json")
    .eq("portal_id", args.installation.engagementId)
    .eq("channel", "discord")
    .eq("id", args.deliveryId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to resolve Discord founder delivery context");
  }

  const row = (data ?? null) as FounderCampaignDeliveryRow | null;
  if (!row) {
    return {
      status: "none",
      reason: "no_campaign_delivery",
    };
  }

  const context = normalizeDeliveryContext({
    row,
    source: args.source,
  });
  if (!context) {
    return {
      status: "none",
      reason: "campaign_message_missing",
    };
  }

  return validateResolvedContext({
    context,
    metadata: asRecord(row.metadata_json),
  });
}
