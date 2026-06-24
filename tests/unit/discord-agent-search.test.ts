import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";
import { mapTenantPortfolioIndexRecordToNetworkDirectoryProfile } from "@/lib/accelerator/network-directory/load";
import {
  TENANT_MATCH_SOURCE_PORTAL_ID,
  buildMultiFounderTenantIndexFixture,
} from "./tenant-controller-capabilities.fixtures";

const {
  loadAcceleratorNetworkDirectoryContextMock,
  inferAcceleratorNetworkDirectoryMatchesMock,
  inferFounderNetworkMatchesMock,
} = vi.hoisted(() => ({
  loadAcceleratorNetworkDirectoryContextMock: vi.fn(),
  inferAcceleratorNetworkDirectoryMatchesMock: vi.fn(),
  inferFounderNetworkMatchesMock: vi.fn(),
}));

vi.mock("@/lib/accelerator/network-directory/load", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/accelerator/network-directory/load")>();
  return {
    ...actual,
    loadAcceleratorNetworkDirectoryContext: loadAcceleratorNetworkDirectoryContextMock,
  };
});

vi.mock("@/lib/accelerator/network-directory/inference", () => ({
  inferAcceleratorNetworkDirectoryMatches: inferAcceleratorNetworkDirectoryMatchesMock,
}));

vi.mock("@/lib/accelerator/founder-network", () => ({
  inferFounderNetworkMatches: inferFounderNetworkMatchesMock,
}));

import { answerDiscordNetworkingQuestion } from "@/lib/accelerator/discord-agent/search";

const DATA_PACK: AcceleratorDataPack = {
  founder: {
    name: "Alicia Stone",
    role: "CEO",
    email: "alicia@atlashealth.example.com",
    phone: null,
    bio: null,
    location: "Toronto",
    link: null,
    imageUrl: null,
    identityGradientKey: "bfn_blue",
  },
  startup: {
    name: "Atlas Health",
    companyName: null,
    oneLiner: "Care navigation for newcomer families",
    overview: null,
    problem: null,
    solution: null,
    market: null,
    stage: "MVP",
    location: "Toronto",
    founded: null,
    teamSize: null,
    website: null,
    demoUrl: null,
    logoUrl: null,
    vision: null,
    businessModel: null,
    industries: ["Health Tech"],
    socialHandles: [],
    incorporated: null,
    externalFunding: null,
  },
  pitch: {
    summary: null,
    ask: "Warm intros to pilot-friendly clinic operators.",
    deckSummary: null,
  },
  traction: {
    summary: "Hospital pilots are active.",
    revenueStatus: null,
    metrics: [],
  },
  program: {
    cohort: "BFN 2026",
    goals: ["Hospital pilots"],
    milestones: [],
    challenges: "Tighten pilot conversion",
    successDefinition: null,
    expectations: null,
  },
  networking: {
    openTo: ["Peer Mentorship"],
    supportAreas: ["Fundraising"],
    supportQuestions: [],
    biggestHurdle: null,
    mentorExpertise: ["Go-to-market"],
    learningPreference: null,
    resourceGaps: null,
    strengths: ["Community Design"],
    growthAreas: ["Fundraising"],
    expertiseOffered: ["Product Strategy"],
    peerTopics: [],
    giveHelpStyle: null,
    qualitiesSought: [],
    qualitiesContext: null,
    workingStyle: null,
    personalDevelopmentGoals: [],
    feedbackApproach: null,
    currentTools: [],
  },
  team: {
    founders: [],
    members: [],
    advisors: [],
  },
  documents: {
    deck: null,
    resources: [],
  },
  fleet: {
    id: null,
    slug: null,
    name: null,
    cohort: "BFN 2026",
    program: null,
  },
  branding: {
    tenantName: "BFN",
    accentColor: null,
    logoUrl: null,
  },
};

describe("discord agent networking adapter", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("routes intro-style questions through the founder-network adapter", async () => {
    const index = buildMultiFounderTenantIndexFixture();

    loadAcceleratorNetworkDirectoryContextMock.mockResolvedValue({
      index,
      data: {
        tenant: index.tenant,
        profiles: index.records.map((record) => mapTenantPortfolioIndexRecordToNetworkDirectoryProfile(record)),
        sourceProfile: null,
      },
    });
    inferFounderNetworkMatchesMock.mockResolvedValue({
      matches: [{
        id: "portal-beacon",
        slug: "beacon-care",
        founderName: "Bianca Reed",
        startupName: "Beacon Care",
        summary: "Family care coordination with an AI assistant",
        href: "/beacon-care",
        score: 13,
        reasons: [
          "Shared industry fit: Health Tech",
          "Common support areas: Fundraising",
        ],
        feedback: {
          acceptedAt: null,
          repliedAt: null,
          metAt: null,
          usefulAt: null,
          notUsefulAt: null,
          latestOutcome: null,
        },
      }],
      mode: "rules",
      provider: null,
      model: null,
      auditId: null,
    });

    const result = await answerDiscordNetworkingQuestion({
      db: {} as never,
      tenantSlug: "bfn-uoft",
      currentPortalId: TENANT_MATCH_SOURCE_PORTAL_ID,
      dataPack: DATA_PACK,
      query: "who should we meet about fundraising?",
    });

    expect(inferFounderNetworkMatchesMock).toHaveBeenCalledWith(expect.objectContaining({
      sourcePortalId: TENANT_MATCH_SOURCE_PORTAL_ID,
      query: "who should we meet about fundraising?",
    }));
    expect(inferAcceleratorNetworkDirectoryMatchesMock).not.toHaveBeenCalled();
    expect(result.kind).toBe("founder_match");
    expect(result.answer).toContain("Best founder matches for Atlas Health");
    expect(result.answer).toContain("Beacon Care");
  });

  it("routes directory search questions through the existing directory inference path", async () => {
    const index = buildMultiFounderTenantIndexFixture();
    const profiles = index.records.map((record) => mapTenantPortfolioIndexRecordToNetworkDirectoryProfile(record));
    const beaconProfile = profiles.find((profile) => profile.id === "portal-beacon");
    if (!beaconProfile) {
      throw new Error("Expected beacon profile fixture");
    }

    loadAcceleratorNetworkDirectoryContextMock.mockResolvedValue({
      index,
      data: {
        tenant: index.tenant,
        profiles,
        sourceProfile: profiles.find((profile) => profile.id === TENANT_MATCH_SOURCE_PORTAL_ID) ?? null,
      },
    });
    inferAcceleratorNetworkDirectoryMatchesMock.mockResolvedValue({
      matches: [{
        profile: beaconProfile,
        score: 72,
        reasons: ["Shared industry fit: Health Tech", "Common support areas: Fundraising"],
        relationshipSummary: "Health-tech founder with fundraising overlap.",
        matchedSignals: ["industry:health-tech", "support_area:fundraising"],
        inferenceMode: "rules",
        confidence: 0.8,
      }],
      mode: "rules",
      provider: null,
      model: null,
      auditId: null,
    });

    const result = await answerDiscordNetworkingQuestion({
      db: {} as never,
      tenantSlug: "bfn-uoft",
      currentPortalId: TENANT_MATCH_SOURCE_PORTAL_ID,
      dataPack: DATA_PACK,
      query: "search the directory for fundraising founders",
    });

    expect(inferAcceleratorNetworkDirectoryMatchesMock).toHaveBeenCalledWith(expect.objectContaining({
      tenantId: index.tenant.id,
      tenantName: index.tenant.name,
      query: "search the directory for fundraising founders",
    }));
    expect(result.kind).toBe("directory_search");
    expect(result.answer).toContain("fundraising founders");
    expect(result.answer).toContain("Bianca Reed");
  });

  it("fails safely when the tenant directory context is unavailable", async () => {
    loadAcceleratorNetworkDirectoryContextMock.mockResolvedValue(null);

    const result = await answerDiscordNetworkingQuestion({
      db: {} as never,
      tenantSlug: "bfn-uoft",
      currentPortalId: TENANT_MATCH_SOURCE_PORTAL_ID,
      dataPack: DATA_PACK,
      query: "search the directory for fundraising founders",
    });

    expect(result.resultCount).toBe(0);
    expect(result.answer).toContain("can't reach the BFN directory context");
  });
});
