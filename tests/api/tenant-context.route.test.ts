import { NextRequest, NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getTenantCrudDbMock,
  isDefaultHostAcceleratorProductConfigMock,
  loadAcceleratorTenantProductConfigMock,
  loadPortalRuntimeDescriptorForTenantIdMock,
  requireTenantRequestRoleMock,
  resolveTenantFromRequestMock,
  usesAcceleratorProductizationForProvisioningTypeMock,
} = vi.hoisted(() => ({
  getTenantCrudDbMock: vi.fn(),
  isDefaultHostAcceleratorProductConfigMock: vi.fn(),
  loadAcceleratorTenantProductConfigMock: vi.fn(),
  loadPortalRuntimeDescriptorForTenantIdMock: vi.fn(),
  requireTenantRequestRoleMock: vi.fn(),
  resolveTenantFromRequestMock: vi.fn(),
  usesAcceleratorProductizationForProvisioningTypeMock: vi.fn(),
}));

vi.mock("@/lib/accelerator/productization", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/accelerator/productization")>();
  return {
    ...actual,
    isDefaultHostAcceleratorProductConfig: isDefaultHostAcceleratorProductConfigMock,
    loadAcceleratorTenantProductConfig: loadAcceleratorTenantProductConfigMock,
  };
});

vi.mock("@/lib/portal/runtime-family", () => ({
  loadPortalRuntimeDescriptorForTenantId: loadPortalRuntimeDescriptorForTenantIdMock,
}));

vi.mock("@/lib/tenant/auth", () => ({
  requireTenantRequestRole: requireTenantRequestRoleMock,
}));

vi.mock("@/lib/tenant/crud", () => ({
  getTenantCrudDb: getTenantCrudDbMock,
}));

vi.mock("@/lib/tenant/provisioning-types", () => ({
  usesAcceleratorProductizationForProvisioningType: usesAcceleratorProductizationForProvisioningTypeMock,
}));

vi.mock("@/lib/tenant/resolve", () => ({
  resolveTenantFromRequest: resolveTenantFromRequestMock,
}));

describe("tenant context route", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    getTenantCrudDbMock.mockReturnValue({} as never);
    resolveTenantFromRequestMock.mockResolvedValue({
      id: "tenant-bfn",
      slug: "bfn-uoft",
      name: "BFN UofT",
    });
    loadPortalRuntimeDescriptorForTenantIdMock.mockResolvedValue({
      data: {
        tenantProvisioningType: "accelerator",
        tenantVertical: "accelerator",
      },
      error: null,
    });
    loadAcceleratorTenantProductConfigMock.mockResolvedValue({
      presetKey: "bfn_networking",
      publicRouteStyle: "default_host",
    });
    usesAcceleratorProductizationForProvisioningTypeMock.mockReturnValue(true);
    isDefaultHostAcceleratorProductConfigMock.mockReturnValue(true);
    requireTenantRequestRoleMock.mockResolvedValue({
      success: false,
      response: NextResponse.json(
        { error: "Unauthorized", message: "Authentication required" },
        { status: 401 },
      ),
    });
  });

  it("returns viewer tenant context for default-host accelerator requests", async () => {
    const { GET } = await import("@/app/api/tenant/context/route");
    const response = await GET(new NextRequest("http://bfn-uoft.lvh.me:3000/api/tenant/context"));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      tenant: {
        id: "tenant-bfn",
        slug: "bfn-uoft",
        name: "BFN UofT",
        role: "viewer",
        navPreset: "accelerator",
      },
    });
    expect(requireTenantRequestRoleMock).not.toHaveBeenCalled();
  });
});
