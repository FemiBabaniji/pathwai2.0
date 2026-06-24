import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  cookiesMock,
  headersMock,
  loadOptionalTenantSlugPageSnapshotMock,
  redirectMock,
  renderHostAcceleratorDirectoryRouteMock,
  resolveTenantFromHeaderStoresMock,
} = vi.hoisted(() => ({
  cookiesMock: vi.fn(),
  headersMock: vi.fn(),
  loadOptionalTenantSlugPageSnapshotMock: vi.fn(),
  redirectMock: vi.fn((href: string) => {
    throw new Error(`NEXT_REDIRECT:${href}`);
  }),
  renderHostAcceleratorDirectoryRouteMock: vi.fn(),
  resolveTenantFromHeaderStoresMock: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: cookiesMock,
  headers: headersMock,
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
}));

vi.mock("@/lib/accelerator/network-directory/route-entry", () => ({
  renderHostAcceleratorDirectoryRoute: renderHostAcceleratorDirectoryRouteMock,
}));

vi.mock("@/lib/tenant/auth", () => ({
  loadOptionalTenantSlugPageSnapshot: loadOptionalTenantSlugPageSnapshotMock,
}));

vi.mock("@/lib/tenant/resolve", () => ({
  resolveTenantFromHeaderStores: resolveTenantFromHeaderStoresMock,
}));

describe("default-host directory page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    headersMock.mockResolvedValue({
      get: vi.fn((name: string) => (name === "host" ? "192.168.68.69:3000" : null)),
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
    loadOptionalTenantSlugPageSnapshotMock.mockResolvedValue(null);
    renderHostAcceleratorDirectoryRouteMock.mockImplementation((args: {
      searchParams: Record<string, string | string[] | undefined>;
    }) => createElement("div", null, `directory:${JSON.stringify(args.searchParams)}`));
  });

  it("uses the resolved tenant context and dispatches through the host directory route entrypoint", async () => {
    const { default: DirectoryPage } = await import("@/app/(accelerator-shell)/directory/page");
    const page = await DirectoryPage({
      searchParams: Promise.resolve({}),
    });

    const html = renderToStaticMarkup(page);

    expect(resolveTenantFromHeaderStoresMock).toHaveBeenCalledTimes(1);
    expect(loadOptionalTenantSlugPageSnapshotMock).toHaveBeenCalledWith("global-bridge");
    expect(renderHostAcceleratorDirectoryRouteMock).toHaveBeenCalledWith({
      renderShell: false,
      searchParams: {},
    });
    expect(html).toContain("directory:{}");
  });

  it("redirects signed-in tenant members to the canonical tenant directory path", async () => {
    loadOptionalTenantSlugPageSnapshotMock.mockResolvedValue({
      membership: {
        isPlatformAdmin: false,
        tenantRole: "admin",
      },
      supabase: {} as never,
      tenant: {
        id: "tenant-global-bridge",
        slug: "global-bridge",
        name: "Global Bridge",
        ownerUserId: null,
        status: "active",
        hostname: "global-bridge.coarray.com",
        domainKind: "subdomain",
        isPrimary: true,
      },
      user: {
        id: "user-1",
        email: "member@example.com",
      },
    });

    const { default: DirectoryPage } = await import("@/app/(accelerator-shell)/directory/page");

    await expect(DirectoryPage({
      searchParams: Promise.resolve({
        q: "climate founders",
        scope: "pilot",
      }),
    })).rejects.toThrow("NEXT_REDIRECT:/global-bridge/directory?q=climate+founders&scope=pilot");

    expect(renderHostAcceleratorDirectoryRouteMock).not.toHaveBeenCalled();
  });
});
