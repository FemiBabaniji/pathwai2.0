import type { SupabaseClient } from "@supabase/supabase-js";
import { resolveDiscordMemberProfile } from "@/lib/accelerator/discord-agent/resolve-member-profile";
import {
  evaluateDiscordReadTrust,
  filterDiscordAnswerDisclosure,
} from "@/lib/accelerator/discord-agent/trust";
import { buildDiscordAgentAuditEntry } from "@/lib/accelerator/discord-agent/audit";
import {
  buildDiscordCapabilityDisabledAnswer,
} from "@/lib/accelerator/discord-agent/help";
import {
  buildDiscordCreateMessagePayload,
  buildDiscordInteractionResponsePayload,
  type DiscordCreateMessagePayload,
} from "@/lib/accelerator/discord-agent/format";
import {
  classifyDiscordAgentIntent,
  extractDiscordInteractionPrompt,
  isSupportedDiscordCommand,
  shouldHandleDiscordMessage,
  stripDiscordAgentInvocation,
} from "@/lib/accelerator/discord-agent/prompt";
import {
  generateDiscordAgentAnswer,
  postDiscordChannelReply,
  resolvePublishedDataPack,
  type DiscordAgentReplyResult,
  type DiscordApplicationCommand,
  type DiscordMessageCreateEvent,
  type ReadyDiscordInstallation,
} from "./respond-helpers";

async function buildDiscordAgentReply(args: {
  db: SupabaseClient;
  installation: ReadyDiscordInstallation;
  authorId: string;
  prompt: string;
  replyToMessageId?: string | null;
  interactionMode: "message" | "interaction";
}) : Promise<DiscordAgentReplyResult> {
  const dataPack = resolvePublishedDataPack(args.installation);
  if (!dataPack) {
    return { handled: false };
  }

  const intent = classifyDiscordAgentIntent({
    prompt: args.prompt,
    config: args.installation.runtimeConfig.discordAgentConfig,
  });

  if (!intent.handled || !intent.scope) {
    return { handled: false };
  }

  const resolution = await resolveDiscordMemberProfile({
    db: args.db,
    tenantSlug: args.installation.runtimeConfig.tenantSlug,
    currentPortalId: args.installation.engagementId,
    dataPack,
    config: args.installation.runtimeConfig.discordAgentConfig,
    authorId: args.authorId,
    prompt: intent.normalizedPrompt,
    scope: intent.scope,
  });

  const trustDecision = evaluateDiscordReadTrust({
    prompt: intent.normalizedPrompt,
    config: args.installation.runtimeConfig.discordAgentConfig,
    resolution,
    scope: intent.scope,
  });

  if (!trustDecision.allowed) {
    const blockedAnswer = trustDecision.fallbackReply
      ?? "I can help with published founder context here, but I can't answer that request safely in Discord.";
    return {
      handled: true,
      answer: blockedAnswer,
      scope: intent.scope,
      payload: args.interactionMode === "interaction"
        ? buildDiscordInteractionResponsePayload({ content: blockedAnswer })
        : buildDiscordCreateMessagePayload({
            content: blockedAnswer,
            replyToMessageId: args.replyToMessageId ?? null,
          }),
      audit: buildDiscordAgentAuditEntry({
        resolution,
        reasons: trustDecision.reasons,
        blockedFields: trustDecision.blockedFields,
      }),
    };
  }

  const rawAnswer = intent.supported
    ? await generateDiscordAgentAnswer({
        db: args.db,
        installation: args.installation,
        dataPack,
        scope: intent.scope,
        prompt: intent.normalizedPrompt,
      })
    : buildDiscordCapabilityDisabledAnswer({
        scope: intent.scope,
        dataPack,
      });

  const filteredAnswer = filterDiscordAnswerDisclosure({
    answer: rawAnswer,
    dataPack,
  });

  return {
    handled: true,
    answer: filteredAnswer.answer,
    scope: intent.scope,
    payload: args.interactionMode === "interaction"
      ? buildDiscordInteractionResponsePayload({ content: filteredAnswer.answer })
      : buildDiscordCreateMessagePayload({
          content: filteredAnswer.answer,
          replyToMessageId: args.replyToMessageId ?? null,
        }),
    audit: buildDiscordAgentAuditEntry({
      resolution,
      redactions: filteredAnswer.redactions,
    }),
  };
}

export async function maybeRespondToDiscordMessage(args: {
  db: SupabaseClient;
  installation: ReadyDiscordInstallation;
  message: DiscordMessageCreateEvent;
}): Promise<DiscordAgentReplyResult> {
  const config = args.installation.runtimeConfig.discordAgentConfig;
  const botId = process.env.DISCORD_BOT_ID ?? null;

  if (!shouldHandleDiscordMessage({
    content: args.message.content,
    mentions: args.message.mentions,
    botId,
    config,
  })) {
    return { handled: false };
  }

  const prompt = stripDiscordAgentInvocation({
    content: args.message.content,
    botId,
    mentionTriggers: config.mentionTriggers,
  });

  const reply = await buildDiscordAgentReply({
    db: args.db,
    installation: args.installation,
    authorId: args.message.author.id,
    prompt,
    replyToMessageId: args.message.id,
    interactionMode: "message",
  });

  if (!reply.handled) {
    return reply;
  }

  try {
    await postDiscordChannelReply({
      channelId: args.message.channel_id,
      payload: reply.payload as DiscordCreateMessagePayload,
    });
  } catch (error) {
    console.error("Discord agent: failed to post channel reply:", error);
  }

  return reply;
}

export async function maybeRespondToDiscordInteraction(args: {
  db: SupabaseClient;
  installation: ReadyDiscordInstallation;
  interaction: DiscordApplicationCommand;
}): Promise<DiscordAgentReplyResult> {
  const commandName = args.interaction.data?.name ?? "";
  const config = args.installation.runtimeConfig.discordAgentConfig;

  if (!isSupportedDiscordCommand({
    commandName,
    config,
  })) {
    return { handled: false };
  }

  const prompt = extractDiscordInteractionPrompt({
    commandName,
    options: args.interaction.data?.options ?? null,
  });

  return buildDiscordAgentReply({
    db: args.db,
    installation: args.installation,
    authorId: args.interaction.user_id ?? args.interaction.id,
    prompt,
    interactionMode: "interaction",
  });
}
