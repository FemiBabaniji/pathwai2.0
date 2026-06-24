import type { LoadedAcceleratorDiscordAgentRuntimeConfig } from "@/lib/accelerator/discord-agent/load-config";

export type JsonRecord = Record<string, unknown>;

export type DiscordInstallationScope = {
  guildId: string | null;
  channelIds: string[];
};

export type DiscordAgentRuntimeScopeValidationReason =
  | "tenant_connection_missing"
  | "tenant_connection_revoked"
  | "tenant_install_missing"
  | "tenant_install_guild_mismatch"
  | "missing_guild"
  | "missing_channel"
  | "installation_incomplete"
  | "installation_guild_mismatch"
  | "installation_channel_mismatch"
  | "config_disabled"
  | "config_incomplete"
  | "config_guild_mismatch"
  | "config_channel_mismatch";

export type DiscordAgentRuntimeScopeValidation =
  | {
      ok: true;
      integrationScope: DiscordInstallationScope;
      configScope: DiscordInstallationScope;
    }
  | {
      ok: false;
      reason: DiscordAgentRuntimeScopeValidationReason;
      integrationScope: DiscordInstallationScope;
      configScope: DiscordInstallationScope;
    };

export type DiscordWebhookInstallationResolution =
  | {
      status: "ready";
      integrationId: string;
      engagementId: string;
      autoIngest: boolean;
      integrationSettings: JsonRecord | null;
      runtimeConfig: LoadedAcceleratorDiscordAgentRuntimeConfig;
      validation: Extract<DiscordAgentRuntimeScopeValidation, { ok: true }>;
    }
  | {
      status: "ignored";
      reason:
        | DiscordAgentRuntimeScopeValidationReason
        | "integration_not_found"
        | "published_portal_unavailable"
        | "ambiguous_match";
    }
  | {
      status: "error";
      error: { message: string };
    };
