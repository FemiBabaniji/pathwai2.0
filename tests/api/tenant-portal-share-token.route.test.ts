import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildAcceleratorPublishedSnapshot } from "../unit/tenant-portfolio-index.fixtures";

const getTenantCrudDbMock = vi.fn();
const loadAcceleratorAdminSettingsForTenantMock = vi.fn();
const loadPortalRuntimeDescriptorForTenantIdMock = vi.fn();
const loadTenantPortalMock = vi.fn();
const requireTenantRequestRoleMock = vi.fn();

vi.mock("@/lib/accelerator/admin-settings", () => ({
  loadAcceleratorAdminSettingsForTenant: loadAcceleratorAdminSettingsForTenantMock,
}));

vi.mock("@/lib/tenant/auth", () => ({
  requireTenantRequestRole: requireTenantRequestRoleMock,
}));

vi.mock("@/lib/portal/runtime-family", async () => {
  const actual = await vi.importActual<typeof import("@/lib/portal/runtime-family")>("@/lib/portal/runtime-family");
  return {
    ...actual,
    loadPortalRuntimeDescriptorForTenantId: loadPortalRuntimeDescriptorForTenantIdMock,
  };
});

vi.mock("@/lib/tenant/crud", () => ({
  getTenantCrudDb: getTenantCrudDbMock,
  loadTenantPortal: loadTenantPortalMock,
}));

describe("tenant portal share token route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    requireTenantRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: {
          id: "tenant-1",
          slug: "bfn-uoft",
          name: "BFN Incubator UofT",
          hostname: "bfn-uoft.coarray.com",
        },
        user: { id: "user-1" },
      },
    });
    loadPortalRuntimeDescriptorForTenantIdMock.mockResolvedValue({
      data: { runtimeFamily: "accelerator" },
      error: null,
    });
  });

  it("blocks accelerator share-token reads when public profiles are disabled", async () => {
    const db = {
      from: vi.fn(),
      rpc: vi.fn(),
    };
    getTenantCrudDbMock.mockReturnValue(db);
    loadTenantPortalMock.mockResolvedValue({
      id: "portal-1",
      slug: "atlas-health",
      share_token: "share-token-1",
      share_token_expires_at: null,
      share_token_revoked_at: null,
      portal_state: buildAcceleratorPublishedSnapshot({
        startupName: "Atlas Health",
        founderName: "Alicia Stone",
      }),
    });
    loadAcceleratorAdminSettingsForTenantMock.mockResolvedValue({
      allowPublicProfiles: false,
    });

    const { GET } = await import("@/app/api/tenant/portals/[portalId]/share-token/route");
    const response = await GET(
      new NextRequest("http://localhost/api/tenant/portals/portal-1/share-token"),
      { params: Promise.resolve({ portalId: "portal-1" }) },
    );

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toEqual({
      error: "Public accelerator profiles are disabled for this program.",
    });
    expect(db.from).not.toHaveBeenCalled();
    expect(db.rpc).not.toHaveBeenCalled();
  });

  it("blocks accelerator share-token regeneration when public profiles are disabled", async () => {
    const db = {
      from: vi.fn(),
      rpc: vi.fn(),
    };
    getTenantCrudDbMock.mockReturnValue(db);
    loadTenantPortalMock.mockResolvedValue({
      id: "portal-1",
      slug: "atlas-health",
      share_token: "share-token-1",
      share_token_expires_at: null,
      share_token_revoked_at: null,
      portal_state: buildAcceleratorPublishedSnapshot({
        startupName: "Atlas Health",
        founderName: "Alicia Stone",
      }),
    });
    loadAcceleratorAdminSettingsForTenantMock.mockResolvedValue({
      allowPublicProfiles: false,
    });

    const { POST } = await import("@/app/api/tenant/portals/[portalId]/share-token/route");
    const response = await POST(
      new NextRequest("http://localhost/api/tenant/portals/portal-1/share-token", {
        method: "POST",
        body: JSON.stringify({ expiresInDays: 30 }),
      }),
      { params: Promise.resolve({ portalId: "portal-1" }) },
    );

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toEqual({
      error: "Public accelerator profiles are disabled for this program.",
    });
    expect(db.from).not.toHaveBeenCalled();
    expect(db.rpc).not.toHaveBeenCalled();
  });
});
