import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TenantHostContext } from "@/lib/tenant/resolve";

const {
  cookiesMock,
  createClientMock,
  getDemoAdminClientMock,
} = vi.hoisted(() => ({
  cookiesMock: vi.fn(),
  createClientMock: vi.fn(),
  getDemoAdminClientMock: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: cookiesMock,
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: createClientMock,
}));

const ORIGINAL_ENV = {
  BFN_DEMO_ADMIN_DEV_BYPASS: process.env.BFN_DEMO_ADMIN_DEV_BYPASS,
  BFN_DEMO_ADMIN_PASSWORD: process.env.BFN_DEMO_ADMIN_PASSWORD,
  BFN_DEMO_ADMIN_TENANT_SLUG: process.env.BFN_DEMO_ADMIN_TENANT_SLUG,
};

const TEST_TENANT = {
  id: "tenant-bfn",
  slug: "bfn-uoft",
  name: "BFN UofT",
  ownerUserId: "owner-1",
  status: "active",
  hostname: "lvh.me",
  domainKind: "subdomain",
  isPrimary: true,
} satisfies TenantHostContext;

function restoreEnv() {
  for (const [key, value] of Object.entries(ORIGINAL_ENV)) {
    if (typeof value === "string") {
      process.env[key] = value;
    } else {
      delete process.env[key];
    }
  }
}

describe("BFN demo admin dev bypass", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.BFN_DEMO_ADMIN_TENANT_SLUG = "bfn-uoft";
    delete process.env.BFN_DEMO_ADMIN_PASSWORD;
    delete process.env.BFN_DEMO_ADMIN_DEV_BYPASS;

    cookiesMock.mockResolvedValue({
      get: vi.fn(() => undefined),
    });
    createClientMock.mockResolvedValue({ from: vi.fn() });
    getDemoAdminClientMock.mockReturnValue(null);
  });

  afterEach(() => {
    restoreEnv();
  });

  it("creates a synthetic BFN demo admin context in local development without a cookie or password gate", async () => {
    const { resolveBfnDemoAdminPageContext } = await import("@/lib/accelerator/bfn/demo-admin-access");

    const context = await resolveBfnDemoAdminPageContext({
      allowedRoles: ["owner", "admin"],
      tenant: TEST_TENANT,
    });

    expect(context).toEqual(expect.objectContaining({
      tenant: TEST_TENANT,
      tenantRole: "owner",
      isPlatformAdmin: false,
      user: expect.objectContaining({
        email: "demo@coarray.com",
        app_metadata: expect.objectContaining({
          provider: "bfn_demo_admin",
          providers: ["bfn_demo_admin"],
        }),
      }),
    }));
    expect(createClientMock).toHaveBeenCalledWith("lvh.me");
  });

  it("does not create a synthetic context when the local bypass is explicitly disabled", async () => {
    process.env.BFN_DEMO_ADMIN_DEV_BYPASS = "false";

    const { resolveBfnDemoAdminPageContext } = await import("@/lib/accelerator/bfn/demo-admin-access");

    await expect(resolveBfnDemoAdminPageContext({
      allowedRoles: ["owner", "admin"],
      tenant: TEST_TENANT,
    })).resolves.toBeNull();
    expect(cookiesMock).not.toHaveBeenCalled();
    expect(createClientMock).not.toHaveBeenCalled();
  });
});
