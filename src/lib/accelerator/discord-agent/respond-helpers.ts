import { generateTextCompletion } from "@/lib/ai/client";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildAcceleratorPortfolioPacketContext,
} from "@/lib/accelerator/assistant/portfolio-assistant";
import { parseAcceleratorPublishedSnapshot } from "@/lib/accelerator/published-snapshot";
import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";
import type { DiscordWebhookInstallationResolution } from "@/lib/accelerator/discord-agent/resolve-installation";
import {
  buildDiscordFounderSummaryAnswer,
  buildDiscordStartupHelpAnswer,
} from "@/lib/accelerator/discord-agent/help";
import type { DiscordAgentAuditEntry } from "@/lib/accelerator/discord-agent/audit";
import type {
  DiscordCreateMessagePayload,
  DiscordInteractionResponsePayload,
} from "@/lib/accelerator/discord-agent/format";
import { answerDiscordNetworkingQuestion } from "@/lib/accelerator/discord-agent/search";
import {
  buildDiscordAgentSystemPrompt,
  type DiscordAgentScope,
} from "@/lib/accelerator/discord-agent/prompt";

const DISCORD_API_BASE = "https://discord.com/api/v10";

export type ReadyDiscordInstallation = Extract<DiscordWebhookInstallationResolution, { status: "ready" }>;

export type DiscordMessageCreateEvent = {
  id: string;
  channel_id: string;
  guild_id?: string;
  author: {
    id: string;
    username: string;
  };
  content: string;
  mentions: Array<{ id: string; username: string }>;
};

export type DiscordApplicationCommand = {
  id: string;
  application_id: string;
  user_id?: string;
  guild_id?: string;
  channel_id?: string;
  data?: {
    name?: string;
    options?: Array<{ name?: string; value?: unknown }>;
  };
};

export type DiscordAgentReplyResult =
  | {
      handled: false;
    }
  | {
      handled: true;
      answer: string;
      scope: DiscordAgentScope;
      payload: DiscordCreateMessagePayload | DiscordInteractionResponsePayload;
      audit: DiscordAgentAuditEntry;
    };

function hasAiProviderConfigured() {
  return Boolean(process.env.OPENAI_API_KEY || process.env.ANTHROPIC_API_KEY);
}

export function resolvePublishedDataPack(installation: ReadyDiscordInstallation): AcceleratorDataPack | null {
  const snapshot = parseAcceleratorPublishedSnapshot(installation.runtimeConfig.publishedPortalState);
  return snapshot?.acceleratorDataPack ?? null;
}

export async function generateDiscordAgentAnswer(args: {
  db: SupabaseClient;
  installation: ReadyDiscordInstallation;
  dataPack: AcceleratorDataPack;
  scope: DiscordAgentScope;
  prompt: string;
}) {
  if (args.scope === "general_directory_question") {
    return (await answerDiscordNetworkingQuestion({
      db: args.db,
      tenantSlug: args.installation.runtimeConfig.tenantSlug,
      currentPortalId: args.installation.engagementId,
      dataPack: args.dataPack,
      query: args.prompt,
      limit: 3,
    })).answer;
  }

  if (args.scope === "startup_advice") {
    return buildDiscordStartupHelpAnswer(args.dataPack);
  }

  if (!hasAiProviderConfigured()) {
    return buildDiscordFounderSummaryAnswer(args.dataPack);
  }

  try {
    const packetContext = buildAcceleratorPortfolioPacketContext(args.dataPack);
    const completion = await generateTextCompletion({
      tenantId: null,
      purpose: "discord_agent_readonly_chat",
      temperature: 0.2,
      maxTokens: 260,
      preferredProviders: ["openai", "anthropic"],
      modelByProvider: {
        openai: process.env.OPENAI_PORTAL_ASSISTANT_MODEL || "gpt-4o-mini",
      },
      metadata: {
        route: "/api/webhooks/discord",
        engagementId: args.installation.engagementId,
        integrationId: args.installation.integrationId,
        scope: args.scope,
      },
      systemPrompt: buildDiscordAgentSystemPrompt({
        scope: args.scope,
        dataPack: args.dataPack,
        packetContext,
        promptOverrides: args.installation.runtimeConfig.discordAgentConfig.promptOverrides,
      }),
      messages: [
        {
          role: "user",
          content: args.prompt,
        },
      ],
    });

    return completion.text;
  } catch (error) {
    console.error("Discord agent: failed to generate AI answer:", error);
    return buildDiscordFounderSummaryAnswer(args.dataPack);
  }
}

export async function postDiscordChannelReply(args: {
  channelId: string;
  payload: DiscordCreateMessagePayload;
}) {
  const botToken = process.env.DISCORD_BOT_TOKEN;
  if (!botToken) {
    return false;
  }

  const response = await fetch(`${DISCORD_API_BASE}/channels/${args.channelId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bot ${botToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args.payload),
  });

  return response.ok;
}
