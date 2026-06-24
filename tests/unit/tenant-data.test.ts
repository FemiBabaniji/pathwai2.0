import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock } from "../helpers/supabase";

describe("tenant dashboard data", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("counts published accelerator portals from explicit runtime identity instead of mixed blob shape", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "tenants" && state.action === "select") {
        return {
          data: {
            id: "tenant-1",
            slug: "bfn-uoft",
            name: "BFN UofT",
            metadata: {
              provisioningType: "accelerator",
              vertical: "accelerator",
            },
            settings: {},
          },
          error: null,
        };
      }

      if (state.table === "tenant_domains" && state.action === "select") {
        return {
          data: [{ hostname: "bfn.example.com", is_primary: true }],
          error: null,
        };
      }

      if (state.table === "fleets" && state.action === "select") {
        return {
          data: [{
            id: "fleet-1",
            name: "Cohort 1",
            slug: "cohort-1",
            category: "custom",
            status: "active",
            sort_order: 10,
          }],
          error: null,
        };
      }

      if (state.table === "engagements" && state.action === "select") {
        return {
          data: [
            {
              id: "eng-published",
              slug: "atlas-health",
              name: "Atlas Health",
              phase: "active",
              fleet_id: "fleet-1",
              client_id: null,
              updated_at: "2026-05-03T10:00:00.000Z",
              published_runtime_family: "accelerator",
              published_runtime_json: {
                runtimeFamily: "accelerator",
                publishedAt: "2026-05-03T09:00:00.000Z",
                vertical: "accelerator",
              },
              portal_state: {
                runtimeFamily: "accelerator",
                publishedAt: "2026-05-03T09:00:00.000Z",
                vertical: "accelerator",
              },
            },
            {
              id: "eng-mismatch",
              slug: "legacy-room",
              name: "Legacy Room",
              phase: "active",
              fleet_id: "fleet-1",
              client_id: null,
              updated_at: "2026-05-04T10:00:00.000Z",
              portal_state: {
                runtimeFamily: "hospitality",
                publishedAt: "2026-05-04T09:00:00.000Z",
                publishedRevenueRoom: { document: { title: "Legacy hospitality room" } },
              },
            },
          ],
          error: null,
        };
      }

      if (state.table === "tenant_members" && state.action === "select") {
        return { data: [{ user_id: "user-1" }], error: null };
      }

      if (state.table === "clients" && state.action === "select") {
        return { data: [], error: null };
      }

      if (state.table === "portal_instances" && state.action === "select") {
        return { data: [], error: null };
      }

      return { data: null, error: null };
    });

    const { getTenantDashboardData } = await import("@/lib/tenant/data");
    const data = await getTenantDashboardData({
      db: db as never,
      tenantId: "tenant-1",
    });

    expect(data.runtimeFamily).toBe("accelerator");
    expect(data.counts.publishedPortals).toBe(1);
    expect(data.fleets[0]).toMatchObject({
      id: "fleet-1",
      portalCount: 2,
      publishedPortalCount: 1,
    });
    expect(data.recentPortals.find((portal) => portal.id === "eng-published")?.published).toBe(true);
    expect(data.recentPortals.find((portal) => portal.id === "eng-mismatch")?.published).toBe(false);
  });
});
