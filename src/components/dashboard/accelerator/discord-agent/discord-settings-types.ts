import type { AcceleratorDiscordAgentConfig, TenantDiscordConnectionSummary } from "@/lib/accelerator/discord-agent/types";

export type DiscordSetupPortalEntry = {
  portalId: string;
  portalSlug: string;
  startupName: string;
  founderName: string | null;
  config: AcceleratorDiscordAgentConfig;
  integration: {
    id: string;
    isEnabled: boolean;
    lifecycleState: string | null;
    readinessReasons: string[];
    connectionStatus: string | null;
    tenantConnectionId: string | null;
    discordGuildId: string | null;
    discordGuildName: string | null;
    discordChannelIds: string[];
    discordChannelNames: Record<string, unknown>;
  } | null;
};

export type DiscordGuildEntry = {
  id: string;
  name: string;
  iconUrl?: string | null;
};

export type DiscordChannelEntry = {
  id: string;
  name: string;
};

export type DiscordConnectionBadge = ReturnType<typeof import("./discord-settings-helpers").formatConnectionBadge>;
export type DiscordPortalStatus = ReturnType<typeof import("./discord-settings-helpers").formatPortalStatus>;
export type DiscordLiveSummary = {
  connectionBadge: DiscordConnectionBadge;
  missingFounderLinks: number;
  portalStatus: DiscordPortalStatus;
  selectedCapabilities: string[];
  selectedChannelName: string;
  selectedGuildName: string;
  tenantConnection: TenantDiscordConnectionSummary | null;
};
