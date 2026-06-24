import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TenantDashboardSuspenseBoundary } from "@/app/[tenantSlug]/dashboard/page-suspense";

const {
  loadAcceleratorRolloutControlCenterSummaryMock,
  requirePageAcceleratorWorkspaceContextMock,
} = vi.hoisted(() => ({
  loadAcceleratorRolloutControlCenterSummaryMock: vi.fn(),
  requirePageAcceleratorWorkspaceContextMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

vi.mock("@/components/dashboard/accelerator/rollout-controls/AcceleratorRolloutControlCenter", () => ({
  AcceleratorRolloutControlCenter: (props: { tenantName: string }) => createElement("div", null, `rollout:${props.tenantName}`),
}));

vi.mock("@/lib/accelerator/rollout-control-center", () => ({
  loadAcceleratorRolloutControlCenterSummary: loadAcceleratorRolloutControlCenterSummaryMock,
}));

vi.mock("@/lib/accelerator/workspace-context", () => ({
  requirePageAcceleratorWorkspaceContext: requirePageAcceleratorWorkspaceContextMock,
}));

describe("tenant rollout page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requirePageAcceleratorWorkspaceContextMock.mockResolvedValue({
      db: {} as never,
      tenant: {
        id: "tenant-1",
        slug: "bfn-diff",
        name: "BFN Diff",
      },
      tenantRole: "admin",
      productConfig: {
        enabledPages: ["directory", "rollout", "settings"],
      },
      workspacePaths: {
        dashboard: "/bfn-diff/dashboard",
        fleet: "/bfn-diff/dashboard/fleet",
        campaigns: "/bfn-diff/dashboard/campaigns",
      },
    });
    loadAcceleratorRolloutControlCenterSummaryMock.mockResolvedValue({
      rollout: {
        rolloutState: "enabled",
      },
    });
  });

  it("wraps rollout data loading in the shared suspense boundary", async () => {
    const { default: TenantRolloutPage } = await import("@/app/[tenantSlug]/dashboard/(accelerator-workspace)/rollout/page");
    const page = TenantRolloutPage({
      params: Promise.resolve({ tenantSlug: "bfn-diff" }),
    });

    expect(page.type).toBe(TenantDashboardSuspenseBoundary);
  });

  it("returns not found when rollout is disabled by the tenant product config diff", async () => {
    requirePageAcceleratorWorkspaceContextMock.mockResolvedValue({
      db: {} as never,
      tenant: {
        id: "tenant-1",
        slug: "bfn-diff",
        name: "BFN Diff",
      },
      tenantRole: "admin",
      productConfig: {
        enabledPages: ["directory", "settings"],
      },
      workspacePaths: {
        dashboard: "/bfn-diff/dashboard",
        fleet: "/bfn-diff/dashboard/fleet",
        campaigns: "/bfn-diff/dashboard/campaigns",
      },
    });

    const { TenantRolloutPageContent } = await import("@/app/[tenantSlug]/dashboard/(accelerator-workspace)/_page-content/rollout");

    await expect(TenantRolloutPageContent({
      params: Promise.resolve({ tenantSlug: "bfn-diff" }),
    })).rejects.toThrow("NEXT_NOT_FOUND");
    expect(loadAcceleratorRolloutControlCenterSummaryMock).not.toHaveBeenCalled();
  });

  it("renders when rollout remains enabled for the tenant", async () => {
    const { TenantRolloutPageContent } = await import("@/app/[tenantSlug]/dashboard/(accelerator-workspace)/_page-content/rollout");
    const page = await TenantRolloutPageContent({
      params: Promise.resolve({ tenantSlug: "bfn-diff" }),
    });

    expect(renderToStaticMarkup(page)).toContain("rollout:BFN Diff");
    expect(requirePageAcceleratorWorkspaceContextMock).toHaveBeenCalledWith({
      access: "read",
      acceleratorWorkspace: undefined,
      nextPath: "/bfn-diff/dashboard/rollout",
      tenantSlug: "bfn-diff",
    });
    expect(loadAcceleratorRolloutControlCenterSummaryMock).toHaveBeenCalledTimes(1);
  });
});
