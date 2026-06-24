import { resolveAcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/schema";
import type { AcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/types";
import type { PortfolioFounderRequestPurpose } from "@/lib/accelerator/portfolio/schema";
import type {
  FounderNotificationCampaign,
  FounderNotificationCampaignPurpose,
  FounderNotificationCampaignTarget,
} from "@/lib/accelerator/notifications/founder-campaigns";

export type DiscordFounderCampaignRecipientResolution = {
  deliverable: boolean;
  discordUserId: string | null;
  discordChannelId: string | null;
  discordGuildId: string | null;
  reason: string | null;
};

type DiscordFounderCampaignPurpose = Extract<
  FounderNotificationCampaignPurpose,
  PortfolioFounderRequestPurpose
>;

const DISCORD_FOUNDATION_PURPOSES = new Set<DiscordFounderCampaignPurpose>([
  "update_request",
  "context_refresh",
  "stale_profile_nudge",
]);

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function humanizeWidgetId(value: string | null | undefined) {
  const normalized = readString(value);
  if (!normalized) return null;
  return normalized.replace(/[_-]+/g, " ");
}

function buildQuestionnaireAnswerHint(type: NonNullable<FounderNotificationCampaign["questionnaire"]>["questions"][number]["type"]) {
  switch (type) {
    case "number":
      return "123";
    case "date":
      return "YYYY-MM-DD";
    case "multi_select":
      return "option one, option two";
    default:
      return "your answer";
  }
}

function resolveDiscordUserIdForPortal(args: {
  config: AcceleratorDiscordAgentConfig;
  portalId: string;
  portalSlug: string;
}) {
  if (args.config.linkedDiscordUserId) {
    return args.config.linkedDiscordUserId;
  }

  for (const [userId, mappedPortal] of Object.entries(args.config.identityResolution.discordUserPortalMap)) {
    if (mappedPortal === args.portalId || mappedPortal === args.portalSlug) {
      return userId;
    }
  }

  return null;
}

export function supportsFounderCampaignDiscordDelivery(purpose: FounderNotificationCampaignPurpose) {
  return isDiscordFounderCampaignPurpose(purpose);
}

function isDiscordFounderCampaignPurpose(
  purpose: FounderNotificationCampaignPurpose,
): purpose is DiscordFounderCampaignPurpose {
  return DISCORD_FOUNDATION_PURPOSES.has(purpose as DiscordFounderCampaignPurpose);
}

export function resolveDiscordFounderCampaignRecipient(args: {
  purpose: FounderNotificationCampaignPurpose;
  portalId: string;
  portalSlug: string;
  config: AcceleratorDiscordAgentConfig;
}) : DiscordFounderCampaignRecipientResolution {
  if (!isDiscordFounderCampaignPurpose(args.purpose)) {
    return {
      deliverable: false,
      discordUserId: null,
      discordChannelId: null,
      discordGuildId: null,
      reason: "Discord delivery only supports update-driven founder campaigns.",
    };
  }

  if (!args.config.enabled) {
    return {
      deliverable: false,
      discordUserId: null,
      discordChannelId: null,
      discordGuildId: null,
      reason: "Published Discord agent is disabled for this founder portal.",
    };
  }

  if (!args.config.updateRequests.enabled) {
    return {
      deliverable: false,
      discordUserId: null,
      discordChannelId: null,
      discordGuildId: null,
      reason: "Discord update requests are disabled for this founder portal.",
    };
  }

  if (!args.config.updateRequests.allowedPurposes.includes(args.purpose)) {
    return {
      deliverable: false,
      discordUserId: null,
      discordChannelId: null,
      discordGuildId: null,
      reason: "This founder portal does not allow the selected campaign purpose over Discord.",
    };
  }

  const discordGuildId = readString(args.config.guildId);
  const discordChannelId = readString(args.config.channelIds[0]);
  const discordUserId = resolveDiscordUserIdForPortal({
    config: args.config,
    portalId: args.portalId,
    portalSlug: args.portalSlug,
  });

  if (!discordGuildId) {
    return {
      deliverable: false,
      discordUserId: null,
      discordChannelId: null,
      discordGuildId: null,
      reason: "Published Discord agent is missing a guild binding.",
    };
  }

  if (!discordChannelId) {
    return {
      deliverable: false,
      discordUserId: null,
      discordChannelId: null,
      discordGuildId,
      reason: "Published Discord agent is missing a target channel.",
    };
  }

  if (!discordUserId) {
    return {
      deliverable: false,
      discordUserId: null,
      discordChannelId,
      discordGuildId,
      reason: "No mapped Discord member was found for this founder portal.",
    };
  }

  return {
    deliverable: true,
    discordUserId,
    discordChannelId,
    discordGuildId,
    reason: null,
  };
}

export function resolveDiscordFounderCampaignRecipientFromPublishedState(args: {
  purpose: FounderNotificationCampaignPurpose;
  portalId: string;
  portalSlug: string;
  publishedState: unknown;
}) {
  const config = resolveAcceleratorDiscordAgentConfig(args.publishedState);
  return resolveDiscordFounderCampaignRecipient({
    purpose: args.purpose,
    portalId: args.portalId,
    portalSlug: args.portalSlug,
    config,
  });
}

export function buildDiscordFounderCampaignMessage(args: {
  campaign: FounderNotificationCampaign;
  target: FounderNotificationCampaignTarget;
  actionUrl: string;
  discordUserId: string;
}) {
  const mention = `<@${args.discordUserId}>`;
  const purposeLead = args.campaign.purpose === "stale_profile_nudge"
    ? `BFN update request for ${args.target.startupName}: your networking profile needs a quick refresh.`
    : args.campaign.purpose === "context_refresh"
      ? `BFN context refresh for ${args.target.startupName}.`
      : `BFN update request for ${args.target.startupName}.`;
  const widgetFocus = humanizeWidgetId(args.target.targetWidgetId);
  const questionnaireFormat = args.campaign.questionnaire
    ? [
        "Reply in this exact format if you want to answer here:",
        ...args.campaign.questionnaire.questions.map((question) => (
          `${question.label}: ${buildQuestionnaireAnswerHint(question.type)}`
        )),
      ].join("\n")
    : null;

  return [
    `${mention} ${purposeLead}`,
    args.campaign.subject,
    args.campaign.body,
    args.target.rationale ? `Why now: ${args.target.rationale}` : null,
    widgetFocus ? `Best place to focus: ${widgetFocus}.` : null,
    questionnaireFormat,
    args.campaign.questionnaire
      ? `Use the Discord button for a short native form when it appears, or open your portal: ${args.actionUrl}`
      : `Reply here with your update, or open your portal: ${args.actionUrl}`,
  ].filter(Boolean).join("\n\n");
}
