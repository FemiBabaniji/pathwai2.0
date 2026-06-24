import { describe, expect, it } from "vitest";
import { buildDefaultAcceleratorAdminSettings } from "@/lib/accelerator/admin-settings";
import {
  buildAcceleratorNetworkDirectoryControllerMatches,
  buildAcceleratorNetworkDirectoryRuleMatches,
  buildDefaultAcceleratorNetworkDirectoryMatches,
} from "@/lib/accelerator/network-directory/build-surface-matches";
import { mapTenantPortfolioIndexRecordToNetworkDirectoryProfile } from "@/lib/accelerator/network-directory/load";
import {
  buildMultiFounderTenantIndexFixture,
  buildTenantCapabilityFixtureIndex,
  buildTenantCapabilityRecord,
} from "./tenant-controller-capabilities.fixtures";

describe("accelerator network directory surface matches", () => {
  it("adapts tenant-controller founder matches into the existing directory match contract", () => {
    const index = buildMultiFounderTenantIndexFixture();
    const profiles = index.records.map((record) => mapTenantPortfolioIndexRecordToNetworkDirectoryProfile(record));

    const matches = buildAcceleratorNetworkDirectoryControllerMatches({
      index,
      profiles,
      sourcePortalId: "portal-atlas",
    });

    expect(matches.map((match) => match.profile.id)).toEqual([
      "portal-beacon",
      "portal-north",
      "portal-orbit",
      "portal-sparrow",
      "portal-drift",
    ]);
    expect(matches[0]).toMatchObject({
      score: 13,
      reasons: [
        "Shared industry fit: Health Tech",
        "Common support areas: Fundraising",
        "Aligned networking intent: Peer Mentorship",
      ],
      relationshipSummary: "Shared industry fit: Health Tech Common support areas: Fundraising",
      inferenceMode: "rules",
    });
    expect(matches[4]).toMatchObject({
      profile: {
        id: "portal-drift",
      },
      score: 0,
      reasons: [],
      relationshipSummary: null,
    });
  });

  it("merges controller-derived context with query search without reintroducing local source-profile matching", () => {
    const index = buildMultiFounderTenantIndexFixture();
    const profiles = index.records.map((record) => mapTenantPortfolioIndexRecordToNetworkDirectoryProfile(record));
    const sourceProfile = profiles.find((profile) => profile.id === "portal-atlas") ?? null;

    const matches = buildAcceleratorNetworkDirectoryRuleMatches({
      index,
      profiles,
      sourceProfile,
      query: "fundraising",
    });

    expect(matches[0]).toMatchObject({
      profile: {
        id: "portal-beacon",
      },
      score: 45,
    });
    expect(matches[0]?.reasons).toEqual(expect.arrayContaining([
      "Shared industry fit: Health Tech",
      "Common support areas: Fundraising",
    ]));
    expect(matches.some((match) => match.profile.id === "portal-drift")).toBe(false);
  });

  it("uses controller-derived context directly when a source profile is present without routing context scoring through local search", () => {
    const index = buildMultiFounderTenantIndexFixture();
    const profiles = index.records.map((record) => mapTenantPortfolioIndexRecordToNetworkDirectoryProfile(record));
    const sourceProfile = profiles.find((profile) => profile.id === "portal-atlas") ?? null;

    const matches = buildAcceleratorNetworkDirectoryRuleMatches({
      index,
      profiles,
      sourceProfile,
    });

    expect(matches.map((match) => match.profile.id)).toEqual([
      "portal-beacon",
      "portal-north",
      "portal-orbit",
      "portal-sparrow",
      "portal-drift",
    ]);
    expect(matches[0]).toMatchObject({
      score: 13,
      inferenceMode: "rules",
      reasons: [
        "Shared industry fit: Health Tech",
        "Common support areas: Fundraising",
        "Aligned networking intent: Peer Mentorship",
      ],
    });
    expect(matches[4]).toMatchObject({
      profile: {
        id: "portal-drift",
      },
      score: 0,
    });
  });

  it("removes source-profile suggestions when matching suggestions are disabled while keeping query search available", () => {
    const index = buildMultiFounderTenantIndexFixture();
    const profiles = index.records.map((record) => mapTenantPortfolioIndexRecordToNetworkDirectoryProfile(record));
    const sourceProfile = profiles.find((profile) => profile.id === "portal-atlas") ?? null;
    const defaults = buildDefaultAcceleratorAdminSettings(index.tenant.name);
    const settings = {
      ...defaults,
      automation: {
        ...defaults.automation,
        matchingSuggestions: false,
      },
    };

    expect(buildAcceleratorNetworkDirectoryRuleMatches({
      index,
      profiles,
      sourceProfile,
      settings,
    })).toEqual([]);

    const queryMatches = buildAcceleratorNetworkDirectoryRuleMatches({
      index,
      profiles,
      sourceProfile,
      query: "fundraising",
      settings,
    });

    expect(queryMatches.length).toBeGreaterThan(0);
    expect(queryMatches[0]?.profile.id).toBe("portal-beacon");
    expect(queryMatches.some((match) => match.profile.id === "portal-sparrow")).toBe(true);
    expect(queryMatches.some((match) => match.profile.id === "portal-drift")).toBe(false);
  });

  it("applies the minimum confidence threshold to controller-derived founder matches", () => {
    const index = buildMultiFounderTenantIndexFixture();
    const profiles = index.records.map((record) => mapTenantPortfolioIndexRecordToNetworkDirectoryProfile(record));
    const defaults = buildDefaultAcceleratorAdminSettings(index.tenant.name);
    const settings = {
      ...defaults,
      automation: {
        ...defaults.automation,
        minimumMatchConfidence: 85,
      },
    };

    const matches = buildAcceleratorNetworkDirectoryControllerMatches({
      index,
      profiles,
      sourcePortalId: "portal-atlas",
      settings,
    });

    expect(matches.map((match) => match.profile.id)).toEqual([
      "portal-beacon",
    ]);
    expect(matches[0]).toMatchObject({
      confidence: 0.93,
      score: 13,
    });
  });

  it("preserves the default alphabetical profile view when no query or source context is present", () => {
    const index = buildMultiFounderTenantIndexFixture();
    const profiles = index.records.map((record) => mapTenantPortfolioIndexRecordToNetworkDirectoryProfile(record));

    const matches = buildDefaultAcceleratorNetworkDirectoryMatches(profiles);

    expect(matches.map((match) => match.profile.founderName)).toEqual([
      "Alicia Stone",
      "Bianca Reed",
      "Derrick Hall",
      "Noah Kim",
      "Olivia Marsh",
      "Sara Pope",
    ]);
    expect(matches.every((match) => match.score === 0)).toBe(true);
  });

  it("dedupes duplicate identities during query search so only one profile can occupy the ranked results", () => {
    const index = buildTenantCapabilityFixtureIndex([
      buildTenantCapabilityRecord({
        portalId: "portal-source",
        portalSlug: "source-founder",
        startupName: "Source Founder",
        founderName: "Source Founder",
        founderBio: "Founder looking for fundraising help.",
        headline: "Care coordination tools",
        stage: "Seed",
        industries: ["Health Tech"],
        openTo: ["Peer Mentorship"],
        supportAreas: ["Fundraising"],
      }),
      buildTenantCapabilityRecord({
        portalId: "portal-northline-new",
        portalSlug: "northline-carbon-labs-3",
        startupName: "Northline Carbon Labs",
        founderName: "Amina Yusuf",
        founderBio: "Can help with fundraising and pilot design.",
        headline: "Supply-chain analytics for pilots",
        stage: "Seed",
        industries: ["Climate Tech"],
        openTo: ["Mentorship"],
        supportAreas: ["Fundraising"],
        updatedAt: "2026-05-05T12:00:00.000Z",
      }),
      buildTenantCapabilityRecord({
        portalId: "portal-northline-old",
        portalSlug: "northline-carbon-labs",
        startupName: "Northline Carbon Labs",
        founderName: "Amina Yusuf",
        founderBio: "Older duplicate founder record.",
        headline: "Supply-chain analytics for pilots",
        stage: "Seed",
        industries: ["Climate Tech"],
        openTo: ["Mentorship"],
        supportAreas: ["Fundraising"],
        updatedAt: "2026-05-01T12:00:00.000Z",
      }),
    ]);
    const profiles = index.records.map((record) => mapTenantPortfolioIndexRecordToNetworkDirectoryProfile(record));

    const matches = buildAcceleratorNetworkDirectoryRuleMatches({
      index,
      profiles,
      query: "fundraising",
    });

    expect(matches.filter((match) => match.profile.startupName === "Northline Carbon Labs")).toHaveLength(1);
    expect(matches[0]?.profile.id).toBe("portal-northline-new");
  });
});
