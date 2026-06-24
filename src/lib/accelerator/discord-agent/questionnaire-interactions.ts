import type { AdminDb } from "@/lib/supabase/admin";
import { dispatchFounderQuestionnaireSubmission } from "@/lib/accelerator/portfolio/dispatch-founder-questionnaire-submission";
import type { DiscordWebhookInstallationResolution } from "@/lib/accelerator/discord-agent/resolve-installation";
import {
  buildDiscordInteractionResponsePayload,
  type DiscordInteractionResponsePayload,
  type DiscordModalInteractionResponsePayload,
} from "@/lib/accelerator/discord-agent/format";
import {
  buildDiscordQuestionnaireModal,
  extractDiscordModalAnswers,
  parseDiscordQuestionnaireCustomId,
  supportsDiscordQuestionnaireModal,
} from "@/lib/accelerator/discord-agent/interactions";
import { resolveDiscordFounderDeliveryContext } from "@/lib/accelerator/discord-agent/reply-context";
import {
  loadFounderPortalActivitySnapshot,
  type FounderPortalActivitySnapshot,
} from "@/lib/accelerator/founder-portal-session";
import {
  loadAcceleratorPortalContext,
  type AcceleratorPortalContext,
} from "@/lib/accelerator/update-packet/service";

type ReadyDiscordInstallation = Extract<DiscordWebhookInstallationResolution, { status: "ready" }>;

type DiscordInteractionUser = {
  id?: string;
  username?: string;
};

type DiscordQuestionnaireInteraction = {
  id: string;
  guild_id?: string;
  channel_id?: string;
  message?: {
    id?: string;
  };
  member?: {
    user?: DiscordInteractionUser;
  };
  user?: DiscordInteractionUser;
  data?: {
    custom_id?: string;
    components?: unknown;
  };
};

export type DiscordQuestionnaireInteractionResult =
  | {
      handled: false;
    }
  | {
      handled: true;
      payload: DiscordInteractionResponsePayload | DiscordModalInteractionResponsePayload;
    };

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function buildTextReply(content: string): DiscordInteractionResponsePayload {
  return buildDiscordInteractionResponsePayload({ content });
}

export async function maybeHandleDiscordQuestionnaireInteraction(args: {
  db: AdminDb;
  installation: ReadyDiscordInstallation;
  interaction: DiscordQuestionnaireInteraction;
}): Promise<DiscordQuestionnaireInteractionResult> {
  const parsedCustomId = parseDiscordQuestionnaireCustomId(args.interaction.data?.custom_id);
  if (!parsedCustomId) {
    return { handled: false };
  }

  const sourceUserId = readString(args.interaction.member?.user?.id) ?? readString(args.interaction.user?.id);
  const sourceUsername = readString(args.interaction.member?.user?.username) ?? readString(args.interaction.user?.username);
  const channelId = readString(args.interaction.channel_id);

  if (!sourceUserId || !sourceUsername || !channelId) {
    return {
      handled: true,
      payload: buildTextReply("I couldn't resolve this founder identity in Discord. Open the portal link from the request instead."),
    };
  }

  const contextResolution = await resolveDiscordFounderDeliveryContext({
    db: args.db,
    installation: args.installation,
    deliveryId: parsedCustomId.deliveryId,
    source: {
      sourceMessageId: args.interaction.id,
      sourceUserId,
      sourceUsername,
      replyToMessageId: readString(args.interaction.message?.id) ?? parsedCustomId.deliveryId,
      channelId,
      guildId: readString(args.interaction.guild_id),
    },
  });

  if (contextResolution.status === "blocked") {
    return {
      handled: true,
      payload: buildTextReply("This Discord action is only available to the linked founder in the dedicated founder channel."),
    };
  }

  if (contextResolution.status !== "matched") {
    return {
      handled: true,
      payload: buildTextReply("I couldn't match this Discord action to a live founder request. Open the portal link from the original message instead."),
    };
  }

  const questionnaire = contextResolution.context.questionnaire;
  if (!questionnaire) {
    return {
      handled: true,
      payload: buildTextReply(
        contextResolution.context.actionUrl
          ? `Open your founder portal to complete this request: ${contextResolution.context.actionUrl}`
          : "Open your founder portal to complete this request.",
      ),
    };
  }

  if (parsedCustomId.kind === "open") {
    if (!supportsDiscordQuestionnaireModal(questionnaire)) {
      return {
        handled: true,
        payload: buildTextReply(
          contextResolution.context.actionUrl
            ? `This questionnaire is better completed in the portal: ${contextResolution.context.actionUrl}`
            : "This questionnaire is better completed in the portal.",
        ),
      };
    }

    return {
      handled: true,
      payload: buildDiscordQuestionnaireModal({
        deliveryId: parsedCustomId.deliveryId,
        questionnaire,
      }),
    };
  }

  if (!supportsDiscordQuestionnaireModal(questionnaire)) {
    return {
      handled: true,
      payload: buildTextReply(
        contextResolution.context.actionUrl
          ? `This questionnaire is better completed in the portal: ${contextResolution.context.actionUrl}`
          : "This questionnaire is better completed in the portal.",
      ),
    };
  }

  let context: AcceleratorPortalContext | null = null;
  let activitySnapshot: FounderPortalActivitySnapshot | null = null;
  try {
    context = await loadAcceleratorPortalContext({
      db: args.db,
      tenantId: contextResolution.context.tenantId,
      portalId: contextResolution.context.portalId,
    });

    if (!context) {
      return {
        handled: true,
        payload: buildTextReply("I couldn't load the matching founder request for this questionnaire."),
      };
    }

    activitySnapshot = await loadFounderPortalActivitySnapshot({
      db: args.db,
      context,
      portalId: contextResolution.context.portalId,
    });
  } catch {
    return {
      handled: true,
      payload: buildTextReply("I couldn't load the matching founder request for this questionnaire."),
    };
  }

  if (!context || !activitySnapshot) {
    return {
      handled: true,
      payload: buildTextReply("I couldn't load the matching founder request for this questionnaire."),
    };
  }

  const request = activitySnapshot.requestInbox.find((entry) => (
    entry.campaignId === contextResolution.context.campaignId
    && entry.questionnaireId === questionnaire.id
  ));

  if (!request) {
    return {
      handled: true,
      payload: buildTextReply("I couldn't match this modal submission to the original founder request."),
    };
  }

  try {
    await dispatchFounderQuestionnaireSubmission({
      db: args.db,
      context,
      request,
      questionnaire,
      answers: extractDiscordModalAnswers(args.interaction.data?.components),
      actorId: sourceUserId,
      actorType: "system",
      submittedByActorType: "founder",
      submissionChannel: "discord",
      metadata: {
        source: "discord_modal_submit",
        discordReply: {
          deliveryId: contextResolution.context.deliveryId,
          sourceMessageId: args.interaction.id,
          replyToMessageId: contextResolution.context.replyToMessageId,
          sourceUserId,
          sourceUsername,
          discordChannelId: channelId,
          discordGuildId: contextResolution.context.guildId,
          expectedDiscordUserId: contextResolution.context.expectedDiscordUserId,
        },
      },
    });
  } catch (error) {
    return {
      handled: true,
      payload: buildTextReply(
        error instanceof Error && error.message
          ? error.message
          : "I couldn't save those questionnaire answers in Discord.",
      ),
    };
  }

  return {
    handled: true,
    payload: buildTextReply("I saved those questionnaire answers. They now appear in your founder portal too."),
  };
}
