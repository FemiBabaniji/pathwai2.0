import { buildDiscordQuestionnaireMessageComponents } from "@/lib/accelerator/discord-agent/interactions";
import { normalizeFounderQuestionnaireDefinition } from "@/lib/accelerator/questionnaires";
import {
  readString,
  type DiscordFounderCampaignSendResult,
} from "./founder-campaign-discord-deliveries-shared";

const DISCORD_API_BASE = "https://discord.com/api/v10";

export async function sendFounderNotificationCampaignDiscordMessage(args: {
  deliveryId: string;
  bodyText: string;
  actionUrl: string | null;
  discordChannelId: string | null;
  discordGuildId: string | null;
  discordUserId: string | null;
  metadataJson?: Record<string, unknown>;
}): Promise<DiscordFounderCampaignSendResult> {
  if (!args.discordChannelId || !args.discordUserId) {
    return {
      success: false,
      error: "Discord delivery metadata is incomplete for this founder campaign target",
      discordChannelId: args.discordChannelId,
      discordGuildId: args.discordGuildId,
      discordUserId: args.discordUserId,
    };
  }

  const botToken = process.env.DISCORD_BOT_TOKEN;
  if (!botToken) {
    return {
      success: false,
      error: "DISCORD_BOT_TOKEN is not configured",
      discordChannelId: args.discordChannelId,
      discordGuildId: args.discordGuildId,
      discordUserId: args.discordUserId,
    };
  }

  try {
    const response = await fetch(`${DISCORD_API_BASE}/channels/${args.discordChannelId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bot ${botToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        content: args.bodyText,
        allowed_mentions: {
          parse: [],
          users: [args.discordUserId],
        },
        ...(args.actionUrl ? {
          components: buildDiscordQuestionnaireMessageComponents({
            actionUrl: args.actionUrl,
            deliveryId: args.deliveryId,
            questionnaire: normalizeFounderQuestionnaireDefinition(args.metadataJson?.questionnaire),
          }),
        } : {}),
      }),
    });

    if (!response.ok) {
      const message = await response.text().catch(() => response.statusText);
      return {
        success: false,
        error: message || "Discord send failed",
        discordChannelId: args.discordChannelId,
        discordGuildId: args.discordGuildId,
        discordUserId: args.discordUserId,
      };
    }

    const payload = await response.json().catch(() => null) as Record<string, unknown> | null;
    return {
      success: true,
      providerMessageId: readString(payload?.id),
      discordChannelId: args.discordChannelId,
      discordGuildId: args.discordGuildId,
      discordUserId: args.discordUserId,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Discord send failed",
      discordChannelId: args.discordChannelId,
      discordGuildId: args.discordGuildId,
      discordUserId: args.discordUserId,
    };
  }
}
