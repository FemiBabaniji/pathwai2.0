import {
  buildDefaultAcceleratorDiscordAgentConfig,
  DEFAULT_ACCELERATOR_DISCORD_AGENT_COMMAND_NAMES,
  DEFAULT_ACCELERATOR_DISCORD_AGENT_MENTION_TRIGGERS,
} from "./defaults";
import type {
  AcceleratorDiscordAgentCapabilities,
  AcceleratorDiscordAgentCommandRegistration,
  AcceleratorDiscordAgentConfig,
  AcceleratorDiscordAgentLiveReadiness,
} from "./types";
import {
  asRecord,
  normalizeIdentityResolution,
  normalizePromptOverrides,
  normalizeTrustPolicy,
  normalizeUpdateRequests,
  readBoolean,
  readReplyMode,
  readString,
  readStringList,
} from "./schema-helpers";

function normalizeCapabilities(
  value: unknown,
  defaults: AcceleratorDiscordAgentCapabilities,
): AcceleratorDiscordAgentCapabilities {
  const record = asRecord(value);
  return {
    profileSummary: readBoolean(record?.profileSummary, defaults.profileSummary),
    startupHelp: readBoolean(record?.startupHelp, defaults.startupHelp),
    networkingSearch: readBoolean(record?.networkingSearch, defaults.networkingSearch),
    founderMatching: readBoolean(record?.founderMatching, defaults.founderMatching),
    mentorMatching: readBoolean(record?.mentorMatching, defaults.mentorMatching),
    introRecommendations: readBoolean(record?.introRecommendations, defaults.introRecommendations),
    updateRequestHandling: readBoolean(record?.updateRequestHandling, defaults.updateRequestHandling),
  };
}

function normalizeCommandRegistration(
  value: unknown,
  defaults: AcceleratorDiscordAgentCommandRegistration,
): AcceleratorDiscordAgentCommandRegistration {
  const record = asRecord(value);
  const status = readString(record?.status);
  return {
    status: status === "registered" || status === "failed" || status === "not_requested"
      ? status
      : defaults.status,
    guildId: readString(record?.guildId) ?? defaults.guildId,
    registeredAt: readString(record?.registeredAt) ?? defaults.registeredAt,
    lastError: readString(record?.lastError) ?? defaults.lastError,
    commandNames: readStringList(record?.commandNames, defaults.commandNames),
  };
}

function normalizeLiveReadiness(
  value: unknown,
  defaults: AcceleratorDiscordAgentLiveReadiness,
): AcceleratorDiscordAgentLiveReadiness {
  const record = asRecord(value);
  return {
    operatorConnectionReady: readBoolean(record?.operatorConnectionReady, defaults.operatorConnectionReady),
    founderLinkReady: readBoolean(record?.founderLinkReady, defaults.founderLinkReady),
    botCredentialsReady: readBoolean(record?.botCredentialsReady, defaults.botCredentialsReady),
    commandRegistrationReady: readBoolean(record?.commandRegistrationReady, defaults.commandRegistrationReady),
    liveReady: readBoolean(record?.liveReady, defaults.liveReady),
    lastCheckedAt: readString(record?.lastCheckedAt) ?? defaults.lastCheckedAt,
  };
}

function looksLikeDiscordAgentConfig(record: Record<string, unknown>) {
  return "enabled" in record
    || "guildId" in record
    || "replyMode" in record
    || "capabilities" in record
    || "trustPolicy" in record
    || "updateRequests" in record;
}

export function extractDiscordAgentConfigCandidate(value: unknown): unknown {
  const record = asRecord(value);
  if (!record) return null;
  if (looksLikeDiscordAgentConfig(record)) return record;

  if (record.discordAgentConfig !== undefined) {
    return record.discordAgentConfig;
  }

  const template = asRecord(record.template);
  if (template?.discordAgentConfig !== undefined) {
    return template.discordAgentConfig;
  }

  const productConfig = asRecord(template?.productConfig);
  const metadata = asRecord(productConfig?.metadata);
  if (metadata?.discordAgentConfig !== undefined) {
    return metadata.discordAgentConfig;
  }

  return null;
}

export function normalizeAcceleratorDiscordAgentConfig(
  value: unknown,
): AcceleratorDiscordAgentConfig {
  const defaults = buildDefaultAcceleratorDiscordAgentConfig();
  const record = asRecord(value);

  return {
    enabled: readBoolean(record?.enabled, defaults.enabled),
    tenantSlug: readString(record?.tenantSlug) ?? defaults.tenantSlug,
    guildId: readString(record?.guildId) ?? defaults.guildId,
    channelIds: readStringList(record?.channelIds, []),
    linkedDiscordUserId: readString(record?.linkedDiscordUserId) ?? defaults.linkedDiscordUserId,
    linkedDiscordUsername: readString(record?.linkedDiscordUsername) ?? defaults.linkedDiscordUsername,
    linkedDiscordDisplayName: readString(record?.linkedDiscordDisplayName) ?? defaults.linkedDiscordDisplayName,
    linkedDiscordAvatarUrl: readString(record?.linkedDiscordAvatarUrl) ?? defaults.linkedDiscordAvatarUrl,
    linkedDiscordAt: readString(record?.linkedDiscordAt) ?? defaults.linkedDiscordAt,
    replyMode: readReplyMode(record?.replyMode, defaults.replyMode),
    commandNames: readStringList(
      record?.commandNames,
      DEFAULT_ACCELERATOR_DISCORD_AGENT_COMMAND_NAMES,
    ),
    mentionTriggers: readStringList(
      record?.mentionTriggers,
      DEFAULT_ACCELERATOR_DISCORD_AGENT_MENTION_TRIGGERS,
    ),
    requireExplicitProfileForSelfQueries: readBoolean(
      record?.requireExplicitProfileForSelfQueries,
      defaults.requireExplicitProfileForSelfQueries,
    ),
    identityResolution: normalizeIdentityResolution(
      record?.identityResolution,
      defaults.identityResolution,
    ),
    capabilities: normalizeCapabilities(record?.capabilities, defaults.capabilities),
    trustPolicy: normalizeTrustPolicy(record?.trustPolicy, defaults.trustPolicy),
    updateRequests: normalizeUpdateRequests(record?.updateRequests, defaults.updateRequests),
    promptOverrides: normalizePromptOverrides(record?.promptOverrides, defaults.promptOverrides),
    commandRegistration: normalizeCommandRegistration(
      record?.commandRegistration,
      defaults.commandRegistration,
    ),
    liveReadiness: normalizeLiveReadiness(record?.liveReadiness, defaults.liveReadiness),
  };
}

export function resolveAcceleratorDiscordAgentConfig(value: unknown): AcceleratorDiscordAgentConfig {
  return normalizeAcceleratorDiscordAgentConfig(extractDiscordAgentConfigCandidate(value));
}
