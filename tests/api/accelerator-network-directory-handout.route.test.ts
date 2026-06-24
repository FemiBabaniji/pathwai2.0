import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AcceleratorNetworkDirectoryProfile } from "@/lib/accelerator/network-directory/types";

const {
  getDemoAdminClientMock,
  createClientMock,
  resolveTenantBySlugMock,
  resolveAcceleratorDirectoryAccessMock,
  loadCachedAcceleratorNetworkDirectoryProfilesMock,
  loadAcceleratorNetworkDirectoryContextMock,
  loadAcceleratorTenantProductConfigMock,
  buildAcceleratorNetworkDirectoryRuleMatchesMock,
  inferAcceleratorNetworkDirectoryMatchesMock,
  loadTenantRolloutEvaluationMock,
} = vi.hoisted(() => ({
  getDemoAdminClientMock: vi.fn(),
  createClientMock: vi.fn(),
  resolveTenantBySlugMock: vi.fn(),
  resolveAcceleratorDirectoryAccessMock: vi.fn(),
  loadCachedAcceleratorNetworkDirectoryProfilesMock: vi.fn(),
  loadAcceleratorNetworkDirectoryContextMock: vi.fn(),
  loadAcceleratorTenantProductConfigMock: vi.fn(),
  buildAcceleratorNetworkDirectoryRuleMatchesMock: vi.fn(),
  inferAcceleratorNetworkDirectoryMatchesMock: vi.fn(),
  loadTenantRolloutEvaluationMock: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: createClientMock,
}));

vi.mock("@/lib/tenant/resolve", () => ({
  resolveTenantBySlug: resolveTenantBySlugMock,
}));

vi.mock("@/lib/accelerator/directory-access", () => ({
  resolveAcceleratorDirectoryAccess: resolveAcceleratorDirectoryAccessMock,
}));

vi.mock("@/lib/accelerator/productization", () => ({
  loadAcceleratorTenantProductConfig: loadAcceleratorTenantProductConfigMock,
}));

vi.mock("@/lib/accelerator/network-directory/load-cached-profiles", () => ({
  loadCachedAcceleratorNetworkDirectoryProfiles: loadCachedAcceleratorNetworkDirectoryProfilesMock,
}));

vi.mock("@/lib/accelerator/network-directory/load", () => ({
  loadAcceleratorNetworkDirectoryContext: loadAcceleratorNetworkDirectoryContextMock,
}));

vi.mock("@/lib/accelerator/network-directory/build-surface-matches", () => ({
  buildAcceleratorNetworkDirectoryRuleMatches: buildAcceleratorNetworkDirectoryRuleMatchesMock,
}));

vi.mock("@/lib/accelerator/network-directory/inference", () => ({
  inferAcceleratorNetworkDirectoryMatches: inferAcceleratorNetworkDirectoryMatchesMock,
}));

vi.mock("@/lib/accelerator/rollout-experiments", () => ({
  loadTenantRolloutEvaluation: loadTenantRolloutEvaluationMock,
}));

function buildProfile(overrides: Partial<AcceleratorNetworkDirectoryProfile>): AcceleratorNetworkDirectoryProfile {
  return {
    id: "portal-atlas",
    slug: "atlas-health",
    founderName: "Alicia Stone",
    founderRole: "Founder & CEO",
    founderLocation: "Toronto",
    founderBio: "Founder profile",
    imageUrl: null,
    startupName: "Atlas Health",
    headline: "Care navigation for newcomer families",
    stage: "Pilot",
    industries: ["Health Tech"],
    cohort: "BFN 2026",
    openTo: ["Pilot partners", "Investors"],
    supportAreas: ["Fundraising"],
    mentorExpertise: ["Operator mentorship"],
    expertiseOffered: ["Product strategy"],
    peerTopics: [],
    strengths: [],
    growthAreas: [],
    goals: [],
    qualitiesSought: [],
    currentTools: [],
    links: [],
    updatedAt: "2026-05-04T12:00:00.000Z",
    publishedAt: "2026-05-04T12:00:00.000Z",
    ...overrides,
  };
}

function buildVisibleRecord(profile: AcceleratorNetworkDirectoryProfile) {
  return {
    tenantId: "tenant-1",
    portalId: profile.id,
    portalSlug: profile.slug,
    packetId: null,
    portalSource: null,
    founderName: profile.founderName,
    founderEmail: null,
    founderRole: profile.founderRole,
    founderLocation: profile.founderLocation,
    founderBio: profile.founderBio,
    startupName: profile.startupName,
    headline: profile.headline,
    stage: profile.stage,
    revenueStatus: null,
    industries: profile.industries,
    cohort: profile.cohort,
    openTo: profile.openTo,
    supportAreas: profile.supportAreas,
    supportQuestions: [],
    mentorExpertise: profile.mentorExpertise,
    expertiseOffered: profile.expertiseOffered,
    peerTopics: profile.peerTopics,
    strengths: profile.strengths,
    growthAreas: profile.growthAreas,
    goals: profile.goals,
    qualitiesSought: profile.qualitiesSought,
    currentTools: profile.currentTools,
    links: profile.links,
    readinessScore: null,
    readinessLabel: null,
    founderClaimed: true,
    status: "published" as const,
    updatedAt: profile.updatedAt,
    publishedAt: profile.publishedAt,
    lastActivityAt: profile.updatedAt,
  };
}

describe("accelerator network directory handout route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    getDemoAdminClientMock.mockReturnValue({ id: "db" });
    createClientMock.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: "user-1",
              email: "alicia@example.com",
            },
          },
        }),
      },
    });
    resolveTenantBySlugMock.mockResolvedValue({
      id: "tenant-1",
      slug: "bfn-uoft",
      name: "BFN Incubator UofT",
    });
    loadAcceleratorTenantProductConfigMock.mockResolvedValue({
      directoryAccessPolicy: "member_or_portal_holder",
    });
    resolveAcceleratorDirectoryAccessMock.mockResolvedValue({
      ok: true,
      accessMode: "portal_holder",
    });
    loadTenantRolloutEvaluationMock.mockResolvedValue({
      tenantId: "tenant-1",
      rolloutState: "enabled",
      features: {
        founder_intro_recommendations: {
          enabled: true,
          source: "default",
          reason: "Enabled for test coverage.",
        },
        founder_ai_search: {
          enabled: true,
          source: "default",
          reason: "Enabled for test coverage.",
        },
      },
      experimentControls: [],
      updatedAt: null,
    });
  });

  it("returns a branded pdf handout for the live shortlist", async () => {
    const profiles = [
      buildProfile({}),
      buildProfile({
        id: "portal-beacon",
        slug: "beacon-care",
        founderName: "Bianca Reed",
        startupName: "Beacon Care",
        headline: "Medication adherence support for frontline clinics",
        supportAreas: ["Pilot partners", "Community distribution"],
        expertiseOffered: ["Clinical operations"],
      }),
    ];
    const shortlist = [
      {
        profile: profiles[1],
        score: 93,
        reasons: ["Open to pilot partners and active community distribution help."],
        relationshipSummary: "Strong fit for pilot-partner conversations tied to care delivery.",
        matchedSignals: ["open_to:pilot partners"],
        inferenceMode: "ai" as const,
        inferenceProvider: "openai",
        inferenceModel: "gpt-4o-mini",
        confidence: 0.91,
      },
    ];

    loadAcceleratorNetworkDirectoryContextMock.mockResolvedValue({
      index: { tenant: { id: "tenant-1" }, records: [] },
      settings: null,
      data: {
        tenant: {
          id: "tenant-1",
          slug: "bfn-uoft",
          name: "BFN Incubator UofT",
          hostname: "bfn.example.com",
          productPresetKey: "bfn_networking",
          publicRouteStyle: "default_host",
          brandLogoSrc: "/brand/bfn-logo-colour.png",
        },
        stats: {
          totalProfiles: profiles.length,
          openToIntroProfiles: profiles.length,
          expertiseProfiles: profiles.length,
          supportProfiles: profiles.length,
          scopeCounts: {
            all: profiles.length,
            pilot: profiles.length,
            recent: profiles.length,
            smart: profiles.length,
          },
        },
        profiles,
        sourceProfile: profiles[0],
      },
      visibleRecords: profiles.map((profile) => buildVisibleRecord(profile)),
    });
    loadCachedAcceleratorNetworkDirectoryProfilesMock.mockResolvedValue(profiles);
    buildAcceleratorNetworkDirectoryRuleMatchesMock.mockReturnValue(shortlist);
    inferAcceleratorNetworkDirectoryMatchesMock.mockResolvedValue({
      matches: shortlist,
      mode: "ai",
      provider: "openai",
      model: "gpt-4o-mini",
      auditId: "audit-1",
      summary: "Pilot-ready health founders are rising to the top.",
    });

    const { GET } = await import("@/app/api/accelerator/network-directory/handout/route");
    const response = await GET(new NextRequest("http://localhost/api/accelerator/network-directory/handout?tenantSlug=bfn-uoft&fromSlug=atlas-health&accessPortalSlug=atlas-health&token=share-1&query=pilot%20partners&scope=smart&searchMode=ai"));
    const pdfText = Buffer.from(await response.arrayBuffer()).toString("utf-8");

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/pdf");
    expect(response.headers.get("content-disposition")).toContain("directory-handout");
    expect(buildAcceleratorNetworkDirectoryRuleMatchesMock).toHaveBeenCalledWith({
      index: { tenant: { id: "tenant-1" }, records: [] },
      profiles,
      query: "pilot partners",
      sourceProfile: profiles[0],
      settings: null,
      limit: null,
    });
    expect(inferAcceleratorNetworkDirectoryMatchesMock).toHaveBeenCalledWith({
      tenantId: "tenant-1",
      tenantName: "BFN Incubator UofT",
      profiles,
      query: "pilot partners",
      sourceProfile: profiles[0],
      limit: null,
      fallbackMatches: shortlist,
    });
    expect(response.headers.get("content-disposition")).toContain("pilot-partners-smart-directory-handout");
    expect(pdfText).toContain("BFN Incubator UofT directory handout");
  });
});
