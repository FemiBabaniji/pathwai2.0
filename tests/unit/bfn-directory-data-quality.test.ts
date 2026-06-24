import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildAcceleratorPublishedSnapshot } from "./tenant-portfolio-index.fixtures";
import { createSupabaseMock, findQuery, findRpcCall } from "../helpers/supabase";

const resolveTenantBySlugMock = vi.fn();
const loadTenantVerticalMock = vi.fn();
const syncAcceleratorTenantProjectionsNowMock = vi.fn();

vi.mock("@/lib/tenant/resolve", () => ({
  resolveTenantBySlug: resolveTenantBySlugMock,
}));

vi.mock("@/lib/accelerator/template-assistant/service", () => ({
  loadTenantVertical: loadTenantVerticalMock,
}));

vi.mock("@/lib/tenant/load-tenant-vertical", () => ({
  loadTenantVertical: loadTenantVerticalMock,
}));

vi.mock("@/lib/accelerator/background-jobs/sync-tenant-projections", () => ({
  syncAcceleratorTenantProjectionsNow: syncAcceleratorTenantProjectionsNowMock,
}));

type EngagementFixture = {
  id: string;
  slug: string;
  name: string;
  source: string;
  phase: string;
  updated_at: string;
  created_at: string;
  portal_state: unknown;
};

function buildFixtureRow(args: {
  id: string;
  slug: string;
  startupName: string;
  founderName: string;
  source?: string;
  phase?: string;
  updatedAt: string;
  createdAt?: string;
}) : EngagementFixture {
  return {
    id: args.id,
    slug: args.slug,
    name: args.startupName,
    source: args.source ?? "accelerator_founder_intake",
    phase: args.phase ?? "active",
    updated_at: args.updatedAt,
    created_at: args.createdAt ?? args.updatedAt,
    portal_state: buildAcceleratorPublishedSnapshot({
      startupName: args.startupName,
      founderName: args.founderName,
      publishedAt: args.createdAt ?? args.updatedAt,
    }),
  };
}

describe("BFN directory data quality cleanup", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    resolveTenantBySlugMock.mockResolvedValue({
      id: "tenant-1",
      slug: "bfn-uoft",
      name: "Black Founders Network",
      hostname: "bfn-uoft.coarray.com",
      ownerUserId: "owner-1",
    });
    loadTenantVerticalMock.mockResolvedValue("accelerator");
    syncAcceleratorTenantProjectionsNowMock.mockResolvedValue({
      tenantId: "tenant-1",
      tenantSlug: "bfn-uoft",
      recordCount: 31,
      indexGeneratedAt: "2026-05-05T12:00:00.000Z",
      capabilityGeneratedAt: "2026-05-05T12:01:00.000Z",
      matchEdgeCount: 22,
      insightCount: 4,
      recommendationCount: 3,
      analyticsRefreshQueued: true,
      analyticsRefreshJobId: "job-1",
    });
  });

  it("dry-run plans the exact archive set while leaving demo and archived records untouched", async () => {
    const rows: EngagementFixture[] = [
      buildFixtureRow({
        id: "portal-northline-new",
        slug: "northline-carbon-labs-3",
        startupName: "Northline Carbon Labs",
        founderName: "Amina Yusuf",
        updatedAt: "2026-05-05T10:00:00.000Z",
      }),
      buildFixtureRow({
        id: "portal-northline-old",
        slug: "northline-carbon-labs",
        startupName: "Northline Carbon Labs",
        founderName: "Amina Yusuf",
        updatedAt: "2026-05-03T10:00:00.000Z",
      }),
      buildFixtureRow({
        id: "portal-sora",
        slug: "sora-health-1777955462269",
        startupName: "Sora Health",
        founderName: "Naomi Clarke",
        updatedAt: "2026-05-04T10:00:00.000Z",
      }),
      buildFixtureRow({
        id: "portal-idk",
        slug: "idk",
        startupName: "Startup",
        founderName: "Femi Babaniji",
        updatedAt: "2026-05-02T10:00:00.000Z",
      }),
      buildFixtureRow({
        id: "portal-archived",
        slug: "archived-portal-check-startup-removed",
        startupName: "Archived Portal Check Startup Removed",
        founderName: "Archived Founder",
        phase: "archived",
        updatedAt: "2026-05-01T10:00:00.000Z",
      }),
      buildFixtureRow({
        id: "portal-demo",
        slug: "kina-health",
        startupName: "Kina Health",
        founderName: "Amara Okafor",
        source: "bfn_demo_seed_v1",
        updatedAt: "2026-05-05T11:00:00.000Z",
      }),
    ];
    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return { data: rows, error: null };
      }

      if (state.table === "accelerator_portal_intake_reviews" && state.action === "select") {
        return {
          data: [
            {
              id: "review-1",
              tenant_id: "tenant-1",
              portal_id: "portal-northline-new",
              status: "approved",
              source_kind: "intake_form",
            },
            {
              id: "review-2",
              tenant_id: "tenant-1",
              portal_id: "portal-northline-old",
              status: "pending",
              source_kind: "intake_form",
            },
          ],
          error: null,
        };
      }

      return { data: null, error: null };
    });

    const { previewBfnDirectoryDataQualityCleanup } = await import("@/lib/accelerator/data-quality/bfn-directory-data-quality");
    const preview = await previewBfnDirectoryDataQualityCleanup({
      db: db as never,
      tenantSlug: "bfn-uoft",
    });

    const decisionByPortalId = new Map(preview.decisions.map((decision) => [decision.portalId, decision] as const));

    expect(decisionByPortalId.get("portal-northline-new")).toMatchObject({
      action: "keep",
      reason: "canonical_duplicate",
    });
    expect(decisionByPortalId.get("portal-northline-old")).toMatchObject({
      action: "archive",
      reason: "duplicate_identity",
      canonicalPortalId: "portal-northline-new",
    });
    expect(decisionByPortalId.get("portal-sora")).toMatchObject({
      action: "archive",
      reason: "sora_test_record",
    });
    expect(decisionByPortalId.get("portal-idk")).toMatchObject({
      action: "archive",
      reason: "placeholder_identity",
    });
    expect(decisionByPortalId.get("portal-archived")).toMatchObject({
      action: "skip",
      reason: "already_archived",
    });
    expect(decisionByPortalId.get("portal-demo")).toMatchObject({
      action: "skip",
      reason: "demo_seed_record",
    });
  });

  it("applies archives only to the flagged records and syncs projections once", async () => {
    const rows: EngagementFixture[] = [
      buildFixtureRow({
        id: "portal-northline-new",
        slug: "northline-carbon-labs-3",
        startupName: "Northline Carbon Labs",
        founderName: "Amina Yusuf",
        updatedAt: "2026-05-05T10:00:00.000Z",
      }),
      buildFixtureRow({
        id: "portal-northline-old",
        slug: "northline-carbon-labs",
        startupName: "Northline Carbon Labs",
        founderName: "Amina Yusuf",
        updatedAt: "2026-05-03T10:00:00.000Z",
      }),
      buildFixtureRow({
        id: "portal-sora",
        slug: "sora-health-1777955462269",
        startupName: "Sora Health",
        founderName: "Naomi Clarke",
        updatedAt: "2026-05-04T10:00:00.000Z",
      }),
      buildFixtureRow({
        id: "portal-idk",
        slug: "idk",
        startupName: "Startup",
        founderName: "Femi Babaniji",
        updatedAt: "2026-05-02T10:00:00.000Z",
      }),
      buildFixtureRow({
        id: "portal-demo",
        slug: "kina-health",
        startupName: "Kina Health",
        founderName: "Amara Okafor",
        source: "bfn_demo_seed_v1",
        updatedAt: "2026-05-05T11:00:00.000Z",
      }),
    ];
    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return { data: rows, error: null };
      }

      if (state.table === "accelerator_portal_intake_reviews" && state.action === "select") {
        return {
          data: [
            {
              id: "review-1",
              tenant_id: "tenant-1",
              portal_id: "portal-northline-new",
              status: "approved",
              source_kind: "intake_form",
            },
          ],
          error: null,
        };
      }

      if (state.table === "engagements" && state.action === "update") {
        return { data: state.values, error: null };
      }

      if (state.table === "engagement_phase_transitions" && state.action === "insert") {
        return { data: state.values, error: null };
      }

      return { data: null, error: null };
    }, (state) => {
      if (state.fn === "insert_engagement_event") {
        return { data: { ok: true }, error: null };
      }

      return { data: null, error: null };
    });

    const { applyBfnDirectoryDataQualityCleanup } = await import("@/lib/accelerator/data-quality/bfn-directory-data-quality");
    const result = await applyBfnDirectoryDataQualityCleanup({
      db: db as never,
      tenantSlug: "bfn-uoft",
    });

    expect(result.archivedPortalIds).toEqual([
      "portal-northline-old",
      "portal-sora",
      "portal-idk",
    ]);
    expect(syncAcceleratorTenantProjectionsNowMock).toHaveBeenCalledTimes(1);
    expect(syncAcceleratorTenantProjectionsNowMock).toHaveBeenCalledWith(expect.objectContaining({
      tenantId: "tenant-1",
    }));

    const engagementUpdates = db.queries.filter((query) => query.table === "engagements" && query.action === "update");
    expect(engagementUpdates).toHaveLength(3);
    expect(findQuery(db.queries, "engagements", "update", (query) => (
      query.filters.some((filter) => filter.column === "id" && filter.value === "portal-demo")
    ))).toBeFalsy();

    expect(findRpcCall(db.rpcCalls, "insert_engagement_event", (call) => (
      (call.args as Record<string, unknown>).p_engagement_id === "portal-northline-old"
    ))).toBeTruthy();
  });
});
