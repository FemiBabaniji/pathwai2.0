import type { AcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/types";
import type {
  DiscordAgentRuntimeScopeValidation,
  DiscordInstallationScope,
  JsonRecord,
} from "./resolve-installation-types";

export type DiscordIntegrationCandidate = {
  id: string;
  engagementId: string;
  autoIngest: boolean;
  settings: JsonRecord | null;
};

export type CandidateTenantRow = {
  id?: string | null;
  tenant_id?: string | null;
};

function asRecord(value: unknown): JsonRecord | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : null;
}

export function readDiscordInstallationString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readStringList(value: unknown) {
  if (!Array.isArray(value)) return [];

  return value
    .map((entry) => readDiscordInstallationString(entry))
    .filter((entry): entry is string => Boolean(entry))
    .filter((entry, index, items) => items.indexOf(entry) === index);
}

export function normalizeDiscordIntegrationCandidate(value: unknown): DiscordIntegrationCandidate | null {
  const record = asRecord(value);
  const id = readDiscordInstallationString(record?.id);
  const engagementId = readDiscordInstallationString(record?.engagement_id);

  if (!id || !engagementId) {
    return null;
  }

  return {
    id,
    engagementId,
    autoIngest: record?.auto_ingest === true,
    settings: asRecord(record?.settings),
  };
}

export function installationCouldMatchEvent(args: {
  guildId: string;
  channelId: string;
  scope: DiscordInstallationScope;
}) {
  if (args.scope.guildId && args.scope.guildId !== args.guildId) {
    return false;
  }

  if (args.scope.channelIds.length > 0 && !args.scope.channelIds.includes(args.channelId)) {
    return false;
  }

  return true;
}

export function readDiscordInstallationScope(settings: unknown): DiscordInstallationScope {
  const record = asRecord(settings);
  return {
    guildId: readDiscordInstallationString(record?.discordGuildId),
    channelIds: readStringList(record?.discordChannelIds),
  };
}

export function validateDiscordAgentRuntimeScope(args: {
  guildId: string | null | undefined;
  channelId: string | null | undefined;
  integrationSettings: unknown;
  config: AcceleratorDiscordAgentConfig;
}): DiscordAgentRuntimeScopeValidation {
  const integrationScope = readDiscordInstallationScope(args.integrationSettings);
  const configScope: DiscordInstallationScope = {
    guildId: args.config.guildId,
    channelIds: [...args.config.channelIds],
  };

  if (!args.guildId) {
    return { ok: false, reason: "missing_guild", integrationScope, configScope };
  }
  if (!args.channelId) {
    return { ok: false, reason: "missing_channel", integrationScope, configScope };
  }
  if (!integrationScope.guildId || integrationScope.channelIds.length === 0) {
    return { ok: false, reason: "installation_incomplete", integrationScope, configScope };
  }
  if (integrationScope.guildId !== args.guildId) {
    return { ok: false, reason: "installation_guild_mismatch", integrationScope, configScope };
  }
  if (!integrationScope.channelIds.includes(args.channelId)) {
    return { ok: false, reason: "installation_channel_mismatch", integrationScope, configScope };
  }
  if (!args.config.enabled) {
    return { ok: false, reason: "config_disabled", integrationScope, configScope };
  }
  if (!configScope.guildId || configScope.channelIds.length === 0) {
    return { ok: false, reason: "config_incomplete", integrationScope, configScope };
  }
  if (configScope.guildId !== args.guildId) {
    return { ok: false, reason: "config_guild_mismatch", integrationScope, configScope };
  }
  if (!configScope.channelIds.includes(args.channelId)) {
    return { ok: false, reason: "config_channel_mismatch", integrationScope, configScope };
  }

  return {
    ok: true,
    integrationScope,
    configScope,
  };
}
