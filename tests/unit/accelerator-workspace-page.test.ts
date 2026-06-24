import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  requirePageAcceleratorWorkspaceContextMock,
} = vi.hoisted(() => ({
  requirePageAcceleratorWorkspaceContextMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

vi.mock("@/lib/accelerator/workspace-context", () => ({
  requirePageAcceleratorWorkspaceContext: requirePageAcceleratorWorkspaceContextMock,
}));

describe("accelerator workspace page helper", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requirePageAcceleratorWorkspaceContextMock.mockResolvedValue({
      db: {} as never,
      productConfig: {
        enabledPages: ["directory", "results", "campaigns", "settings"],
      },
      tenant: {
        id: "tenant-1",
        name: "BFN UofT",
        slug: "bfn-uoft",
      },
      tenantRole: "admin",
      uiConfig: {
        workspaceLabel: "BFN UofT",
      },
      workspacePaths: {
        campaigns: "/bfn-uoft/dashboard/campaigns",
        dashboard: "/bfn-uoft/dashboard",
        directory: "/bfn-uoft/directory",
        results: "/bfn-uoft/dashboard/results",
        settings: "/bfn-uoft/dashboard/settings",
      },
    });
  });

  it("derives access and nextPath from the shared route shell", async () => {
    const deferred = Promise.resolve({ count: 3 });
    const render = vi.fn(() => "rendered");
    const { WorkspacePage } = await import("@/lib/accelerator/workspace-page");

    const result = await WorkspacePage({
      flag: "results",
      loaders: () => ({
        deferred,
      }),
      params: Promise.resolve({ tenantSlug: "bfn-uoft" }),
      render,
      searchParams: Promise.resolve({ view: "summary" }),
      slug: "results",
    });

    expect(result).toBe("rendered");
    expect(requirePageAcceleratorWorkspaceContextMock).toHaveBeenCalledWith({
      access: "results",
      acceleratorWorkspace: undefined,
      nextPath: "/bfn-uoft/dashboard/results",
      tenantSlug: "bfn-uoft",
    });
    expect(render).toHaveBeenCalledWith(expect.objectContaining({
      data: {
        deferred,
      },
      searchParams: {
        view: "summary",
      },
      tenantSlug: "bfn-uoft",
    }));
  });

  it("fails before loading page data when the requested page is disabled", async () => {
    requirePageAcceleratorWorkspaceContextMock.mockResolvedValueOnce({
      db: {} as never,
      productConfig: {
        enabledPages: ["directory", "settings"],
      },
      tenant: {
        id: "tenant-1",
        name: "BFN UofT",
        slug: "bfn-uoft",
      },
      tenantRole: "admin",
      uiConfig: {
        workspaceLabel: "BFN UofT",
      },
      workspacePaths: {
        dashboard: "/bfn-uoft/dashboard",
      },
    });
    const loaders = vi.fn();
    const render = vi.fn();
    const { WorkspacePage } = await import("@/lib/accelerator/workspace-page");

    await expect(WorkspacePage({
      flag: "results",
      loaders,
      params: Promise.resolve({ tenantSlug: "bfn-uoft" }),
      render,
      slug: "results",
    })).rejects.toThrow("NEXT_NOT_FOUND");

    expect(loaders).not.toHaveBeenCalled();
    expect(render).not.toHaveBeenCalled();
  });
});
