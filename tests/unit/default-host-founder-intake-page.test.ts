import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  cookiesMock,
  getDemoAdminClientMock,
  headersMock,
  loadAcceleratorTenantProductConfigMock,
  resolveAcceleratorIntakeMappingProfileFromConfigMock,
  resolveTenantFromHeaderStoresMock,
} = vi.hoisted(() => ({
  cookiesMock: vi.fn(),
  getDemoAdminClientMock: vi.fn(),
  headersMock: vi.fn(),
  loadAcceleratorTenantProductConfigMock: vi.fn(),
  resolveAcceleratorIntakeMappingProfileFromConfigMock: vi.fn(),
  resolveTenantFromHeaderStoresMock: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: cookiesMock,
  headers: headersMock,
}));

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

vi.mock("@/app/intake/founder/page", () => ({
  DEFAULT_FOUNDER_INTAKE_TENANT_SLUG: "bfn-uoft",
  FounderIntakePageContent: (props: {
    tenantSlug: string;
    brandName: string;
    productLabel: string | null;
    requiredFieldKeys: string[] | null;
  }) => createElement(
    "div",
    null,
    `founder-intake:${props.tenantSlug}:${props.brandName}:${props.productLabel ?? "none"}:${props.requiredFieldKeys?.join(",") ?? "none"}`,
  ),
}));

vi.mock("@/lib/accelerator/productization", () => ({
  resolveAcceleratorIntakeMappingProfileFromConfig: resolveAcceleratorIntakeMappingProfileFromConfigMock,
}));

vi.mock("@/lib/accelerator/productization/tenant-product-config-load", () => ({
  loadAcceleratorTenantProductConfig: loadAcceleratorTenantProductConfigMock,
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/tenant/resolve", () => ({
  resolveTenantFromHeaderStores: resolveTenantFromHeaderStoresMock,
}));

describe("default-host founder intake page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    headersMock.mockResolvedValue({
      get: vi.fn(() => "192.168.68.69:3000"),
    });
    cookiesMock.mockResolvedValue({
      get: vi.fn((name: string) => (name === "coarray-tenant-slug" ? { value: "global-bridge" } : undefined)),
    });
    resolveTenantFromHeaderStoresMock.mockResolvedValue({
      id: "tenant-global-bridge",
      slug: "global-bridge",
      name: "Global Bridge",
      ownerUserId: null,
      status: "active",
      hostname: "global-bridge.coarray.com",
      domainKind: "subdomain",
      isPrimary: true,
    });
    getDemoAdminClientMock.mockReturnValue({} as never);
    loadAcceleratorTenantProductConfigMock.mockResolvedValue({
      brandName: "Global Bridge",
      preset: {
        name: "Immigration Workspace",
      },
    });
    resolveAcceleratorIntakeMappingProfileFromConfigMock.mockReturnValue({
      intakePageCopy: null,
      requiredFields: ["startupName"],
    });
  });

  it("uses the dev tenant override cookie when rendering the host-style founder intake page", async () => {
    const { default: FounderIntakeTenantHostPage } = await import("@/app/founder-intake/page");
    const page = await FounderIntakeTenantHostPage();

    const html = renderToStaticMarkup(page);

    expect(resolveTenantFromHeaderStoresMock).toHaveBeenCalledTimes(1);
    expect(html).toContain("founder-intake:global-bridge:Global Bridge:Immigration Workspace:startupName");
  });
});
