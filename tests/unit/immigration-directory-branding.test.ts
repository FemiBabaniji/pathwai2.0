import { describe, expect, it } from "vitest";
import { resolveNetworkDirectoryBranding } from "@/components/accelerator/network/directory-branding";
import type { AcceleratorNetworkDirectoryProfile } from "@/lib/accelerator/network-directory/types";
import { ACCELERATOR_TENANT_PRESETS } from "@/lib/accelerator/productization/tenant-presets";

const SAMPLE_PROFILE: AcceleratorNetworkDirectoryProfile = {
  id: "profile-1",
  slug: "northline",
  founderName: "Ari Stone",
  founderRole: "CEO",
  founderLocation: "Toronto",
  founderBio: null,
  startupName: "Northline Robotics",
  headline: "Automation systems for warehouse teams.",
  stage: "Seed",
  industries: ["Robotics"],
  cohort: "Spring 2026",
  openTo: ["Investors"],
  supportAreas: ["Fundraising"],
  mentorExpertise: [],
  expertiseOffered: [],
  peerTopics: [],
  strengths: [],
  growthAreas: [],
  goals: [],
  qualitiesSought: [],
  currentTools: [],
  links: [],
  updatedAt: "2026-05-01T12:00:00.000Z",
  publishedAt: "2026-05-01T12:00:00.000Z",
};

describe("immigration directory branding", () => {
  it("keeps the editorial accelerator presentation without UofT-specific branding copy", () => {
    const branding = resolveNetworkDirectoryBranding({
      aiHighlightColor: ACCELERATOR_TENANT_PRESETS.immigration_workspace_accelerator_v1.defaultAiHighlightColor,
      id: "tenant-global-bridge",
      slug: "global-bridge",
      name: "Global Bridge",
      hostname: "global-bridge.coarray.com",
      productPresetKey: "immigration_workspace_accelerator_v1",
      publicRouteStyle: "default_host",
      terminologyProfileKey: "immigration_workspace_bracketed_v1",
      themePresetKey: "accelerator_editorial",
    });

    expect(branding.aiHighlight.accent).toBe(ACCELERATOR_TENANT_PRESETS.immigration_workspace_accelerator_v1.defaultAiHighlightColor);
    expect(branding.title).toBe("Global Bridge Founder [Client] Directory");
    expect(branding.eyebrow).toBe("Global Bridge directory");
    expect(branding.body).toContain("Global Bridge network");
    expect(branding.defaultHeadline).toContain("Founder [Client] profile");
    expect(branding.body).not.toContain("BFN");
    expect(branding.body).not.toContain("UofT");
    expect(branding.searchPlaceholder).toBe("Search founders [clients], investors, mentors [counsel], pilot partners, or support needs...");
    expect(branding.aiSearchPlaceholder).toBe("Ask anything — “seed-stage climate founders [clients] open to a pilot”");
    expect(branding.startupLabel).toBe("Startup [Matter]");
    expect(branding.logoSrc).toBeNull();
    expect(branding.logoAlt).toBeNull();
    expect(branding.ribbonLabel).toBeNull();
    expect(branding.isBfnUoft).toBe(false);
    expect(branding.contextBody(SAMPLE_PROFILE)).toContain("founders [clients]");
    expect(branding.contextBody(SAMPLE_PROFILE)).toContain("Global Bridge network");
  });

  it("supports custom editorial presets when the server provides theme and terminology metadata", () => {
    const branding = resolveNetworkDirectoryBranding({
      aiHighlightColor: "#0F8A5F",
      id: "tenant-apex",
      slug: "apex-network",
      name: "Apex Network",
      hostname: "apex-network.coarray.com",
      brandLogoAlt: "Apex Network mark",
      brandLogoSrc: "https://cdn.example.com/apex-mark.svg",
      productPresetKey: "apex_editorial_network_v2",
      publicRouteStyle: "tenant_slug",
      terminologyProfileKey: "default_founder_networking_v1",
      themePresetKey: "accelerator_editorial",
    });

    expect(branding.aiHighlight.accent).toBe("#0F8A5F");
    expect(branding.title).toBe("Apex Network Founder Directory");
    expect(branding.eyebrow).toBe("Apex Network directory");
    expect(branding.body).toContain("Apex Network network");
    expect(branding.defaultHeadline).toContain("Founder profile is live");
    expect(branding.isBfnUoft).toBe(false);
    expect(branding.logoSrc).toBe("https://cdn.example.com/apex-mark.svg");
    expect(branding.logoAlt).toBe("Apex Network mark");
  });
});
