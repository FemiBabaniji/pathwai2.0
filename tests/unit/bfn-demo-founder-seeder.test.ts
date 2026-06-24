import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildBfnDemoFounderPayloadRecords, BFN_DEMO_SEED_SOURCE } from "@/lib/accelerator/demo/bfn-demo-founders";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

const getDemoAdminClientMock = vi.fn();
const resolveTenantBySlugMock = vi.fn();
const loadTenantVerticalMock = vi.fn();
const submitFounderIntakeMock = vi.fn();
const loadTenantPortfolioIndexFromPublishedPortalsMock = vi.fn();
const syncAcceleratorTenantProjectionsNowMock = vi.fn();
const requestTenantIndexRefreshMock = vi.fn();
const buildFounderNetworkMatchesForPortalMock = vi.fn();
const buildAcceleratorNetworkDirectoryRuleMatchesMock = vi.fn();

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/tenant/resolve", () => ({
  resolveTenantBySlug: resolveTenantBySlugMock,
}));

vi.mock("@/lib/accelerator/template-assistant/service", () => ({
  loadTenantVertical: loadTenantVerticalMock,
}));

vi.mock("@/lib/tenant/load-tenant-vertical", () => ({
  loadTenantVertical: loadTenantVerticalMock,
}));

vi.mock("@/lib/accelerator/intake/submit-founder-intake", () => ({
  DEFAULT_FOUNDER_INTAKE_PORTAL_SOURCE: "accelerator_founder_intake",
  submitFounderIntake: submitFounderIntakeMock,
}));

vi.mock("@/lib/accelerator/tenant-controller", () => ({
  loadTenantPortfolioIndexFromPublishedPortals: loadTenantPortfolioIndexFromPublishedPortalsMock,
}));

vi.mock("@/lib/accelerator/background-jobs/sync-tenant-projections", () => ({
  syncAcceleratorTenantProjectionsNow: syncAcceleratorTenantProjectionsNowMock,
}));

vi.mock("@/lib/accelerator/background-jobs/request-tenant-index-refresh", () => ({
  requestTenantIndexRefresh: requestTenantIndexRefreshMock,
}));

vi.mock("@/lib/accelerator/founder-network", () => ({
  buildFounderNetworkMatchesForPortal: buildFounderNetworkMatchesForPortalMock,
}));

vi.mock("@/lib/accelerator/network-directory/build-surface-matches", () => ({
  buildAcceleratorNetworkDirectoryRuleMatches: buildAcceleratorNetworkDirectoryRuleMatchesMock,
}));

function buildIndexRecord(args: {
  portalId: string;
  portalSlug: string;
  founderName: string;
  startupName: string;
  readinessScore: number;
}) {
  return {
    tenantId: "tenant-1",
    portalId: args.portalId,
    portalSlug: args.portalSlug,
    packetId: args.portalId,
    founderName: args.founderName,
    founderEmail: `${args.portalSlug}@founders.example`,
    founderRole: "Founder",
    founderLocation: "Toronto, ON",
    founderBio: `${args.founderName} is building ${args.startupName}.`,
    startupName: args.startupName,
    headline: `${args.startupName} helps modern operators move faster.`,
    stage: "MVP",
    revenueStatus: "Pre-revenue",
    industries: ["AI"],
    cohort: "BFN Cohort Fall 2026",
    openTo: ["Mentorship", "Pilot Partners"],
    supportAreas: ["Fundraising"],
    supportQuestions: ["How should we price pilots?"],
    mentorExpertise: ["Enterprise sales"],
    expertiseOffered: ["Customer discovery"],
    peerTopics: ["Founder workflow"],
    strengths: ["Storytelling"],
    growthAreas: ["Fundraising"],
    goals: ["Pilot design"],
    qualitiesSought: ["Honest operators"],
    currentTools: ["Notion"],
    links: [],
    readinessScore: args.readinessScore,
    readinessLabel: args.readinessScore >= 85 ? "Investor-ready" : "Developing",
    founderClaimed: false,
    status: "published",
    updatedAt: "2026-05-04T12:00:00.000Z",
    publishedAt: "2026-05-04T12:00:00.000Z",
    lastActivityAt: "2026-05-04T12:00:00.000Z",
    rawDataPack: {
      founder: {
        name: args.founderName,
        location: "Toronto, ON",
      },
      startup: {
        name: args.startupName,
      },
      networking: {},
      branding: {},
      documents: {
        resources: [],
      },
      support: {},
    },
  };
}

describe("BFN demo founder seeder", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    resolveTenantBySlugMock.mockResolvedValue({
      id: "tenant-1",
      slug: "bfn-uoft",
      name: "Black Founders Network",
      hostname: "bfn-uoft.coarray.com",
    });
    loadTenantVerticalMock.mockResolvedValue("accelerator");
    requestTenantIndexRefreshMock.mockResolvedValue({ jobId: "job-1" });
    syncAcceleratorTenantProjectionsNowMock.mockResolvedValue({
      tenantId: "tenant-1",
      tenantSlug: "bfn-uoft",
      recordCount: 30,
      indexGeneratedAt: "2026-05-05T04:23:19.542Z",
      capabilityGeneratedAt: "2026-05-05T04:23:19.719Z",
      matchEdgeCount: 120,
      insightCount: 12,
      recommendationCount: 8,
      analyticsRefreshQueued: true,
      analyticsRefreshJobId: "job-analytics-1",
    });
    buildFounderNetworkMatchesForPortalMock.mockImplementation(({ sourcePortalId }: { sourcePortalId: string }) => ([
      {
        id: `${sourcePortalId}-peer-1`,
        slug: `${sourcePortalId}-peer-1`,
        founderName: "Peer One",
        startupName: "Peer One Labs",
        summary: null,
        href: "/peer-one",
        score: 81,
        reasons: ["Complementary support goals."],
        feedback: {
          acceptedAt: null,
          repliedAt: null,
          metAt: null,
          usefulAt: null,
          notUsefulAt: null,
          latestOutcome: null,
        },
      },
    ]));
    buildAcceleratorNetworkDirectoryRuleMatchesMock.mockImplementation(({ profiles }: { profiles: Array<{ id: string; slug: string; founderName: string; startupName: string; stage: string | null }> }) => (
      profiles.map((profile, index) => ({
        profile,
        score: 100 - index,
        reasons: ["Strong alignment for the test query."],
        relationshipSummary: "Strong alignment for the test query.",
        matchedSignals: ["test-query"],
        inferenceMode: "rules",
        confidence: 0.91,
      }))
    ));
  });

  it("fails fast when demo founders already exist for the tenant", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: [
            {
              id: "portal-1",
              slug: "existing-demo-founder",
              name: "Existing Demo Founder",
              client_id: "client-1",
            },
          ],
          error: null,
        };
      }

      return { data: [], error: null };
    });
    getDemoAdminClientMock.mockReturnValue(db);

    const { applyBfnDemoFounderSeed, BfnDemoFounderSeedConflictError } = await import("@/lib/accelerator/demo/bfn-demo-founder-seeder");

    await expect(applyBfnDemoFounderSeed({
      tenantSlug: "bfn-uoft",
    })).rejects.toBeInstanceOf(BfnDemoFounderSeedConflictError);

    expect(submitFounderIntakeMock).not.toHaveBeenCalled();
  });

  it("creates 30 demo founders with seed metadata and ranks the created cohort", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return { data: [], error: null };
      }

      return { data: [], error: null };
    });
    getDemoAdminClientMock.mockReturnValue(db);

    const records = buildBfnDemoFounderPayloadRecords();
    submitFounderIntakeMock.mockImplementation(async ({ payload, seedMetadata }: { payload: Record<string, unknown>; seedMetadata: Record<string, unknown> }) => {
      const startupName = String(payload.startupName);
      const slug = startupName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const founderIndex = Number(seedMetadata.founderIndex ?? 0);

      return {
        engagementId: `portal-${founderIndex}`,
        portalSlug: slug,
        portalToken: `token-${founderIndex}`,
        portalUrl: `http://localhost/${slug}?token=token-${founderIndex}`,
        observationId: `obs-${founderIndex}`,
        portalReady: {
          status: "delivered_in_app",
          source: "public_founder_intake",
          ctaLabel: "Open networking portal",
          ctaUrl: `http://localhost/${slug}?token=token-${founderIndex}`,
        },
      };
    });
    loadTenantPortfolioIndexFromPublishedPortalsMock.mockResolvedValue({
      tenant: {
        id: "tenant-1",
        slug: "bfn-uoft",
        name: "Black Founders Network",
        hostname: "bfn-uoft.coarray.com",
      },
      generatedAt: "2026-05-04T12:00:00.000Z",
      source: "published_snapshot",
      recordCount: records.length,
      records: records.map((record, index) => buildIndexRecord({
        portalId: `portal-${index + 1}`,
        portalSlug: String(record.payload.startupName).toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        founderName: record.founderName,
        startupName: record.startupName,
        readinessScore: 100 - index,
      })),
    });

    const { applyBfnDemoFounderSeed } = await import("@/lib/accelerator/demo/bfn-demo-founder-seeder");
    const result = await applyBfnDemoFounderSeed({
      tenantSlug: "bfn-uoft",
      currentHost: "localhost:3000",
    });

    expect(submitFounderIntakeMock).toHaveBeenCalledTimes(30);
    expect(submitFounderIntakeMock).toHaveBeenNthCalledWith(1, expect.objectContaining({
      requestedTenantSlug: "bfn-uoft",
      currentHost: "localhost:3000",
      portalSource: BFN_DEMO_SEED_SOURCE,
      initialIntakeReviewStatus: "approved",
      sourceMetadata: expect.objectContaining({
        origin: "seed_bfn_demo_founders_script",
        tenantSlug: "bfn-uoft",
      }),
      seedMetadata: expect.objectContaining({
        seedKind: BFN_DEMO_SEED_SOURCE,
        founderDemoId: records[0]?.demoId,
        founderIndex: 1,
        founderCount: 30,
      }),
    }));
    expect(result.created).toHaveLength(30);
    expect(result.rankingError).toBeNull();
    expect(syncAcceleratorTenantProjectionsNowMock).toHaveBeenCalledWith(expect.objectContaining({
      reason: "bfn_demo_seed_apply",
      triggerEventType: "bfn_demo_seed_apply",
    }));
    expect(result.ranking?.readiness[0]).toMatchObject({
      rank: 1,
      engagementId: "portal-1",
      founderName: records[0]?.founderName,
    });
    expect(result.ranking?.queryMatches[0]?.score).toBe(100);
    expect(result.ranking?.peerMatches[0]?.matches[0]).toMatchObject({
      founderName: "Peer One",
      startupName: "Peer One Labs",
      score: 81,
    });
  });

  it("cleans up only demo-seeded founder records and refreshes the tenant index once", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        const sourceFilter = state.filters.find((filter) => filter.op === "eq" && filter.column === "source");
        const clientFilter = state.filters.find((filter) => filter.op === "in" && filter.column === "client_id");

        if (sourceFilter) {
          return {
            data: [
              { id: "portal-1", slug: "founder-one", name: "Founder One", client_id: "client-1" },
              { id: "portal-2", slug: "founder-two", name: "Founder Two", client_id: "client-2" },
            ],
            error: null,
          };
        }

        if (clientFilter) {
          return {
            data: [],
            error: null,
          };
        }
      }

      if (state.table === "engagement_rooms" && state.action === "select") {
        return {
          data: [{ id: "room-1" }, { id: "room-2" }],
          error: null,
        };
      }

      if (state.table === "accelerator_document_contexts" && state.action === "select") {
        return {
          data: [{ id: "context-1" }],
          error: null,
        };
      }

      if (state.table === "raw_observations" && state.action === "select") {
        return {
          data: [
            {
              raw_content_json: {
                _coarrayIntakeMeta: {
                  seed: {
                    batchId: "batch-1",
                  },
                },
              },
            },
          ],
          error: null,
        };
      }

      return { data: [], error: null };
    });
    getDemoAdminClientMock.mockReturnValue(db);

    const { cleanupBfnDemoFounderSeed } = await import("@/lib/accelerator/demo/bfn-demo-founder-seeder");
    const result = await cleanupBfnDemoFounderSeed({
      tenantSlug: "bfn-uoft",
    });

    expect(result.engagementCount).toBe(2);
    expect(result.deletedClientCount).toBe(2);
    expect(result.batchIds).toEqual(["batch-1"]);
    expect(findQuery(db.queries, "engagements", "delete", (query) => (
      query.filters.some((filter) => filter.op === "in" && filter.column === "id" && Array.isArray(filter.value) && filter.value.includes("portal-1"))
    ))).toBeTruthy();
    expect(findQuery(db.queries, "clients", "delete", (query) => (
      query.filters.some((filter) => filter.op === "in" && filter.column === "id" && Array.isArray(filter.value) && filter.value.includes("client-1"))
    ))).toBeTruthy();
    expect(findQuery(db.queries, "engagement_blocks", "delete", (query) => (
      query.filters.some((filter) => filter.op === "in" && filter.column === "room_id" && Array.isArray(filter.value) && filter.value.includes("room-1"))
    ))).toBeTruthy();
    expect(requestTenantIndexRefreshMock).toHaveBeenCalledTimes(1);
    expect(requestTenantIndexRefreshMock).toHaveBeenCalledWith(expect.objectContaining({
      reason: "bfn_demo_seed_cleanup",
      triggerEventType: "bfn_demo_seed_cleanup",
    }));
  });
});
