import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AcceleratorNetworkDirectoryProfile } from "@/lib/accelerator/network-directory/types";
import { DEFAULT_ACCELERATOR_FOUNDER_INTAKE_TENANT_SLUG } from "@/lib/accelerator/defaults";

const {
  getDemoAdminClientMock,
  createClientMock,
  resolveTenantBySlugMock,
  resolveAcceleratorDirectoryAccessMock,
  hydrateAcceleratorNetworkDirectoryProfilesMock,
  loadCachedAcceleratorNetworkDirectoryProfilesMock,
  loadAcceleratorNetworkDirectoryContextMock,
  loadAcceleratorTenantProductConfigMock,
  buildAcceleratorNetworkDirectoryRuleMatchesMock,
  inferAcceleratorNetworkDirectoryMatchesMock,
  requestAnalyticsHealthRefreshMock,
  loadTenantRolloutEvaluationMock,
} = vi.hoisted(() => ({
  getDemoAdminClientMock: vi.fn(),
  createClientMock: vi.fn(),
  resolveTenantBySlugMock: vi.fn(),
  resolveAcceleratorDirectoryAccessMock: vi.fn(),
  hydrateAcceleratorNetworkDirectoryProfilesMock: vi.fn(),
  loadCachedAcceleratorNetworkDirectoryProfilesMock: vi.fn(),
  loadAcceleratorNetworkDirectoryContextMock: vi.fn(),
  loadAcceleratorTenantProductConfigMock: vi.fn(),
  buildAcceleratorNetworkDirectoryRuleMatchesMock: vi.fn(),
  inferAcceleratorNetworkDirectoryMatchesMock: vi.fn(),
  requestAnalyticsHealthRefreshMock: vi.fn(),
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
  buildAcceleratorDocumentsFilterSystemAiIndex: vi.fn(() => null),
  getDefaultAcceleratorDocumentFilterDefinition: vi.fn(() => null),
  loadAcceleratorTenantProductConfig: loadAcceleratorTenantProductConfigMock,
  normalizeAcceleratorDocumentFilterCapabilityIds: (capabilityIds: readonly string[]) => [...new Set(capabilityIds)],
  resolveAcceleratorDocumentsFilterSystemFromConfig: vi.fn(() => null),
}));

vi.mock("@/lib/accelerator/network-directory/load-cached-profiles", () => ({
  loadCachedAcceleratorNetworkDirectoryProfiles: loadCachedAcceleratorNetworkDirectoryProfilesMock,
}));

vi.mock("@/lib/accelerator/network-directory/load", () => ({
  hydrateAcceleratorNetworkDirectoryProfiles: hydrateAcceleratorNetworkDirectoryProfilesMock,
  loadAcceleratorNetworkDirectoryContext: loadAcceleratorNetworkDirectoryContextMock,
}));

vi.mock("@/lib/accelerator/network-directory/build-surface-matches", () => ({
  buildAcceleratorNetworkDirectoryRuleMatches: buildAcceleratorNetworkDirectoryRuleMatchesMock,
}));

vi.mock("@/lib/accelerator/network-directory/inference", () => ({
  inferAcceleratorNetworkDirectoryMatches: inferAcceleratorNetworkDirectoryMatchesMock,
}));

vi.mock("@/lib/accelerator/background-jobs/request-analytics-health-refresh", () => ({
  requestAnalyticsHealthRefresh: requestAnalyticsHealthRefreshMock,
}));

vi.mock("@/lib/accelerator/rollout-experiments", () => ({
  loadTenantRolloutEvaluation: loadTenantRolloutEvaluationMock,
}));

function buildProfile(overrides: Partial<AcceleratorNetworkDirectoryProfile>): AcceleratorNetworkDirectoryProfile {
  return {
    id: "portal-atlas",
    slug: "atlas-health",
    founderName: "Alicia Stone",
    founderRole: "Founder",
    founderLocation: "Toronto",
    founderBio: "Founder profile",
    startupName: "Atlas Health",
    headline: "Care navigation for newcomer families",
    stage: "MVP",
    industries: ["Health Tech"],
    cohort: "BFN 2026",
    openTo: ["Peer Mentorship"],
    supportAreas: ["Fundraising"],
    mentorExpertise: [],
    expertiseOffered: ["Product Strategy"],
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
    links: [],
    readinessScore: null,
    readinessLabel: null,
    founderClaimed: true,
    status: "published" as const,
    updatedAt: profile.updatedAt,
    publishedAt: profile.publishedAt,
    lastActivityAt: profile.updatedAt,
  };
}

describe("accelerator network directory infer route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    hydrateAcceleratorNetworkDirectoryProfilesMock.mockImplementation((records: Array<ReturnType<typeof buildVisibleRecord>>) => (
      records.map((record) => buildProfile({
        id: record.portalId,
        slug: record.portalSlug,
        founderName: record.founderName ?? "Founder",
        founderRole: record.founderRole,
        founderLocation: record.founderLocation,
        founderBio: record.founderBio,
        startupName: record.startupName,
        headline: record.headline,
        stage: record.stage,
        industries: [...record.industries],
        cohort: record.cohort,
        openTo: [...record.openTo],
        supportAreas: [...record.supportAreas],
        mentorExpertise: [...record.mentorExpertise],
        expertiseOffered: [...record.expertiseOffered],
        peerTopics: [...record.peerTopics],
        strengths: [...record.strengths],
        growthAreas: [...record.growthAreas],
        goals: [...record.goals],
        qualitiesSought: [...record.qualitiesSought],
        currentTools: [...record.currentTools],
        updatedAt: record.updatedAt,
        publishedAt: record.publishedAt,
      }))
    ));
    loadCachedAcceleratorNetworkDirectoryProfilesMock.mockImplementation(async (args: {
      records: Array<ReturnType<typeof buildVisibleRecord>>;
    }) => hydrateAcceleratorNetworkDirectoryProfilesMock(args.records));
    requestAnalyticsHealthRefreshMock.mockResolvedValue(null);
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

  it("builds controller-derived fallback matches before AI inference for source-profile suggestions", async () => {
    const profiles = [
      buildProfile({}),
      buildProfile({
        id: "portal-beacon",
        slug: "beacon-care",
        founderName: "Bianca Reed",
        startupName: "Beacon Care",
      }),
    ];
    const fallbackMatches = [
      {
        profile: profiles[1],
        score: 12,
        reasons: ["Shared industry fit: Health Tech"],
        relationshipSummary: "Shared industry fit: Health Tech",
        matchedSignals: ["industry:health tech"],
        inferenceMode: "rules" as const,
        inferenceProvider: null,
        inferenceModel: null,
      },
    ];

    getDemoAdminClientMock.mockReturnValue({
      id: "db",
      rpc: vi.fn().mockResolvedValue({ data: "evt-1", error: null }),
    });
    resolveTenantBySlugMock.mockResolvedValue({
      id: "tenant-1",
      slug: DEFAULT_ACCELERATOR_FOUNDER_INTAKE_TENANT_SLUG,
      name: "BFN",
    });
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
    loadAcceleratorTenantProductConfigMock.mockResolvedValue({
      directoryAccessPolicy: "member_or_portal_holder",
    });
    resolveAcceleratorDirectoryAccessMock.mockResolvedValue({
      ok: true,
      accessMode: "portal_holder",
    });
    loadAcceleratorNetworkDirectoryContextMock.mockResolvedValue({
      index: { tenant: { id: "tenant-1" }, records: [] },
      data: {
        tenant: {
          id: "tenant-1",
          slug: DEFAULT_ACCELERATOR_FOUNDER_INTAKE_TENANT_SLUG,
          name: "BFN",
          hostname: "bfn.example.com",
          productPresetKey: "bfn_networking",
          publicRouteStyle: "default_host",
        },
        stats: {
          totalProfiles: profiles.length,
          openToIntroProfiles: profiles.length,
          expertiseProfiles: profiles.length,
          supportProfiles: profiles.length,
          scopeCounts: {
            all: profiles.length,
            pilot: 0,
            recent: profiles.length,
            smart: profiles.length,
          },
        },
        profiles,
        sourceProfile: profiles[0],
      },
      visibleRecords: profiles.map((profile) => buildVisibleRecord(profile)),
    });
    buildAcceleratorNetworkDirectoryRuleMatchesMock.mockReturnValue(fallbackMatches);
    inferAcceleratorNetworkDirectoryMatchesMock.mockResolvedValue({
      matches: fallbackMatches,
      mode: "rules",
      provider: null,
      model: null,
      auditId: null,
    });

    const { POST } = await import("@/app/api/accelerator/network-directory/infer/route");
    const response = await POST(new NextRequest("http://localhost/api/accelerator/network-directory/infer", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: DEFAULT_ACCELERATOR_FOUNDER_INTAKE_TENANT_SLUG,
        fromSlug: "atlas-health",
        accessPortalSlug: "atlas-health",
        token: "share-1",
        limit: 3,
      }),
    }));
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(buildAcceleratorNetworkDirectoryRuleMatchesMock).toHaveBeenCalledWith({
      index: { tenant: { id: "tenant-1" }, records: [] },
      profiles,
      query: "",
      sourceProfile: profiles[0],
      limit: 3,
    });
    expect(inferAcceleratorNetworkDirectoryMatchesMock).not.toHaveBeenCalled();
    expect(json.matches[0]).toMatchObject({
      profile: {
        id: "portal-beacon",
      },
      score: 12,
    });
    expect(json.mode).toBe("rules");
  }, 15000);

  it("pages default directory browse results without invoking the match pipeline", async () => {
    const profiles = [
      buildProfile({
        id: "portal-atlas",
        slug: "atlas-health",
        founderName: "Alicia Stone",
        startupName: "Atlas Health",
        stage: "Pilot",
      }),
      buildProfile({
        id: "portal-beacon",
        slug: "beacon-care",
        founderName: "Bianca Reed",
        startupName: "Beacon Care",
        supportAreas: [],
      }),
      buildProfile({
        id: "portal-cinder",
        slug: "cinder-ops",
        founderName: "Cara Mills",
        startupName: "Cinder Ops",
      }),
    ];

    getDemoAdminClientMock.mockReturnValue({
      id: "db",
      rpc: vi.fn().mockResolvedValue({ data: null, error: null }),
    });
    resolveTenantBySlugMock.mockResolvedValue({
      id: "tenant-1",
      slug: DEFAULT_ACCELERATOR_FOUNDER_INTAKE_TENANT_SLUG,
      name: "BFN",
    });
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
    loadAcceleratorTenantProductConfigMock.mockResolvedValue({
      directoryAccessPolicy: "member_or_portal_holder",
    });
    resolveAcceleratorDirectoryAccessMock.mockResolvedValue({
      ok: true,
      accessMode: "portal_holder",
    });
    loadAcceleratorNetworkDirectoryContextMock.mockResolvedValue({
      index: { tenant: { id: "tenant-1" }, records: [] },
      data: {
        tenant: {
          id: "tenant-1",
          slug: DEFAULT_ACCELERATOR_FOUNDER_INTAKE_TENANT_SLUG,
          name: "BFN",
          hostname: "bfn.example.com",
          productPresetKey: "bfn_networking",
          publicRouteStyle: "default_host",
        },
        stats: {
          totalProfiles: profiles.length,
          openToIntroProfiles: profiles.length,
          expertiseProfiles: profiles.length,
          supportProfiles: profiles.filter((profile) => profile.supportAreas.length > 0).length,
          scopeCounts: {
            all: profiles.length,
            pilot: 1,
            recent: profiles.length,
            smart: profiles.length,
          },
        },
        profiles,
        sourceProfile: null,
      },
      visibleRecords: profiles.map((profile) => buildVisibleRecord(profile)),
      settings: {
        automation: {
          matchingSuggestions: true,
        },
      },
    });

    const { POST } = await import("@/app/api/accelerator/network-directory/infer/route");
    const response = await POST(new NextRequest("http://localhost/api/accelerator/network-directory/infer", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: DEFAULT_ACCELERATOR_FOUNDER_INTAKE_TENANT_SLUG,
        accessPortalSlug: "atlas-health",
        token: "share-1",
        page: 2,
        pageSize: 1,
        scope: "all",
      }),
    }));
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(buildAcceleratorNetworkDirectoryRuleMatchesMock).not.toHaveBeenCalled();
    expect(inferAcceleratorNetworkDirectoryMatchesMock).not.toHaveBeenCalled();
    expect(loadCachedAcceleratorNetworkDirectoryProfilesMock).not.toHaveBeenCalled();
    expect(loadTenantRolloutEvaluationMock).not.toHaveBeenCalled();
    expect(json.matches).toHaveLength(1);
    expect(json.matches[0]).toMatchObject({
      profile: {
        founderName: "Bianca Reed",
        id: "portal-beacon",
      },
    });
    expect(json.totalMatches).toBe(3);
    expect(json.totalPages).toBe(3);
    expect(json.scopeCounts).toMatchObject({
      all: 3,
      pilot: 1,
    });
  }, 15000);
});
