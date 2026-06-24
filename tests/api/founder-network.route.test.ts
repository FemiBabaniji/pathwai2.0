import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildAcceleratorPublishedSnapshot } from "../unit/tenant-portfolio-index.fixtures";
import { buildMultiFounderTenantIndexFixture } from "../unit/tenant-controller-capabilities.fixtures";

const {
  getDemoAdminClientMock,
  createClientMock,
  loadAcceleratorAdminSettingsForTenantMock,
  loadFounderPortalEditingSessionMock,
  loadTenantPortfolioIndexMock,
  loadPersistedTenantCapabilityProjectionMock,
  inferAcceleratorNetworkDirectoryMatchesMock,
  requestAnalyticsHealthRefreshMock,
  loadTenantRolloutEvaluationMock,
} = vi.hoisted(() => ({
  getDemoAdminClientMock: vi.fn(),
  createClientMock: vi.fn(),
  loadAcceleratorAdminSettingsForTenantMock: vi.fn(),
  loadFounderPortalEditingSessionMock: vi.fn(),
  loadTenantPortfolioIndexMock: vi.fn(),
  loadPersistedTenantCapabilityProjectionMock: vi.fn(),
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

vi.mock("@/lib/accelerator/founder-portal-session", () => ({
  loadFounderPortalEditingSession: loadFounderPortalEditingSessionMock,
}));

vi.mock("@/lib/accelerator/network-directory/inference", () => ({
  inferAcceleratorNetworkDirectoryMatches: inferAcceleratorNetworkDirectoryMatchesMock,
}));

vi.mock("@/lib/accelerator/background-jobs/tenant-capability-projections", () => ({
  loadPersistedTenantCapabilityProjection: loadPersistedTenantCapabilityProjectionMock,
}));

vi.mock("@/lib/accelerator/background-jobs/request-analytics-health-refresh", () => ({
  requestAnalyticsHealthRefresh: requestAnalyticsHealthRefreshMock,
}));

vi.mock("@/lib/accelerator/rollout-experiments", () => ({
  loadTenantRolloutEvaluation: loadTenantRolloutEvaluationMock,
}));

vi.mock("@/lib/accelerator/tenant-controller", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/tenant-controller")>("@/lib/accelerator/tenant-controller");

  return {
    ...actual,
    loadTenantPortfolioIndex: loadTenantPortfolioIndexMock,
  };
});

vi.mock("@/lib/accelerator/admin-settings", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/admin-settings")>("@/lib/accelerator/admin-settings");

  return {
    ...actual,
    loadAcceleratorAdminSettingsForTenant: loadAcceleratorAdminSettingsForTenantMock,
  };
});

describe("founder network route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    requestAnalyticsHealthRefreshMock.mockResolvedValue(null);
    loadAcceleratorAdminSettingsForTenantMock.mockResolvedValue({
      programName: "BFN Incubator UofT",
      cohortLabel: "Summer 2026",
      directoryVisibility: true,
      allowPublicProfiles: true,
      reviewBeforePublish: true,
      matchingEnabled: true,
      profileRequirements: {
        founderIdentity: "optional",
        founderSnapshot: "optional",
        ventureSummary: "optional",
        documents: "optional",
        links: "optional",
        tractionMetrics: "optional",
      },
      completionThreshold: 50,
      promptSparseProfiles: true,
      roleLimits: {
        profileReviewers: 3,
        mentorManagers: 2,
        assignmentManagers: 2,
      },
      notifications: {
        mentorInvitationEmails: true,
        founderReminders: true,
        assignmentNotifications: true,
      },
      automation: {
        matchingSuggestions: true,
        autoAssignNewMembers: false,
        minimumMatchConfidence: 0,
      },
      onboarding: {
        compactIntakeCompletedAt: null,
      },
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

  it("returns controller-derived founder matches on GET without recomputing from raw datapacks", async () => {
    const index = buildMultiFounderTenantIndexFixture();

    const db = {
      id: "db",
      rpc: vi.fn().mockResolvedValue({ data: "evt-1", error: null }),
    };
    getDemoAdminClientMock.mockReturnValue(db);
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
    loadFounderPortalEditingSessionMock.mockResolvedValue({
      ok: true,
      session: {
        founderClaimed: true,
        connection: {
          audits: [],
          health: {
            overallStatus: "healthy",
            healthyCount: 2,
            needsAttentionCount: 0,
            pendingAsyncCount: 0,
            blockedCount: 0,
            blockers: [],
            nextStep: null,
          },
          currentMatchCount: 1,
          zeroMatchState: false,
          refreshPending: false,
          highlightedWidgetId: null,
        },
        context: {
          portal: {
            id: "portal-atlas",
            tenant_id: "tenant-1",
            name: "Atlas Health",
          },
          snapshot: buildAcceleratorPublishedSnapshot({
            startupName: "Atlas Health",
            founderName: "Alicia Stone",
          }),
        },
      },
    });
    loadTenantPortfolioIndexMock.mockResolvedValue(index);
    loadPersistedTenantCapabilityProjectionMock.mockResolvedValue({
      tenantId: "tenant-1",
      indexGeneratedAt: index.generatedAt,
      generatedAt: index.generatedAt,
      recordCount: index.recordCount,
      matchEdges: [
        {
          tenantId: "tenant-1",
          sourcePortalId: "portal-atlas",
          targetPortalId: "portal-beacon",
          score: 12,
          matchedSignals: [
            "industry:health tech",
            "support_area:fundraising",
            "open_to:peer mentorship",
          ],
          reasons: [
            "Shared industry fit: Health Tech",
            "Common support areas: Fundraising",
            "Aligned networking intent: Peer Mentorship",
          ],
          generatedAt: index.generatedAt,
          inferenceMode: "rules",
          inferenceProvider: null,
          inferenceModel: null,
        },
      ],
      insights: [],
      recommendations: [],
      lastReason: "tenant_index_refreshed",
    });

    const { GET } = await import("@/app/api/t/portal/[slug]/founder-network/route");
    const response = await GET(
      new NextRequest("http://localhost/api/t/portal/atlas-health/founder-network?token=share-1"),
      { params: Promise.resolve({ slug: "atlas-health" }) },
    );
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(loadTenantPortfolioIndexMock).toHaveBeenCalledWith({
      db,
      tenantId: "tenant-1",
    });
    expect(loadPersistedTenantCapabilityProjectionMock).toHaveBeenCalledWith({
      db,
      tenantId: "tenant-1",
    });
    expect(json.matches).toEqual(expect.arrayContaining([
      expect.objectContaining({
        id: "portal-beacon",
        founderName: "Bianca Reed",
        startupName: "Beacon Care",
        score: 12,
        reasons: [
          "Shared industry fit: Health Tech",
          "Common support areas: Fundraising",
          "Aligned networking intent: Peer Mentorship",
        ],
      }),
    ]));
    expect(json.connection).toMatchObject({
      currentMatchCount: 1,
      zeroMatchState: false,
    });
  });

  it("preserves the assistant answer contract on POST while using tenant-controller-backed matches", async () => {
    const index = buildMultiFounderTenantIndexFixture();
    const beaconRecord = index.records.find((record) => record.portalId === "portal-beacon");
    if (!beaconRecord) {
      throw new Error("Missing beacon fixture");
    }

    const db = {
      id: "db",
      rpc: vi.fn().mockResolvedValue({ data: "evt-2", error: null }),
    };
    getDemoAdminClientMock.mockReturnValue(db);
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
    loadFounderPortalEditingSessionMock.mockResolvedValue({
      ok: true,
      session: {
        founderClaimed: true,
        connection: {
          audits: [],
          health: {
            overallStatus: "healthy",
            healthyCount: 2,
            needsAttentionCount: 0,
            pendingAsyncCount: 0,
            blockedCount: 0,
            blockers: [],
            nextStep: null,
          },
          currentMatchCount: 1,
          zeroMatchState: false,
          refreshPending: false,
          highlightedWidgetId: null,
        },
        context: {
          portal: {
            id: "portal-atlas",
            tenant_id: "tenant-1",
            name: "Atlas Health",
          },
          snapshot: buildAcceleratorPublishedSnapshot({
            startupName: "Atlas Health",
            founderName: "Alicia Stone",
          }),
        },
      },
    });
    loadTenantPortfolioIndexMock.mockResolvedValue(index);
    loadPersistedTenantCapabilityProjectionMock.mockResolvedValue(null);
    inferAcceleratorNetworkDirectoryMatchesMock.mockResolvedValue({
      matches: [
        {
          profile: {
            id: beaconRecord.portalId,
            slug: beaconRecord.portalSlug,
            founderName: beaconRecord.founderName ?? "Bianca Reed",
            founderRole: beaconRecord.founderRole,
            founderLocation: beaconRecord.founderLocation,
            founderBio: beaconRecord.founderBio,
            startupName: beaconRecord.startupName,
            headline: beaconRecord.headline,
            stage: beaconRecord.stage,
            industries: [...beaconRecord.industries],
            cohort: beaconRecord.cohort,
            openTo: [...beaconRecord.openTo],
            supportAreas: [...beaconRecord.supportAreas],
            mentorExpertise: [...beaconRecord.mentorExpertise],
            expertiseOffered: [...beaconRecord.expertiseOffered],
            peerTopics: [...beaconRecord.peerTopics],
            strengths: [...beaconRecord.strengths],
            growthAreas: [...beaconRecord.growthAreas],
            goals: [...beaconRecord.goals],
            qualitiesSought: [...beaconRecord.qualitiesSought],
            currentTools: [...beaconRecord.currentTools],
            links: [],
            updatedAt: beaconRecord.updatedAt,
            publishedAt: beaconRecord.publishedAt,
          },
          score: 91,
          reasons: [
            "Shared industry fit: Health Tech",
            "Common support areas: Fundraising",
          ],
          relationshipSummary: "Beacon Care is a strong fit for fundraising-focused intros.",
          matchedSignals: [
            "industry:Health Tech",
            "support:Fundraising",
          ],
          inferenceMode: "ai",
          inferenceProvider: "openai",
          inferenceModel: "gpt-4o-mini",
        },
      ],
      mode: "ai",
      provider: "openai",
      model: "gpt-4o-mini",
      auditId: "audit-1",
    });

    const { POST } = await import("@/app/api/t/portal/[slug]/founder-network/route");
    const response = await POST(new NextRequest("http://localhost/api/t/portal/atlas-health/founder-network", {
      method: "POST",
      body: JSON.stringify({
        token: "share-1",
        message: "Who should I meet next for fundraising help?",
      }),
    }), { params: Promise.resolve({ slug: "atlas-health" }) });
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(inferAcceleratorNetworkDirectoryMatchesMock).toHaveBeenCalledWith(expect.objectContaining({
      tenantId: "tenant-1",
      sourceProfile: expect.objectContaining({
        id: "portal-atlas",
      }),
      query: "Who should I meet next for fundraising help?",
    }));
    expect(json.matches[0]).toMatchObject({
      id: "portal-beacon",
      startupName: "Beacon Care",
      score: 91,
    });
    expect(json.answer).toContain("Based on \"Who should I meet next for fundraising help?\"");
    expect(json.answer).toContain("Bianca Reed at Beacon Care");
    expect(json.mode).toBe("ai");
  });
});
