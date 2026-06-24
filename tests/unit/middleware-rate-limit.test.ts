import { NextRequest, NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const updateSessionMock = vi.fn();
const resolveTenantFromRequestMock = vi.fn();
const isTenantDashboardPathMock = vi.fn();
const mapTenantExternalPathToInternalMock = vi.fn();
const allowsUnauthenticatedHostStyleAcceleratorAccessMock = vi.fn();
const loadAcceleratorTenantProductConfigMock = vi.fn();
const getDemoAdminClientMock = vi.fn();

vi.mock("@/lib/supabase/middleware", () => ({
  updateSession: updateSessionMock,
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/accelerator/productization", () => ({
  allowsUnauthenticatedHostStyleAcceleratorAccess: allowsUnauthenticatedHostStyleAcceleratorAccessMock,
  loadAcceleratorTenantProductConfig: loadAcceleratorTenantProductConfigMock,
}));

vi.mock("@/lib/accelerator/productization/tenant-product-config-read", () => ({
  readAcceleratorTenantProductConfig: loadAcceleratorTenantProductConfigMock,
}));

vi.mock("@/lib/tenant/resolve", () => ({
  isTenantDashboardPath: isTenantDashboardPathMock,
  mapTenantExternalPathToInternal: mapTenantExternalPathToInternalMock,
  resolveTenantFromRequest: resolveTenantFromRequestMock,
  TENANT_OVERRIDE_COOKIE: "coarray-tenant",
  TENANT_OVERRIDE_PARAM: "tenant",
}));

vi.mock("@/lib/tenant/url", () => ({
  splitHostAndPort(rawHost?: string | null) {
    if (!rawHost) {
      return { hostname: "", port: null };
    }

    const [hostname, port] = rawHost.split(":");
    return { hostname, port: port ?? null };
  },
}));

describe("middleware public rate limiting", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://supabase.example";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role-key";
    process.env.SECURITY_RATE_LIMIT_SALT = "rate-limit-salt";
    delete process.env.CF_EDGE_TRUST_ENFORCED;

    updateSessionMock.mockResolvedValue({
      supabaseResponse: NextResponse.next(),
      user: null,
    });
    getDemoAdminClientMock.mockReturnValue({} as never);
    loadAcceleratorTenantProductConfigMock.mockResolvedValue(null);
    allowsUnauthenticatedHostStyleAcceleratorAccessMock.mockReturnValue(false);
    resolveTenantFromRequestMock.mockResolvedValue(null);
    isTenantDashboardPathMock.mockReturnValue(false);
    mapTenantExternalPathToInternalMock.mockReturnValue(null);
  });

  it("short-circuits public portal requests through the persistent rate limiter", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
      allowed: true,
      current_count: 1,
      limit_value: 120,
      remaining: 119,
      window_seconds: 60,
      reset_at: "2026-04-27T12:01:00.000Z",
      retry_after_seconds: 0,
    }), {
      status: 200,
      headers: {
        "content-type": "application/json",
      },
    })));

    const { proxy } = await import("@/proxy");
    const response = await proxy(new NextRequest("http://lvh.me/portal/demo", {
      headers: {
        "x-forwarded-for": "203.0.113.10",
      },
    }));

    expect(response.headers.get("x-ratelimit-bucket")).toBe("portal_page");
    expect(response.headers.get("x-ratelimit-limit")).toBe("120");
    expect(updateSessionMock).not.toHaveBeenCalled();
    expect(resolveTenantFromRequestMock).not.toHaveBeenCalled();
  });

  it("canonicalizes proxied localhost page traffic onto lvh.me before auth starts", async () => {
    const { proxy } = await import("@/proxy");
    const response = await proxy(new NextRequest("http://localhost:3000/auth/login?next=%2Fdashboard", {
      headers: {
        "x-forwarded-host": "localhost:3000",
        "x-forwarded-for": "203.0.113.10",
      },
    }));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://lvh.me:3000/auth/login?next=%2Fdashboard");
    expect(updateSessionMock).not.toHaveBeenCalled();
  });

  it("keeps localhost tenant directory paths stable when the slug is already in the url", async () => {
    const { proxy } = await import("@/proxy");
    const response = await proxy(new NextRequest("http://localhost:3000/bfn-uoft/directory?q=climate", {
      headers: {
        "x-forwarded-host": "localhost:3000",
        "x-forwarded-for": "203.0.113.10",
      },
    }));

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    expect(updateSessionMock).toHaveBeenCalledTimes(1);
  });

  it("keeps localhost auth login stable when next points at a tenant-scoped directory path", async () => {
    const { proxy } = await import("@/proxy");
    const response = await proxy(new NextRequest("http://localhost:3000/auth/login?next=%2Fbfn-uoft%2Fdirectory", {
      headers: {
        "x-forwarded-host": "localhost:3000",
        "x-forwarded-for": "203.0.113.10",
      },
    }));

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    expect(updateSessionMock).toHaveBeenCalledTimes(1);
  });

  it("keeps localhost host-style tenant override redirects on localhost", async () => {
    const { proxy } = await import("@/proxy");
    const response = await proxy(new NextRequest("http://localhost:3000/directory?tenant=bfn-uoft", {
      headers: {
        "x-forwarded-host": "localhost:3000",
        "x-forwarded-for": "203.0.113.10",
      },
    }));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost:3000/directory");
    expect(updateSessionMock).not.toHaveBeenCalled();
  });

  it("keeps localhost host-style directory urls stable once the tenant override cookie is set", async () => {
    const { proxy } = await import("@/proxy");
    const request = new NextRequest("http://localhost:3000/directory", {
      headers: {
        cookie: "coarray-tenant=bfn-uoft",
        "x-forwarded-host": "localhost:3000",
        "x-forwarded-for": "203.0.113.10",
      },
    });

    const response = await proxy(request);

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    expect(updateSessionMock).toHaveBeenCalledTimes(1);
  });

  it("returns 429 for rate-limited webhook traffic", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
      allowed: false,
      current_count: 600,
      limit_value: 600,
      remaining: 0,
      window_seconds: 60,
      reset_at: "2026-04-27T12:01:00.000Z",
      retry_after_seconds: 12,
    }), {
      status: 200,
      headers: {
        "content-type": "application/json",
      },
    })));

    const { proxy } = await import("@/proxy");
    const response = await proxy(new NextRequest("http://lvh.me/api/webhooks/composio", {
      method: "POST",
      headers: {
        "x-forwarded-for": "198.51.100.24",
      },
    }));

    expect(response.status).toBe(429);
    expect(response.headers.get("x-ratelimit-bucket")).toBe("webhook");
    await expect(response.json()).resolves.toMatchObject({
      ok: false,
      error: {
        code: "RATE_LIMITED",
      },
    });
    expect(updateSessionMock).not.toHaveBeenCalled();
  });

  it("redirects unauthenticated BFN dashboard traffic to login even on the default-host accelerator shell", async () => {
    resolveTenantFromRequestMock.mockResolvedValue({
      id: "tenant-bfn",
      slug: "bfn-uoft",
      name: "BFN UofT",
    });
    isTenantDashboardPathMock.mockReturnValue(true);
    loadAcceleratorTenantProductConfigMock.mockResolvedValue({
      presetKey: "bfn_networking",
      publicRouteStyle: "default_host",
    });
    allowsUnauthenticatedHostStyleAcceleratorAccessMock.mockReturnValue(false);

    const { proxy } = await import("@/proxy");
    const response = await proxy(new NextRequest("http://bfn-uoft.lvh.me:3000/dashboard"));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://bfn-uoft.lvh.me:3000/auth/login?next=%2Fdashboard");
    expect(loadAcceleratorTenantProductConfigMock).toHaveBeenCalledWith({
      db: expect.any(Object),
      tenantId: "tenant-bfn",
    });
  });

  it("lets local dev Super Admin pages reach the page-level platform gate without cookies", async () => {
    const originalNodeEnv = process.env.NODE_ENV;
    const originalDevBypass = process.env.PLATFORM_ADMIN_DEV_BYPASS;
    process.env.NODE_ENV = "development";
    delete process.env.PLATFORM_ADMIN_DEV_BYPASS;

    try {
      const { proxy } = await import("@/proxy");
      const response = await proxy(new NextRequest("http://lvh.me:3000/admin/accelerator/solutions?tenantSlug=bfn-uoft", {
        headers: {
          "x-forwarded-host": "lvh.me:3000",
        },
      }));

      expect(response.status).toBe(200);
      expect(response.headers.get("location")).toBeNull();
      expect(updateSessionMock).toHaveBeenCalledTimes(1);
    } finally {
      restoreEnv("NODE_ENV", originalNodeEnv);
      restoreEnv("PLATFORM_ADMIN_DEV_BYPASS", originalDevBypass);
    }
  });

  it("does not bypass admin auth for production Super Admin pages", async () => {
    const originalNodeEnv = process.env.NODE_ENV;
    const originalDevBypass = process.env.PLATFORM_ADMIN_DEV_BYPASS;
    process.env.NODE_ENV = "production";
    delete process.env.PLATFORM_ADMIN_DEV_BYPASS;

    try {
      const { proxy } = await import("@/proxy");
      const response = await proxy(new NextRequest("http://lvh.me:3000/admin/accelerator/solutions?tenantSlug=bfn-uoft", {
        headers: {
          "x-forwarded-host": "lvh.me:3000",
        },
      }));

      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toBe("http://lvh.me:3000/auth/login?next=%2Fadmin%2Faccelerator%2Fsolutions");
    } finally {
      restoreEnv("NODE_ENV", originalNodeEnv);
      restoreEnv("PLATFORM_ADMIN_DEV_BYPASS", originalDevBypass);
    }
  });

  it("keeps tenant directory paths stable on tenant subdomains to avoid host-style redirect loops", async () => {
    resolveTenantFromRequestMock.mockResolvedValue({
      id: "tenant-bfn",
      slug: "bfn-uoft",
      name: "BFN UofT",
    });

    const { proxy } = await import("@/proxy");
    const response = await proxy(new NextRequest("http://bfn-uoft.lvh.me:3000/bfn-uoft/directory?q=climate"));

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    expect(loadAcceleratorTenantProductConfigMock).not.toHaveBeenCalled();
  });
});

function restoreEnv(key: string, value: string | undefined) {
  if (value === undefined) {
    delete process.env[key];
  } else {
    process.env[key] = value;
  }
}
