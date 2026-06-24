import { describe, expect, it } from "vitest";
import { searchAcceleratorNetworkDirectory } from "@/lib/accelerator/network-directory/search";
import { mapTenantPortfolioIndexRecordToNetworkDirectoryProfile } from "@/lib/accelerator/network-directory/load";
import {
  buildTenantControllerRecommendations,
  buildTenantFounderMatchEdgesForSourcePortal,
  buildTenantMentorMatchEdgesForFounder,
} from "@/lib/accelerator/tenant-controller";
import {
  buildComplementaryFounderTenantIndexFixture,
  buildMultiFounderTenantIndexFixture,
  buildTenantCapabilityRecord,
  buildTenantCapabilityFixtureIndex,
  buildTenantMentorFixtureSet,
} from "./tenant-controller-capabilities.fixtures";

describe("search and match quality harness", () => {
  it("captures complementarity-aware founder ranking with deterministic reasons and confidence", () => {
    const index = buildComplementaryFounderTenantIndexFixture();

    const matches = buildTenantFounderMatchEdgesForSourcePortal({
      sourcePortalId: "portal-ember",
      index,
    });

    expect(matches[0]).toMatchObject({
      targetPortalId: "portal-harbor",
      score: 26,
      reasons: [
        "Can help with Pricing / Go-To-Market right now",
        "Shared industry fit: Fintech",
        "Aligned networking intent: Peer Mentorship",
      ],
      confidence: 0.98,
    });
    expect(matches[0]?.matchedSignals).toEqual(expect.arrayContaining([
      "need_to_offer:pricing",
      "need_to_offer:go-to-market",
      "industry:fintech",
    ]));
  });

  it("keeps hybrid search exact on names, semantic on concepts, and empty on negatives", () => {
    const index = buildMultiFounderTenantIndexFixture();
    const profiles = index.records.map((record) => mapTenantPortfolioIndexRecordToNetworkDirectoryProfile(record));

    const exactMatches = searchAcceleratorNetworkDirectory({
      profiles,
      query: "Beacon Care",
    });
    const semanticMatches = searchAcceleratorNetworkDirectory({
      profiles,
      query: "capital advisor",
    });
    const negativeMatches = searchAcceleratorNetworkDirectory({
      profiles,
      query: "orbital propulsion",
    });

    expect(exactMatches[0]).toMatchObject({
      profile: { id: "portal-beacon" },
      inferenceMode: "hybrid",
    });
    expect(semanticMatches.slice(0, 2).map((match) => match.profile.id)).toEqual([
      "portal-beacon",
      "portal-atlas",
    ]);
    expect(semanticMatches[0]).toMatchObject({
      inferenceMode: "hybrid",
      reasons: expect.arrayContaining([
        "Open to: Peer Mentorship.",
      ]),
      matchedSignals: expect.arrayContaining([
        expect.stringMatching(/^concept:/),
      ]),
    });
    expect(negativeMatches).toEqual([]);
  });

  it("preserves deterministic search tie-breaking when scores match", () => {
    const profiles = [
      mapTenantPortfolioIndexRecordToNetworkDirectoryProfile(buildTenantCapabilityRecord({
        portalId: "portal-alpha",
        startupName: "Alpha Labs",
        founderName: "Ari Bell",
        supportAreas: ["Fundraising"],
        updatedAt: "2026-05-06T12:00:00.000Z",
      })),
      mapTenantPortfolioIndexRecordToNetworkDirectoryProfile(buildTenantCapabilityRecord({
        portalId: "portal-beta",
        startupName: "Beta Labs",
        founderName: "Bea Cole",
        supportAreas: ["Fundraising"],
        updatedAt: "2026-05-05T12:00:00.000Z",
      })),
    ];

    const matches = searchAcceleratorNetworkDirectory({
      profiles,
      query: "fundraising",
    });

    expect(matches.map((match) => match.profile.id)).toEqual([
      "portal-alpha",
      "portal-beta",
    ]);
  });

  it("keeps intro recommendations focused on mutual value and suppresses weaker pairings", () => {
    const index = buildMultiFounderTenantIndexFixture();

    const recommendations = buildTenantControllerRecommendations({
      index,
    });

    const founderIntroRecommendations = recommendations.filter((entry) => entry.capability === "founder_matching");
    expect(founderIntroRecommendations).toEqual([
      expect.objectContaining({
        action: "Propose a founder intro between Atlas Health and Beacon Care",
        relatedPortalIds: ["portal-atlas", "portal-beacon"],
        confidence: 0.98,
      }),
    ]);
  });

  it("builds mentor matching as a reusable controller capability with ranked outputs", () => {
    const index = buildMultiFounderTenantIndexFixture();
    const mentors = buildTenantMentorFixtureSet();

    const matches = buildTenantMentorMatchEdgesForFounder({
      founderPortalId: "portal-atlas",
      index,
      mentors,
    });
    const recommendations = buildTenantControllerRecommendations({
      index,
      mentors,
    });

    expect(matches[0]).toMatchObject({
      mentorId: "mentor-ops",
      score: 17,
      reasons: [
        "Can advise on Go-To-Market / Hospital Pilots right now",
        "Relevant industry context: Health Tech",
        "Experienced with MVP-stage founders",
      ],
      confidence: 0.94,
    });
    expect(recommendations).toEqual(expect.arrayContaining([
      expect.objectContaining({
        capability: "mentor_matching",
        action: "Recommend Maya Chen for Atlas Health",
        relatedPortalIds: ["portal-atlas"],
      }),
    ]));
  });

  it("surfaces recent founder asks in founder-to-founder reasons when fresh field sources are available", () => {
    const index = buildTenantCapabilityFixtureIndex([
      buildTenantCapabilityRecord({
        portalId: "portal-signal-source",
        portalSlug: "signal-source",
        startupName: "Signal Source",
        founderName: "Sam Founder",
        supportAreas: ["Hiring", "Fundraising"],
        updatedAt: "2026-05-04T12:00:00.000Z",
        fieldSources: {
          supportAreas: {
            path: "acceleratorDataPack.networking.supportAreas",
            source: "founder_portal_update",
            updatedAt: "2026-05-03T09:00:00.000Z",
          },
        },
      }),
      buildTenantCapabilityRecord({
        portalId: "portal-fit-target",
        portalSlug: "fit-target",
        startupName: "Fit Target",
        founderName: "Tia Operator",
        expertiseOffered: ["Hiring", "Fundraising"],
        strengths: ["Operations"],
        updatedAt: "2026-05-04T11:00:00.000Z",
      }),
    ]);

    const matches = buildTenantFounderMatchEdgesForSourcePortal({
      sourcePortalId: "portal-signal-source",
      index,
    });

    expect(matches[0]?.reasons).toContain("Recent founder ask fit: Hiring / Fundraising");
  });

  it("surfaces recent founder asks in mentor-match reasons when fresh field sources are available", () => {
    const index = buildTenantCapabilityFixtureIndex([
      buildTenantCapabilityRecord({
        portalId: "portal-mentor-source",
        portalSlug: "mentor-source",
        startupName: "Mentor Source",
        founderName: "Mina Founder",
        stage: "Seed",
        industries: ["Fintech"],
        supportAreas: ["Hiring"],
        updatedAt: "2026-05-04T12:00:00.000Z",
        fieldSources: {
          supportAreas: {
            path: "acceleratorDataPack.networking.supportAreas",
            source: "founder_portal_update",
            updatedAt: "2026-05-03T08:00:00.000Z",
          },
        },
      }),
    ]);

    const matches = buildTenantMentorMatchEdgesForFounder({
      founderPortalId: "portal-mentor-source",
      index,
      mentors: [
        {
          tenantId: "tenant-1",
          mentorId: "mentor-sales",
          mentorName: "Maya Chen",
          headline: "B2B sales mentor",
          industries: ["Fintech"],
          expertise: ["Hiring"],
          strengths: ["Revenue Operations"],
          topics: ["Sales"],
          compatibleStages: ["Seed"],
          availability: "available",
          capacity: 2,
          updatedAt: "2026-05-04T11:00:00.000Z",
        },
      ],
    });

    expect(matches[0]?.reasons).toContain("Recent founder ask: Hiring");
  });
});
