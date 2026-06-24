import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock } from "../helpers/supabase";

const requireTenantRequestRoleMock = vi.fn();
const getTenantCrudDbMock = vi.fn();

vi.mock("@/lib/tenant/auth", () => ({
  requireTenantRequestRole: requireTenantRequestRoleMock,
}));

vi.mock("@/lib/tenant/crud", () => ({
  ensureUniqueTenantSlug: vi.fn(),
  getTenantCrudDb: getTenantCrudDbMock,
  slugifyFleetName: (value: string) => value,
}));

describe("tenant fleets route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("counts published immigration portals from explicit runtime identity", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "tenants" && state.action === "select") {
        return {
          data: {
            id: "tenant-immigration",
            slug: "global-bridge",
            name: "Global Bridge",
            metadata: {
              provisioningType: "immigration_workspace",
              vertical: "immigration",
            },
            settings: {},
          },
          error: null,
        };
      }

      if (state.table === "fleets" && state.action === "select") {
        return {
          data: [{
            id: "fleet-1",
            name: "Immigration Cases",
            slug: "immigration-cases",
            category: "custom",
            status: "active",
            sort_order: 10,
          }],
          error: null,
        };
      }

      if (state.table === "engagements" && state.action === "select") {
        return {
          data: [{
            id: "eng-1",
            fleet_id: "fleet-1",
            updated_at: "2026-05-05T10:00:00.000Z",
            portal_state: {
              runtimeFamily: "immigration",
              publishedAt: "2026-05-05T09:00:00.000Z",
              vertical: "accelerator",
            },
          }],
          error: null,
        };
      }

      if (state.table === "portal_instances" && state.action === "select") {
        return {
          data: [],
          error: null,
        };
      }

      return { data: null, error: null };
    });

    requireTenantRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: {
          id: "tenant-immigration",
          slug: "global-bridge",
          name: "Global Bridge",
          ownerUserId: "owner-1",
          status: "active",
          hostname: "global-bridge.example.com",
          domainKind: "subdomain",
          isPrimary: true,
        },
        user: { id: "user-1", email: "owner@example.com" },
        supabase: { tag: "scoped-db" },
        tenantRole: "owner",
        isPlatformAdmin: false,
      },
    });
    getTenantCrudDbMock.mockReturnValue(db);

    const { GET } = await import("@/app/api/tenant/fleets/route");
    const response = await GET(new NextRequest("http://localhost/api/tenant/fleets"));
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.fleets).toHaveLength(1);
    expect(json.fleets[0]).toMatchObject({
      id: "fleet-1",
      portalCount: 1,
      publishedPortalCount: 1,
    });
  });
});
