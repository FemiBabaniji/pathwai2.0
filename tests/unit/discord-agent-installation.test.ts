import { describe, expect, it } from "vitest";
import { buildDefaultAcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/defaults";
import {
  readDiscordInstallationScope,
  validateDiscordAgentRuntimeScope,
} from "@/lib/accelerator/discord-agent/resolve-installation";

describe("discord agent installation validation", () => {
  it("normalizes guild and channel scope from integration settings", () => {
    expect(readDiscordInstallationScope({
      discordGuildId: "guild-1",
      discordChannelIds: ["channel-1", "channel-1", "channel-2", null],
    })).toEqual({
      guildId: "guild-1",
      channelIds: ["channel-1", "channel-2"],
    });
  });

  it("accepts aligned installation and published config", () => {
    const config = {
      ...buildDefaultAcceleratorDiscordAgentConfig(),
      enabled: true,
      guildId: "guild-1",
      channelIds: ["channel-1", "channel-2"],
    };

    expect(validateDiscordAgentRuntimeScope({
      guildId: "guild-1",
      channelId: "channel-2",
      integrationSettings: {
        discordGuildId: "guild-1",
        discordChannelIds: ["channel-1", "channel-2"],
      },
      config,
    })).toMatchObject({
      ok: true,
      integrationScope: {
        guildId: "guild-1",
        channelIds: ["channel-1", "channel-2"],
      },
      configScope: {
        guildId: "guild-1",
        channelIds: ["channel-1", "channel-2"],
      },
    });
  });

  it("fails safely when the installation scope is incomplete", () => {
    const config = {
      ...buildDefaultAcceleratorDiscordAgentConfig(),
      enabled: true,
      guildId: "guild-1",
      channelIds: ["channel-1"],
    };

    expect(validateDiscordAgentRuntimeScope({
      guildId: "guild-1",
      channelId: "channel-1",
      integrationSettings: {
        discordGuildId: "guild-1",
        discordChannelIds: [],
      },
      config,
    })).toMatchObject({
      ok: false,
      reason: "installation_incomplete",
    });
  });

  it("fails safely when the published config is disabled", () => {
    const config = {
      ...buildDefaultAcceleratorDiscordAgentConfig(),
      enabled: false,
      guildId: "guild-1",
      channelIds: ["channel-1"],
    };

    expect(validateDiscordAgentRuntimeScope({
      guildId: "guild-1",
      channelId: "channel-1",
      integrationSettings: {
        discordGuildId: "guild-1",
        discordChannelIds: ["channel-1"],
      },
      config,
    })).toMatchObject({
      ok: false,
      reason: "config_disabled",
    });
  });

  it("fails safely when the published config channel does not match", () => {
    const config = {
      ...buildDefaultAcceleratorDiscordAgentConfig(),
      enabled: true,
      guildId: "guild-1",
      channelIds: ["channel-2"],
    };

    expect(validateDiscordAgentRuntimeScope({
      guildId: "guild-1",
      channelId: "channel-1",
      integrationSettings: {
        discordGuildId: "guild-1",
        discordChannelIds: ["channel-1"],
      },
      config,
    })).toMatchObject({
      ok: false,
      reason: "config_channel_mismatch",
    });
  });
});
