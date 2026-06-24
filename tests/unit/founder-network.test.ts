import { describe, expect, it } from "vitest";
import { buildDefaultAcceleratorAdminSettings } from "@/lib/accelerator/admin-settings";
import {
  buildFounderNetworkMatches,
  buildFounderNetworkMatchesForPortal,
  composeFounderNetworkAnswer,
} from "@/lib/accelerator/founder-network";
import {
  buildTenantFounderMatchEdges,
  buildTenantFounderMatchEdgesForSourcePortal,
} from "@/lib/accelerator/tenant-controller";
import {
  buildTenantCapabilityFixtureIndex,
  buildTenantCapabilityRecord,
  buildComplementaryFounderTenantIndexFixture,
  buildMultiFounderTenantIndexFixture,
  buildNoMatchTenantIndexFixture,
  TENANT_MATCH_SOURCE_PORTAL_ID,
  TENANT_NO_MATCH_SOURCE_PORTAL_ID,
} from "./tenant-controller-capabilities.fixtures";

function findRecordByPortalId(index: ReturnType<typeof buildMultiFounderTenantIndexFixture>, portalId: string) {
  const record = index.records.find((entry) => entry.portalId === portalId);
  if (!record) {
    throw new Error(`Missing record for ${portalId}`);
  }

  return record;
}

describe("founder network", () => {
  it("builds founder matches from tenant index records and preserves the useful score and reason behavior", () => {
    const index = buildMultiFounderTenantIndexFixture();
    const current = findRecordByPortalId(index, TENANT_MATCH_SOURCE_PORTAL_ID);

    const matches = buildFounderNetworkMatches({
      current,
      candidates: index.records,
    });

    expect(matches.map((match) => match.id)).toEqual([
      "portal-beacon",
      "portal-north",
      "portal-orbit",
      "portal-sparrow",
    ]);
    expect(matches[0]).toMatchObject({
      id: "portal-beacon",
      founderName: "Bianca Reed",
      startupName: "Beacon Care",
      score: 13,
      reasons: [
        "Shared industry fit: Health Tech",
        "Common support areas: Fundraising",
        "Aligned networking intent: Peer Mentorship",
      ],
    });
  });

  it("excludes self-matches and keeps source-edge generation deterministic even when input order changes", () => {
    const index = buildMultiFounderTenantIndexFixture();
    const reversedRecords = [...index.records].reverse();

    const forwardEdges = buildTenantFounderMatchEdgesForSourcePortal({
      sourcePortalId: TENANT_MATCH_SOURCE_PORTAL_ID,
      index,
    });
    const reversedEdges = buildTenantFounderMatchEdgesForSourcePortal({
      sourcePortalId: TENANT_MATCH_SOURCE_PORTAL_ID,
      index: reversedRecords,
    });

    expect(forwardEdges.some((edge) => edge.targetPortalId === TENANT_MATCH_SOURCE_PORTAL_ID)).toBe(false);
    expect(forwardEdges.map((edge) => edge.targetPortalId)).toEqual([
      "portal-beacon",
      "portal-north",
      "portal-orbit",
      "portal-sparrow",
    ]);
    expect(reversedEdges.map((edge) => edge.targetPortalId)).toEqual(
      forwardEdges.map((edge) => edge.targetPortalId),
    );
    expect(reversedEdges.map((edge) => edge.score)).toEqual(
      forwardEdges.map((edge) => edge.score),
    );
  });

  it("builds the full tenant edge set without duplicate directed pairs", () => {
    const index = buildMultiFounderTenantIndexFixture();

    const edges = buildTenantFounderMatchEdges({
      index,
    });

    const uniqueKeys = new Set(edges.map((edge) => `${edge.sourcePortalId}:${edge.targetPortalId}`));

    expect(uniqueKeys.size).toBe(edges.length);
    expect(edges.some((edge) => edge.sourcePortalId === edge.targetPortalId)).toBe(false);
  });

  it("returns no matches when the normalized tenant records do not overlap", () => {
    const index = buildNoMatchTenantIndexFixture();

    expect(buildFounderNetworkMatchesForPortal({
      sourcePortalId: TENANT_NO_MATCH_SOURCE_PORTAL_ID,
      index,
    })).toEqual([]);
    expect(composeFounderNetworkAnswer({
      founderName: "Sam Lee",
      message: null,
      matches: [],
    })).toContain("does not have any strong portfolio matches yet");
  });

  it("de-prioritizes not-useful matches and keeps recorded outcome state on founder suggestions", () => {
    const index = buildMultiFounderTenantIndexFixture();

    const matches = buildFounderNetworkMatchesForPortal({
      sourcePortalId: TENANT_MATCH_SOURCE_PORTAL_ID,
      index,
      feedback: [
        {
          id: `${TENANT_MATCH_SOURCE_PORTAL_ID}:portal-beacon`,
          sourcePortalId: TENANT_MATCH_SOURCE_PORTAL_ID,
          targetPortalId: "portal-beacon",
          targetFounderName: "Bianca Reed",
          targetStartupName: "Beacon Care",
          acceptedAt: "2026-05-01T12:00:00.000Z",
          repliedAt: null,
          metAt: null,
          usefulAt: null,
          notUsefulAt: "2026-05-02T12:00:00.000Z",
          updatedAt: "2026-05-02T12:00:00.000Z",
          note: null,
        },
      ],
    });

    expect(matches[0]?.id).toBe("portal-north");
    expect(matches.find((match) => match.id === "portal-beacon")).toMatchObject({
      feedback: {
        acceptedAt: "2026-05-01T12:00:00.000Z",
        notUsefulAt: "2026-05-02T12:00:00.000Z",
        latestOutcome: "not_useful",
      },
    });
  });

  it("applies the minimum confidence setting to founder-network suggestions", () => {
    const index = buildMultiFounderTenantIndexFixture();
    const defaults = buildDefaultAcceleratorAdminSettings(index.tenant.name);
    const settings = {
      ...defaults,
      completionThreshold: 50,
      profileRequirements: {
        founderIdentity: "optional" as const,
        founderSnapshot: "optional" as const,
        ventureSummary: "optional" as const,
        documents: "optional" as const,
        links: "optional" as const,
        tractionMetrics: "optional" as const,
      },
      automation: {
        ...defaults.automation,
        minimumMatchConfidence: 85,
      },
    };

    expect(buildFounderNetworkMatchesForPortal({
      sourcePortalId: TENANT_MATCH_SOURCE_PORTAL_ID,
      index,
      settings,
    }).map((match) => match.id)).toEqual([
      "portal-beacon",
    ]);
  });

  it("keeps a fresh shared-industry match visible when both founder profiles are otherwise rich", () => {
    const index = buildTenantCapabilityFixtureIndex([
      buildTenantCapabilityRecord({
        portalId: "portal-source",
        portalSlug: "source-founder",
        startupName: "Source Founder",
        founderName: "Source Founder",
        founderLocation: "Toronto",
        founderBio: "Founder building climate procurement tools.",
        headline: "Climate procurement workflows for municipal teams",
        stage: "MVP",
        industries: ["Climate Tech"],
        supportAreas: ["Fundraising"],
        growthAreas: ["Partnerships"],
        strengths: ["Customer Discovery"],
        readinessScore: 90,
      }),
      buildTenantCapabilityRecord({
        portalId: "portal-target",
        portalSlug: "target-founder",
        startupName: "Target Founder",
        founderName: "Target Founder",
        founderLocation: "Vancouver",
        founderBio: "Founder scaling climate deployment operations.",
        headline: "Deployment operations for distributed clean infrastructure",
        stage: "Seed",
        industries: ["Climate Tech"],
        supportAreas: ["Grid pilots"],
        expertiseOffered: ["Climate sales"],
        strengths: ["Hardware Partnerships"],
        peerTopics: ["Utility procurement"],
        goals: ["Municipal expansion"],
        readinessScore: 92,
      }),
    ]);
    const defaults = buildDefaultAcceleratorAdminSettings(index.tenant.name);

    expect(buildFounderNetworkMatchesForPortal({
      sourcePortalId: "portal-source",
      index,
      settings: defaults,
    })).toEqual(expect.arrayContaining([
      expect.objectContaining({
        id: "portal-target",
        reasons: ["Shared industry fit: Climate Tech"],
        score: 6,
      }),
    ]));
  });

  it("keeps below-threshold founders out of founder-network suggestions", () => {
    const index = buildTenantCapabilityFixtureIndex([
      buildTenantCapabilityRecord({
        portalId: "portal-current",
        portalSlug: "current-founder",
        startupName: "Current Founder",
        founderName: "Current Founder",
        founderBio: "Looking for fundraising support from peers.",
        founderLocation: "Toronto",
        headline: "Community care workflow software",
        stage: "Seed",
        industries: ["Health Tech"],
        openTo: ["Peer Mentorship"],
        supportAreas: ["Fundraising"],
        growthAreas: ["Fundraising"],
        readinessScore: 88,
      }),
      buildTenantCapabilityRecord({
        portalId: "portal-eligible",
        portalSlug: "eligible-founder",
        startupName: "Eligible Founder",
        founderName: "Eligible Founder",
        founderBio: "Can help other founders sharpen their pitch.",
        founderLocation: "Toronto",
        headline: "Health ops software",
        stage: "Seed",
        industries: ["Health Tech"],
        openTo: ["Peer Mentorship"],
        expertiseOffered: ["Fundraising"],
        strengths: ["Fundraising"],
        readinessScore: 84,
      }),
      buildTenantCapabilityRecord({
        portalId: "portal-below-threshold",
        portalSlug: "below-threshold-founder",
        startupName: "Below Threshold Founder",
        founderName: "Below Threshold Founder",
        founderBio: "Also a strong fundraising fit, but not yet ready.",
        founderLocation: "Toronto",
        headline: "Health analytics",
        stage: "Seed",
        industries: ["Health Tech"],
        openTo: ["Peer Mentorship"],
        expertiseOffered: ["Fundraising"],
        strengths: ["Fundraising"],
        readinessScore: 68,
      }),
    ]);
    const defaults = buildDefaultAcceleratorAdminSettings(index.tenant.name);
    const settings = {
      ...defaults,
      completionThreshold: 80,
      profileRequirements: {
        founderIdentity: "optional" as const,
        founderSnapshot: "optional" as const,
        ventureSummary: "optional" as const,
        documents: "optional" as const,
        links: "optional" as const,
        tractionMetrics: "optional" as const,
      },
    };

    expect(buildFounderNetworkMatchesForPortal({
      sourcePortalId: "portal-current",
      index,
      settings,
    }).map((match) => match.id)).toEqual([
      "portal-eligible",
    ]);
  });

  it("uses required profile sections to remove incomplete founders from founder-network suggestions", () => {
    const index = buildComplementaryFounderTenantIndexFixture();
    const defaults = buildDefaultAcceleratorAdminSettings(index.tenant.name);
    const settings = {
      ...defaults,
      completionThreshold: 50,
      profileRequirements: {
        founderIdentity: "optional" as const,
        founderSnapshot: "required" as const,
        ventureSummary: "optional" as const,
        documents: "optional" as const,
        links: "optional" as const,
        tractionMetrics: "optional" as const,
      },
    };

    expect(buildFounderNetworkMatchesForPortal({
      sourcePortalId: "portal-ember",
      index,
      settings,
    }).map((match) => match.id)).toEqual([
      "portal-harbor",
    ]);
  });

  it("dedupes duplicate founder identities so matching keeps only the canonical target", () => {
    const index = buildTenantCapabilityFixtureIndex([
      buildTenantCapabilityRecord({
        portalId: "portal-source",
        portalSlug: "source-founder",
        startupName: "Source Founder",
        founderName: "Source Founder",
        founderBio: "Looking for fundraising support from peers.",
        founderLocation: "Toronto",
        headline: "Community care workflow software",
        stage: "Seed",
        industries: ["Health Tech"],
        openTo: ["Peer Mentorship"],
        supportAreas: ["Fundraising"],
        growthAreas: ["Fundraising"],
        readinessScore: 88,
      }),
      buildTenantCapabilityRecord({
        portalId: "portal-northline-new",
        portalSlug: "northline-carbon-labs-3",
        startupName: "Northline Carbon Labs",
        founderName: "Amina Yusuf",
        founderBio: "Can help other founders sharpen their pitch.",
        founderLocation: "Toronto",
        headline: "Health ops software",
        stage: "Seed",
        industries: ["Health Tech"],
        openTo: ["Peer Mentorship"],
        expertiseOffered: ["Fundraising"],
        strengths: ["Fundraising"],
        readinessScore: 84,
        updatedAt: "2026-05-05T12:00:00.000Z",
      }),
      buildTenantCapabilityRecord({
        portalId: "portal-northline-old",
        portalSlug: "northline-carbon-labs",
        startupName: "Northline Carbon Labs",
        founderName: "Amina Yusuf",
        founderBio: "Older duplicate founder record.",
        founderLocation: "Toronto",
        headline: "Health ops software",
        stage: "Seed",
        industries: ["Health Tech"],
        openTo: ["Peer Mentorship"],
        expertiseOffered: ["Fundraising"],
        strengths: ["Fundraising"],
        readinessScore: 84,
        updatedAt: "2026-05-01T12:00:00.000Z",
      }),
    ]);

    expect(buildTenantFounderMatchEdgesForSourcePortal({
      sourcePortalId: "portal-source",
      index,
    }).map((edge) => edge.targetPortalId)).toEqual([
      "portal-northline-new",
    ]);

    expect(buildFounderNetworkMatchesForPortal({
      sourcePortalId: "portal-source",
      index,
    }).map((match) => match.id)).toEqual([
      "portal-northline-new",
    ]);
  });
});
