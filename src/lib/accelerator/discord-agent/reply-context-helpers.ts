import type { FounderEditableWidgetId } from "@/lib/accelerator/founder-profile-draft";
import { normalizeFounderQuestionnaireDefinition } from "@/lib/accelerator/questionnaires";
import type {
  DiscordFounderInteractionSource,
  DiscordFounderReplyContext,
  DiscordFounderReplyContextResolution,
  DiscordReplyMessageLike,
  FounderCampaignDeliveryRow,
  JsonRecord,
} from "@/lib/accelerator/discord-agent/reply-context-types";

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function asRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : {};
}

function isFounderEditableWidgetId(value: unknown): value is FounderEditableWidgetId {
  return value === "founder_identity"
    || value === "metric_strip"
    || value === "founder_snapshot"
    || value === "venture_summary"
    || value === "program_goals"
    || value === "open_to"
    || value === "contact";
}

export function resolveReplyToMessageId(message: DiscordReplyMessageLike) {
  return readString(message.message_reference?.message_id)
    ?? readString(message.referenced_message?.id)
    ?? null;
}

export function normalizeDeliveryContext(args: {
  row: FounderCampaignDeliveryRow;
  source: DiscordFounderInteractionSource;
}) : DiscordFounderReplyContext | null {
  const metadata = asRecord(args.row.metadata_json);

  if (
    !readString(args.source.replyToMessageId)
    || !readString(args.source.sourceMessageId)
    || !readString(args.source.sourceUserId)
    || !readString(args.source.sourceUsername)
    || !readString(args.source.channelId)
  ) {
    return null;
  }

  return {
    deliveryId: args.row.id,
    tenantId: args.row.tenant_id,
    portalId: args.row.portal_id,
    campaignId: args.row.campaign_id,
    campaignPurpose: args.row.campaign_purpose,
    notificationKey: args.row.notification_key,
    portalSlug: args.row.portal_slug,
    founderName: readString(args.row.founder_name),
    startupName: readString(args.row.startup_name) ?? "Startup",
    targetWidgetId: isFounderEditableWidgetId(args.row.target_widget_id)
      ? args.row.target_widget_id
      : null,
    rationale: readString(args.row.rationale),
    actionUrl: readString(args.row.action_url),
    subject: readString(args.row.subject) ?? "Founder update request",
    bodyText: readString(args.row.body_text) ?? "",
    questionnaire: normalizeFounderQuestionnaireDefinition(metadata.questionnaire),
    sourceMessageId: args.source.sourceMessageId,
    sourceUserId: args.source.sourceUserId,
    sourceUsername: args.source.sourceUsername,
    replyToMessageId: args.source.replyToMessageId,
    channelId: args.source.channelId,
    guildId: args.source.guildId,
    expectedDiscordUserId: readString(metadata.discordUserId),
  };
}

export function normalizeReplyContext(args: {
  row: FounderCampaignDeliveryRow;
  message: DiscordReplyMessageLike;
}) {
  return normalizeDeliveryContext({
    row: args.row,
    source: {
      sourceMessageId: readString(args.message.id) ?? "",
      sourceUserId: readString(args.message.author.id) ?? "",
      sourceUsername: readString(args.message.author.username) ?? "",
      replyToMessageId: resolveReplyToMessageId(args.message) ?? "",
      channelId: readString(args.message.channel_id) ?? "",
      guildId: readString(args.message.guild_id),
    },
  });
}

export function validateResolvedContext(args: {
  context: DiscordFounderReplyContext;
  metadata: JsonRecord;
}) : DiscordFounderReplyContextResolution {
  const expectedChannelId = readString(args.metadata.discordChannelId);
  const expectedGuildId = readString(args.metadata.discordGuildId);

  if (expectedChannelId && expectedChannelId !== args.context.channelId) {
    return {
      status: "blocked",
      reason: "channel_mismatch",
      context: args.context,
    };
  }

  if (expectedGuildId && args.context.guildId && expectedGuildId !== args.context.guildId) {
    return {
      status: "blocked",
      reason: "guild_mismatch",
      context: args.context,
    };
  }

  if (args.context.expectedDiscordUserId && args.context.expectedDiscordUserId !== args.context.sourceUserId) {
    return {
      status: "blocked",
      reason: "author_mismatch",
      context: args.context,
    };
  }

  return {
    status: "matched",
    context: args.context,
  };
}
