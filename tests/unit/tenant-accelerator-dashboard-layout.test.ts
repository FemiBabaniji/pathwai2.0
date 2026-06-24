import { beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { TenantDashboardSuspenseBoundary } from "@/app/[tenantSlug]/dashboard/page-suspense";

const { preloadOptionalAcceleratorWorkspaceContextMock } = vi.hoisted(() => ({
  preloadOptionalAcceleratorWorkspaceContextMock: vi.fn(),
}));

vi.mock("@/lib/accelerator/workspace-context", () => ({
  preloadOptionalAcceleratorWorkspaceContext: preloadOptionalAcceleratorWorkspaceContextMock,
}));

import AcceleratorTenantDashboardLayout, {
  AcceleratorTenantDashboardLayoutContent,
} from "@/app/[tenantSlug]/dashboard/(accelerator-workspace)/layout";

describe("tenant accelerator dashboard layout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("wraps the accelerator workspace gate in the shared suspense boundary", () => {
    const layout = AcceleratorTenantDashboardLayout({
      children: createElement("div", null, "workspace child"),
      params: Promise.resolve({ tenantSlug: "bfn-uoft" }),
    });

    expect(layout.type).toBe(TenantDashboardSuspenseBoundary);
  });

  it("preloads the cached workspace context without mutating children", async () => {
    const child = [
      createElement("div", { key: "first" }, "workspace child"),
      createElement("div", { key: "second" }, "workspace child"),
    ];
    const layout = await AcceleratorTenantDashboardLayoutContent({
      children: child,
      params: Promise.resolve({ tenantSlug: "bfn-uoft" }),
    });

    expect(preloadOptionalAcceleratorWorkspaceContextMock).toHaveBeenCalledWith("bfn-uoft");
    expect(layout).toBe(child);
  });
});
