import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildAcceleratorPublishedSnapshot } from "../unit/tenant-portfolio-index.fixtures";
import { buildMultiFounderTenantIndexFixture } from "../unit/tenant-controller-capabilities.fixtures";

const {
  createClientMock,
  loadAcceleratorAdminSettingsForTenantMock,
  loadFounderPortalEditingSessionMock,
  loadTenantPortfolioIndexMock,
  loadPersistedTenantCapabilityProjectionMock,
  requestAnalyticsHealthRefreshMock,
  loadTenantRolloutEvaluationMock,
  inferFounderNetworkMatchesMock,
} = vi.hoisted(() => ({
  createClientMock: vi.fn(),
  loadAcceleratorAdminSettingsForTenantMock: vi.fn(),
  loadFounderPortalEditingSessionMock: vi.fn(),
  loadTenantPortfolioIndexMock: vi.fn(),
  loadPersistedTenantCapabilityProjectionMock: vi.fn(),
  requestAnalyticsHealthRefreshMock: vi.fn(),
  loadTenantRolloutEvaluationMock: vi.fn(),
  inferFounderNetworkMatchesMock: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: () => ({
    id: "db",
    rpc: vi.fn().mockResolvedValue({ data: "evt-1", error: null }),
  }),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: createClientMock,
}));

vi.mock("@/lib/immigration/founder-portal-session", () => ({
  loadFounderPortalEditingSession: loadFounderPortalEditingSessionMock,
}));

vi.mock("@/lib/immigration/background-jobs/tenant-capability-projections", () => ({
  loadPersistedTenantCapabilityProjection: loadPersistedTenantCapabilityProjectionMock,
}));

vi.mock("@/lib/immigration/background-jobs/request-analytics-health-refresh", () => ({
  requestAnalyticsHealthRefresh: requestAnalyticsHealthRefreshMock,
}));

vi.mock("@/lib/immigration/rollout-experiments", () => ({
  loadTenantRolloutEvaluation: loadTenantRolloutEvaluationMock,
}));

vi.mock("@/lib/immigration/tenant-controller", async () => {
  const actual = await vi.importActual<typeof import("@/lib/immigration/tenant-controller")>("@/lib/immigration/tenant-controller");

  return {
    ...actual,
    loadTenantPortfolioIndex: loadTenantPortfolioIndexMock,
  };
});

vi.mock("@/lib/immigration/admin-settings", async () => {
  const actual = await vi.importActual<typeof import("@/lib/immigration/admin-settings")>("@/lib/immigration/admin-settings");

  return {
    ...actual,
    loadAcceleratorAdminSettingsForTenant: loadAcceleratorAdminSettingsForTenantMock,
  };
});

vi.mock("@/lib/immigration/founder-network", async () => {
  const actual = await vi.importActual<typeof import("@/lib/immigration/founder-network")>("@/lib/immigration/founder-network");

  return {
    ...actual,
    inferFounderNetworkMatches: inferFounderNetworkMatchesMock,
  };
});

describe("immigration founder network route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    requestAnalyticsHealthRefreshMock.mockResolvedValue(null);
    loadAcceleratorAdminSettingsForTenantMock.mockResolvedValue({
      automation: {
        matchingSuggestions: true,
        autoAssignNewMembers: false,
        minimumMatchConfidence: 0,
      },
      profileRequirements: {},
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
    createClientMock.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: "user-1",
              email: "priya@example.com",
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
            healthyCount: 1,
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
            id: "portal-priya",
            tenant_id: "tenant-1",
            name: "Priya Singh Immigration Workspace",
          },
          snapshot: buildAcceleratorPublishedSnapshot({
            startupName: "Priya Singh Immigration Workspace",
            founderName: "Priya Singh",
          }),
        },
      },
    });
  });

  it("returns immigration founder-network matches on GET", async () => {
    const baseIndex = buildMultiFounderTenantIndexFixture();
    const index = {
      ...baseIndex,
      records: [
        {
          ...baseIndex.records[0],
          portalId: "portal-priya",
          portalSlug: "priya-singh-immigration-workspace",
          founderName: "Priya Singh",
          startupName: "Priya Singh Immigration Workspace",
        },
        ...baseIndex.records.slice(1),
      ],
    };
    loadTenantPortfolioIndexMock.mockResolvedValue(index);
    loadPersistedTenantCapabilityProjectionMock.mockResolvedValue({
      tenantId: "tenant-1",
      indexGeneratedAt: index.generatedAt,
      generatedAt: index.generatedAt,
      recordCount: index.recordCount,
      matchEdges: [
        {
          tenantId: "tenant-1",
          sourcePortalId: "portal-priya",
          targetPortalId: "portal-beacon",
          score: 12,
          matchedSignals: ["industry:health tech"],
          reasons: ["Shared industry fit: Health Tech"],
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

    const { GET } = await import("@/app/api/i/portal/[slug]/founder-network/route");
    const response = await GET(
      new NextRequest("http://localhost/api/i/portal/priya-singh-immigration-workspace/founder-network?token=share-1"),
      { params: Promise.resolve({ slug: "priya-singh-immigration-workspace" }) },
    );
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.matches).toEqual(expect.arrayContaining([
      expect.objectContaining({
        id: "portal-beacon",
      }),
    ]));
    expect(json.connection).toMatchObject({
      currentMatchCount: 1,
    });
  });

  it("keeps the shared POST answer contract on immigration routes", async () => {
    const index = buildMultiFounderTenantIndexFixture();
    loadTenantPortfolioIndexMock.mockResolvedValue(index);
    loadPersistedTenantCapabilityProjectionMock.mockResolvedValue({
      tenantId: "tenant-1",
      indexGeneratedAt: index.generatedAt,
      generatedAt: index.generatedAt,
      recordCount: index.recordCount,
      matchEdges: [],
      insights: [],
      recommendations: [],
      lastReason: "tenant_index_refreshed",
    });
    inferFounderNetworkMatchesMock.mockResolvedValue({
      matches: [
        {
          id: "portal-beacon",
          slug: "beacon-care",
          founderName: "Bianca Reed",
          startupName: "Beacon Care",
          summary: "Great fit for mentorship.",
          href: "/i/portal/beacon-care",
          score: 14,
          reasons: ["Shared sector focus"],
          feedback: {
            acceptedAt: null,
            repliedAt: null,
            metAt: null,
            usefulAt: null,
            notUsefulAt: null,
            latestOutcome: null,
          },
        },
      ],
      mode: "ai",
      provider: "openai",
      model: "gpt-5.5",
    });

    const { POST } = await import("@/app/api/i/portal/[slug]/founder-network/route");
    const response = await POST(
      new NextRequest("http://localhost/api/i/portal/priya-singh-immigration-workspace/founder-network", {
        method: "POST",
        body: JSON.stringify({
          token: "share-1",
          message: "Who should Priya meet for mentoring?",
        }),
      }),
      { params: Promise.resolve({ slug: "priya-singh-immigration-workspace" }) },
    );
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json).toMatchObject({
      mode: "ai",
      provider: "openai",
      model: "gpt-5.5",
    });
    expect(json.matches).toEqual(expect.arrayContaining([
      expect.objectContaining({
        id: "portal-beacon",
      }),
    ]));
  });
});
