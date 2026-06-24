import { describe, expect, it } from "vitest";
import { buildDefaultAcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/defaults";
import {
  areDiscordAgentConfigsEqual,
  buildDiscordAgentEditorStorageKey,
  readDiscordAgentEditorStateFromStorage,
  resolveDiscordAgentEditorState,
  writeDiscordAgentEditorStateToStorage,
} from "@/components/accelerator/shell/discord-agent/state";

describe("discord agent editor state helpers", () => {
  it("builds stable portal-scoped storage keys", () => {
    expect(buildDiscordAgentEditorStorageKey("sora-health")).toBe("coarray:accelerator:discord-agent:sora-health");
    expect(buildDiscordAgentEditorStorageKey("")).toBe("coarray:accelerator:discord-agent:draft");
  });

  it("hydrates stored draft and published config with local-browser scope", () => {
    const resolved = resolveDiscordAgentEditorState({
      publishedConfig: {
        enabled: false,
      },
      storedState: {
        publishedConfig: {
          enabled: true,
          guildId: "guild-1",
          channelIds: ["alpha"],
        },
        draftConfig: {
          enabled: true,
          guildId: "guild-1",
          channelIds: ["alpha", "beta"],
        },
        lastSavedAt: "2026-05-03T10:00:00.000Z",
        lastPublishedAt: "2026-05-03T10:05:00.000Z",
      },
    });

    expect(resolved.persistenceScope).toBe("local_browser");
    expect(resolved.publishedConfig.enabled).toBe(true);
    expect(resolved.publishedConfig.guildId).toBe("guild-1");
    expect(resolved.draftConfig.channelIds).toEqual(["alpha", "beta"]);
    expect(resolved.lastSavedAt).toBe("2026-05-03T10:00:00.000Z");
    expect(resolved.lastPublishedAt).toBe("2026-05-03T10:05:00.000Z");
  });

  it("falls back to the session baseline when no stored editor state exists", () => {
    const baseline = buildDefaultAcceleratorDiscordAgentConfig();
    const resolved = resolveDiscordAgentEditorState({
      publishedConfig: {
        ...baseline,
        enabled: true,
        guildId: "guild-2",
      },
    });

    expect(resolved.persistenceScope).toBe("session");
    expect(resolved.publishedConfig.guildId).toBe("guild-2");
    expect(areDiscordAgentConfigsEqual(resolved.draftConfig, resolved.publishedConfig)).toBe(true);
  });

  it("round-trips draft and published state through storage", () => {
    const store = new Map<string, string>();
    const storage = {
      getItem(key: string) {
        return store.get(key) ?? null;
      },
      setItem(key: string, value: string) {
        store.set(key, value);
      },
    };

    const draftConfig = {
      ...buildDefaultAcceleratorDiscordAgentConfig(),
      enabled: true,
      guildId: "guild-9",
      channelIds: ["123", "456"],
    };
    const publishedConfig = {
      ...draftConfig,
      channelIds: ["123"],
    };

    writeDiscordAgentEditorStateToStorage(storage, "discord-state", {
      draftConfig,
      publishedConfig,
      lastSavedAt: "2026-05-03T11:00:00.000Z",
      lastPublishedAt: "2026-05-03T11:05:00.000Z",
    });

    const stored = readDiscordAgentEditorStateFromStorage(storage, "discord-state");
    const resolved = resolveDiscordAgentEditorState({
      publishedConfig: buildDefaultAcceleratorDiscordAgentConfig(),
      storedState: stored,
    });

    expect(resolved.draftConfig.channelIds).toEqual(["123", "456"]);
    expect(resolved.publishedConfig.channelIds).toEqual(["123"]);
    expect(resolved.lastPublishedAt).toBe("2026-05-03T11:05:00.000Z");
  });
});
