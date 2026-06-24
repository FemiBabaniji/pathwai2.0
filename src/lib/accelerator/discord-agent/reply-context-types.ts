import type { FounderEditableWidgetId } from "@/lib/accelerator/founder-profile-draft";
import type { FounderNotificationCampaignPurpose } from "@/lib/accelerator/notifications/founder-campaigns";
import type { FounderQuestionnaireDefinition } from "@/lib/accelerator/portfolio/schema";

export type JsonRecord = Record<string, unknown>;

export type DiscordReplyMessageLike = {
  id: string;
  channel_id: string;
  guild_id?: string;
  content: string;
  author: {
    id: string;
    username: string;
  };
  timestamp: string;
  message_reference?: {
    message_id?: string;
    channel_id?: string;
    guild_id?: string;
  };
  referenced_message?: {
    id?: string;
  } | null;
};

export type DiscordFounderInteractionSource = {
  sourceMessageId: string;
  sourceUserId: string;
  sourceUsername: string;
  replyToMessageId: string;
  channelId: string;
  guildId: string | null;
};

export type FounderCampaignDeliveryRow = {
  id: string;
  tenant_id: string;
  portal_id: string;
  campaign_id: string;
  campaign_purpose: FounderNotificationCampaignPurpose;
  channel: "email" | "discord";
  notification_key: string;
  founder_name?: string | null;
  startup_name: string;
  portal_slug: string;
  target_widget_id?: string | null;
  rationale?: string | null;
  action_url?: string | null;
  subject: string;
  body_text: string;
  provider_message_id?: string | null;
  metadata_json?: unknown;
};

export type DiscordFounderReplyContext = {
  deliveryId: string;
  tenantId: string;
  portalId: string;
  campaignId: string;
  campaignPurpose: FounderNotificationCampaignPurpose;
  notificationKey: string;
  portalSlug: string;
  founderName: string | null;
  startupName: string;
  targetWidgetId: FounderEditableWidgetId | null;
  rationale: string | null;
  actionUrl: string | null;
  subject: string;
  bodyText: string;
  questionnaire: FounderQuestionnaireDefinition | null;
  sourceMessageId: string;
  sourceUserId: string;
  sourceUsername: string;
  replyToMessageId: string;
  channelId: string;
  guildId: string | null;
  expectedDiscordUserId: string | null;
};

export type DiscordFounderReplyContextResolution =
  | {
      status: "none";
      reason:
        | "not_a_reply"
        | "no_campaign_delivery"
        | "campaign_message_missing"
        | "provider_message_missing";
    }
  | {
      status: "blocked";
      reason: "author_mismatch" | "channel_mismatch" | "guild_mismatch";
      context: DiscordFounderReplyContext;
    }
  | {
      status: "matched";
      context: DiscordFounderReplyContext;
    };
