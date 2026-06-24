import { describe, expect, it } from "vitest";
import { buildDefaultAcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/defaults";
import {
  resolveDiscordFounderCampaignRecipient,
  resolveDiscordFounderCampaignRecipientFromPublishedState,
  supportsFounderCampaignDiscordDelivery,
} from "@/lib/accelerator/discord-agent/campaigns";
import type { AcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/types";

function buildDiscordAgentConfig(): AcceleratorDiscordAgentConfig {
  const defaults = buildDefaultAcceleratorDiscordAgentConfig();

  return {
    ...defaults,
    enabled: true,
    tenantSlug: "bfn-uoft",
    guildId: "guild-1",
    channelIds: ["channel-1"],
    identityResolution: {
      ...defaults.identityResolution,
      discordUserPortalMap: {
        "discord-user-1": "portal-sparrow",
      },
    },
    updateRequests: {
      ...defaults.updateRequests,
      enabled: true,
      allowedPurposes: ["update_request", "context_refresh", "stale_profile_nudge"] as const,
    },
  };
}

function buildPublishedSnapshot() {
  return {
    vertical: "accelerator",
    publishedAt: "2026-05-12T12:00:00.000Z",
    template: {
      id: "template-1",
      versionId: "template-version-1",
      slug: "startup_portfolio",
      ref: "startup_portfolio",
      name: "Startup Portfolio",
      sections: [],
      productConfig: {
        metadata: {
          discordAgentConfig: buildDiscordAgentConfig(),
        },
      },
    },
    acceleratorDataPack: {
      founder: {
        name: "Sara Pope",
        email: "sara@sparrowlabs.example.com",
      },
      startup: {
        name: "Sparrow Labs",
      },
    },
    acceleratorPresentation: {},
  };
}

describe("discord founder campaigns", () => {
  it("limits Discord delivery to update-driven campaign purposes", () => {
    expect(supportsFounderCampaignDiscordDelivery("update_request")).toBe(true);
    expect(supportsFounderCampaignDiscordDelivery("context_refresh")).toBe(true);
    expect(supportsFounderCampaignDiscordDelivery("stale_profile_nudge")).toBe(true);
    expect(supportsFounderCampaignDiscordDelivery("portal_ready")).toBe(false);
  });

  it("resolves a deliverable founder recipient from published portal state", () => {
    const recipient = resolveDiscordFounderCampaignRecipientFromPublishedState({
      purpose: "update_request",
      portalId: "portal-sparrow",
      portalSlug: "sparrow-labs",
      publishedState: buildPublishedSnapshot(),
    });

    expect(recipient).toEqual({
      deliverable: true,
      discordUserId: "discord-user-1",
      discordChannelId: "channel-1",
      discordGuildId: "guild-1",
      reason: null,
    });
  });

  it("returns a clear reason when the founder has no mapped Discord member", () => {
    const config = buildDiscordAgentConfig();
    const recipient = resolveDiscordFounderCampaignRecipient({
      purpose: "context_refresh",
      portalId: "portal-atlas",
      portalSlug: "atlas-health",
      config,
    });

    expect(recipient.deliverable).toBe(false);
    expect(recipient.discordUserId).toBeNull();
    expect(recipient.reason).toBe("No mapped Discord member was found for this founder portal.");
  });
});
