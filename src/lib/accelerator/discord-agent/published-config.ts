import {
  normalizeAcceleratorDiscordAgentConfig,
  extractDiscordAgentConfigCandidate,
} from "@/lib/accelerator/discord-agent/schema";
import type {
  AcceleratorDiscordAgentCommandRegistration,
  AcceleratorDiscordAgentConfig,
  AcceleratorDiscordAgentLiveReadiness,
} from "@/lib/accelerator/discord-agent/types";
import { buildFounderPortalStateUpdateColumns } from "@/lib/founder/published-runtime-repository";

type JsonRecord = Record<string, unknown>;

function asRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : {};
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function readDiscordApplicationId() {
  return readString(process.env.DISCORD_APPLICATION_ID)
    ?? readString(process.env.DISCORD_CLIENT_ID);
}

export function readDiscordBotCredentialStatus() {
  return {
    applicationId: readDiscordApplicationId(),
    botTokenReady: Boolean(readString(process.env.DISCORD_BOT_TOKEN)),
    publicKeyReady: Boolean(readString(process.env.DISCORD_PUBLIC_KEY)),
  };
}

export function buildDiscordCommandRegistration(args?: Partial<AcceleratorDiscordAgentCommandRegistration> | null) {
  const config = normalizeAcceleratorDiscordAgentConfig({
    commandRegistration: args ?? {},
  });
  return config.commandRegistration;
}

export function buildDiscordLiveReadiness(args: {
  operatorConnectionReady: boolean;
  founderLinkReady: boolean;
  botCredentialsReady: boolean;
  commandRegistrationReady: boolean;
  checkedAt?: string | null;
}): AcceleratorDiscordAgentLiveReadiness {
  return {
    operatorConnectionReady: args.operatorConnectionReady,
    founderLinkReady: args.founderLinkReady,
    botCredentialsReady: args.botCredentialsReady,
    commandRegistrationReady: args.commandRegistrationReady,
    liveReady: (
      args.operatorConnectionReady
      && args.founderLinkReady
      && args.botCredentialsReady
      && args.commandRegistrationReady
    ),
    lastCheckedAt: args.checkedAt ?? new Date().toISOString(),
  };
}

export function applyDiscordRuntimeState(args: {
  config: AcceleratorDiscordAgentConfig;
  commandRegistration?: Partial<AcceleratorDiscordAgentCommandRegistration> | null;
  operatorConnectionReady: boolean;
}) {
  const botStatus = readDiscordBotCredentialStatus();
  const nextCommandRegistration = normalizeAcceleratorDiscordAgentConfig({
    ...args.config,
    commandRegistration: {
      ...args.config.commandRegistration,
      ...(args.commandRegistration ?? {}),
      commandNames: args.commandRegistration?.commandNames ?? args.config.commandRegistration.commandNames,
    },
  }).commandRegistration;

  const liveReadiness = buildDiscordLiveReadiness({
    operatorConnectionReady: args.operatorConnectionReady,
    founderLinkReady: Boolean(args.config.linkedDiscordUserId),
    botCredentialsReady: Boolean(botStatus.applicationId && botStatus.botTokenReady && botStatus.publicKeyReady),
    commandRegistrationReady: nextCommandRegistration.status === "registered",
  });

  return normalizeAcceleratorDiscordAgentConfig({
    ...args.config,
    commandRegistration: nextCommandRegistration,
    liveReadiness,
  });
}

export function mergeDiscordAgentConfigIntoPortalState(args: {
  portalState: unknown;
  config: AcceleratorDiscordAgentConfig;
}) {
  const currentState = asRecord(args.portalState);
  return {
    ...currentState,
    discordAgentConfig: args.config,
  };
}

export function resolvePersistedDiscordAgentConfig(value: unknown) {
  const candidate = extractDiscordAgentConfigCandidate(value);
  return candidate === null
    ? null
    : normalizeAcceleratorDiscordAgentConfig(candidate);
}

export function buildAcceleratorPortalStateUpdateColumns(args: {
  portalState: unknown;
  portalStateGated?: unknown;
  portalName?: string | null;
  updatedAt?: string | null;
}) {
  return buildFounderPortalStateUpdateColumns(args);
}
