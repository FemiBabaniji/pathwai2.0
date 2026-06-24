import { describe, expect, it } from "vitest";
import { buildDefaultAcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/defaults";
import { resolveDiscordMemberProfileIdentity } from "@/lib/accelerator/discord-agent/resolve-member-profile";

const CURRENT_PROFILE = {
  portalId: "eng-1",
  portalSlug: "atlas-health",
  founderName: "Jordan Lee",
  startupName: "Atlas Health",
} as const;

describe("discord agent identity resolution", () => {
  it("treats generic current-portal questions as low-confidence general queries", () => {
    const config = buildDefaultAcceleratorDiscordAgentConfig();

    expect(resolveDiscordMemberProfileIdentity({
      currentProfile: CURRENT_PROFILE,
      config,
      authorId: "user-1",
      prompt: "Give me a quick summary of this founder",
      scope: "self_profile_summary",
    })).toMatchObject({
      queryMode: "general",
      confidence: "low",
      explicitCurrentProfileReference: false,
      ambiguous: false,
    });
  });

  it("blocks weak self-specific questions without mapping or explicit profile reference", () => {
    const config = buildDefaultAcceleratorDiscordAgentConfig();

    expect(resolveDiscordMemberProfileIdentity({
      currentProfile: CURRENT_PROFILE,
      config,
      authorId: "user-1",
      prompt: "What should I focus on next?",
      scope: "startup_advice",
    })).toMatchObject({
      queryMode: "self_specific",
      confidence: "none",
      explicitCurrentProfileReference: false,
      ambiguous: true,
    });
  });

  it("treats explicit startup references as medium-confidence self context", () => {
    const config = buildDefaultAcceleratorDiscordAgentConfig();

    expect(resolveDiscordMemberProfileIdentity({
      currentProfile: CURRENT_PROFILE,
      config,
      authorId: "user-1",
      prompt: "What should Atlas Health focus on next?",
      scope: "startup_advice",
    })).toMatchObject({
      queryMode: "general",
      confidence: "medium",
      explicitCurrentProfileReference: true,
    });
  });

  it("uses a direct discord user map as high-confidence identity", () => {
    const config = {
      ...buildDefaultAcceleratorDiscordAgentConfig(),
      identityResolution: {
        ...buildDefaultAcceleratorDiscordAgentConfig().identityResolution,
        discordUserPortalMap: {
          "user-1": "eng-1",
        },
      },
    };

    expect(resolveDiscordMemberProfileIdentity({
      currentProfile: CURRENT_PROFILE,
      config,
      authorId: "user-1",
      prompt: "What should I focus on next?",
      scope: "startup_advice",
    })).toMatchObject({
      queryMode: "self_specific",
      confidence: "high",
      explicitCurrentProfileReference: true,
      signals: expect.arrayContaining(["discord_user_map"]),
    });
  });

  it("flags explicit references to another founder profile as unsafe", () => {
    const config = {
      ...buildDefaultAcceleratorDiscordAgentConfig(),
      identityResolution: {
        ...buildDefaultAcceleratorDiscordAgentConfig().identityResolution,
        allowFounderNameMatch: true,
      },
    };

    expect(resolveDiscordMemberProfileIdentity({
      currentProfile: CURRENT_PROFILE,
      knownProfiles: [
        CURRENT_PROFILE,
        {
          portalId: "eng-2",
          portalSlug: "nova-care",
          founderName: "Avery Stone",
          startupName: "Nova Care",
        },
      ],
      config,
      authorId: "user-1",
      prompt: "Can you summarize Avery Stone for me?",
      scope: "self_profile_summary",
    })).toMatchObject({
      referencesOtherProfile: true,
      otherProfilePortalSlugs: ["nova-care"],
    });
  });
});
