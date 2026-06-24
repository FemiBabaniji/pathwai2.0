import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock } from "../helpers/supabase";

const {
  requireAuthMock,
  getDemoAdminClientMock,
  resolveTenantBySlugMock,
  resolveTenantMembershipMock,
  loadTenantAcceleratorGatedFieldsMock,
} = vi.hoisted(() => ({
  requireAuthMock: vi.fn(),
  getDemoAdminClientMock: vi.fn(),
  resolveTenantBySlugMock: vi.fn(),
  resolveTenantMembershipMock: vi.fn(),
  loadTenantAcceleratorGatedFieldsMock: vi.fn(),
}));

vi.mock("@/lib/auth/requireAuth", () => ({
  requireAuth: requireAuthMock,
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/tenant/resolve", () => ({
  resolveTenantBySlug: resolveTenantBySlugMock,
}));

vi.mock("@/lib/tenant/auth", () => ({
  resolveTenantMembership: resolveTenantMembershipMock,
}));

vi.mock("@/lib/accelerator/gated-fields", () => ({
  loadTenantAcceleratorGatedFields: loadTenantAcceleratorGatedFieldsMock,
}));

describe("admin accelerator gated fields route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    requireAuthMock.mockResolvedValue({
      success: true,
      context: {
        user: {
          id: "user-1",
          email: "admin@example.com",
        },
      },
    });
    resolveTenantBySlugMock.mockResolvedValue({
      id: "tenant-1",
      slug: "bfn-uoft",
      name: "BFN UofT",
    });
    resolveTenantMembershipMock.mockResolvedValue({
      tenantRole: "admin",
      isPlatformAdmin: false,
    });
  });

  it("returns active gated provenance rows for the requested tenant", async () => {
    const db = createSupabaseMock((state) => {
      void state;
      return { data: null, error: null };
    });
    getDemoAdminClientMock.mockReturnValue(db);
    loadTenantAcceleratorGatedFieldsMock.mockResolvedValue([
      {
        provenanceId: "portal-1:networkIntent.openTo",
        portalId: "portal-1",
        canonicalPath: "networkIntent.openTo",
        requiredScopes: ["operator:internal_notes"],
        reason: "Operator marked this as legal-disclosure.",
        gatedAt: "2026-05-11T11:00:00.000Z",
        lastValueHash: "hash-1",
      },
    ]);

    const { GET } = await import("@/app/api/admin/accelerator/gated-fields/route");
    const response = await GET(new NextRequest("http://localhost/api/admin/accelerator/gated-fields?tenant=bfn-uoft"));
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.rows).toEqual([
      expect.objectContaining({
        provenanceId: "portal-1:networkIntent.openTo",
        portalId: "portal-1",
        canonicalPath: "networkIntent.openTo",
        requiredScopes: ["operator:internal_notes"],
        reason: "Operator marked this as legal-disclosure.",
        gatedAt: "2026-05-11T11:00:00.000Z",
      }),
    ]);
  });
});
