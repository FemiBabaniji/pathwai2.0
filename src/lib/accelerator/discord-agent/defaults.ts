import type { AcceleratorDiscordAgentConfig } from "./types";

export const DEFAULT_ACCELERATOR_DISCORD_AGENT_COMMAND_NAMES = ["bfn", "intro", "update"] as const;
export const DEFAULT_ACCELERATOR_DISCORD_AGENT_MENTION_TRIGGERS = ["bfn", "pathwai"] as const;
export const DEFAULT_ACCELERATOR_DISCORD_AGENT_ALLOWED_UPDATE_PURPOSES = [
  "context_refresh",
  "update_request",
  "stale_profile_nudge",
] as const;

export function buildDefaultAcceleratorDiscordAgentConfig(): AcceleratorDiscordAgentConfig {
  return {
    enabled: false,
    tenantSlug: null,
    guildId: null,
    channelIds: [],
    linkedDiscordUserId: null,
    linkedDiscordUsername: null,
    linkedDiscordDisplayName: null,
    linkedDiscordAvatarUrl: null,
    linkedDiscordAt: null,
    replyMode: "mention",
    commandNames: [...DEFAULT_ACCELERATOR_DISCORD_AGENT_COMMAND_NAMES],
    mentionTriggers: [...DEFAULT_ACCELERATOR_DISCORD_AGENT_MENTION_TRIGGERS],
    requireExplicitProfileForSelfQueries: true,
    identityResolution: {
      allowPortalSlugLookup: true,
      allowFounderNameMatch: false,
      allowStartupNameMatch: true,
      discordUserPortalMap: {},
    },
    capabilities: {
      profileSummary: true,
      startupHelp: true,
      networkingSearch: true,
      founderMatching: true,
      mentorMatching: false,
      introRecommendations: true,
      updateRequestHandling: false,
    },
    trustPolicy: {
      audience: "tenant_member",
      usePublishedDataOnly: true,
      allowContactShare: false,
      allowScheduleShare: false,
      escalateAmbiguousIdentity: true,
      escalateSensitiveRequests: true,
    },
    updateRequests: {
      enabled: false,
      allowedPurposes: [...DEFAULT_ACCELERATOR_DISCORD_AGENT_ALLOWED_UPDATE_PURPOSES],
      defaultVisibilityScope: "publishable_to_portal",
      requireFounderConfirmation: true,
      requireOperatorReviewForSensitiveFields: true,
    },
    promptOverrides: {
      persona: null,
      answerStyle: null,
      escalationCopy: null,
    },
    commandRegistration: {
      status: "not_requested",
      guildId: null,
      registeredAt: null,
      lastError: null,
      commandNames: [...DEFAULT_ACCELERATOR_DISCORD_AGENT_COMMAND_NAMES],
    },
    liveReadiness: {
      operatorConnectionReady: false,
      founderLinkReady: false,
      botCredentialsReady: false,
      commandRegistrationReady: false,
      liveReady: false,
      lastCheckedAt: null,
    },
  };
}
