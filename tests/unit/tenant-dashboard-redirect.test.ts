import { beforeEach, describe, expect, it, vi } from "vitest";
import { TenantDashboardSuspenseBoundary } from "@/app/[tenantSlug]/dashboard/page-suspense";

const { redirectMock, requirePageAcceleratorWorkspaceContextMock } = vi.hoisted(() => ({
  redirectMock: vi.fn(),
  requirePageAcceleratorWorkspaceContextMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  notFound: vi.fn(),
  redirect: redirectMock,
}));

vi.mock("@/lib/accelerator/workspace-context", () => ({
  loadOptionalAcceleratorWorkspaceContext: vi.fn((tenantSlug: string) => Promise.resolve({
    tenant: {
      slug: tenantSlug,
    },
  })),
  requirePageAcceleratorWorkspaceContext: requirePageAcceleratorWorkspaceContextMock,
}));

import TenantDashboardPage, { TenantDashboardPageContent } from "@/app/[tenantSlug]/dashboard/page";

describe("tenant dashboard redirect", () => {
  beforeEach(() => {
    redirectMock.mockReset();
    requirePageAcceleratorWorkspaceContextMock.mockResolvedValue({
      productConfig: {
        enabledPages: null,
      },
      workspacePaths: {
        ask: "/bfn-uoft/dashboard/ask",
        campaigns: "/bfn-uoft/dashboard/campaigns",
        directory: "/bfn-uoft/directory",
        fleet: "/bfn-uoft/dashboard/fleet",
        questionnaires: "/bfn-uoft/dashboard/questionnaires",
        records: "/bfn-uoft/dashboard/records",
        requests: "/bfn-uoft/dashboard/requests",
        results: "/bfn-uoft/dashboard/results",
        rollout: "/bfn-uoft/dashboard/rollout",
        settings: "/bfn-uoft/dashboard/settings",
        smartIntakes: "/bfn-uoft/dashboard/smart-intakes",
      },
    });
  });

  it("wraps the dashboard redirect loader in the shared suspense boundary", () => {
    const page = TenantDashboardPage({
      params: Promise.resolve({ tenantSlug: "bfn-uoft" }),
      searchParams: Promise.resolve({}),
    });

    expect(page.type).toBe(TenantDashboardSuspenseBoundary);
  });

  it("redirects the tenant dashboard route to the tenant directory", async () => {
    await TenantDashboardPageContent({
      params: Promise.resolve({ tenantSlug: "bfn-uoft" }),
      searchParams: Promise.resolve({
        q: "fundraising mentor",
        portal: "naomi-clarke",
      }),
    });

    expect(redirectMock).toHaveBeenCalledWith(
      "/bfn-uoft/directory?q=fundraising+mentor&portal=naomi-clarke",
    );
    expect(requirePageAcceleratorWorkspaceContextMock).toHaveBeenCalledWith(expect.objectContaining({
      acceleratorWorkspace: expect.any(Promise),
      tenantSlug: "bfn-uoft",
    }));
  });

  it("preserves search params through the tenant dashboard route", async () => {
    await TenantDashboardPageContent({
      params: Promise.resolve({ tenantSlug: "bfn-uoft" }),
      searchParams: Promise.resolve({
        from: "naomi-clarke",
        q: "climate tech",
      }),
    });

    expect(redirectMock).toHaveBeenCalledWith(
      "/bfn-uoft/directory?from=naomi-clarke&q=climate+tech",
    );
  });

  it("redirects to the first enabled workspace page when directory is disabled", async () => {
    requirePageAcceleratorWorkspaceContextMock.mockResolvedValue({
      productConfig: {
        enabledPages: ["requests", "ask"],
      },
      workspacePaths: {
        ask: "/bfn-uoft/dashboard/ask",
        campaigns: "/bfn-uoft/dashboard/campaigns",
        directory: "/bfn-uoft/directory",
        fleet: "/bfn-uoft/dashboard/fleet",
        questionnaires: "/bfn-uoft/dashboard/questionnaires",
        records: "/bfn-uoft/dashboard/records",
        requests: "/bfn-uoft/dashboard/requests",
        results: "/bfn-uoft/dashboard/results",
        rollout: "/bfn-uoft/dashboard/rollout",
        settings: "/bfn-uoft/dashboard/settings",
        smartIntakes: "/bfn-uoft/dashboard/smart-intakes",
      },
    });

    await TenantDashboardPageContent({
      params: Promise.resolve({ tenantSlug: "bfn-uoft" }),
      searchParams: Promise.resolve({}),
    });

    expect(redirectMock).toHaveBeenCalledWith("/bfn-uoft/dashboard/requests");
  });
});
