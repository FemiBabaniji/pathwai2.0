import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  loadAcceleratorSidebarCountsMock,
  loadAcceleratorWorkspaceContextFromContextMock,
} = vi.hoisted(() => ({
  loadAcceleratorSidebarCountsMock: vi.fn(),
  loadAcceleratorWorkspaceContextFromContextMock: vi.fn(),
}));

vi.mock("@/lib/accelerator/sidebar-counts", () => ({
  loadAcceleratorSidebarCounts: loadAcceleratorSidebarCountsMock,
}));

vi.mock("@/lib/accelerator/workspace-context", () => ({
  loadAcceleratorWorkspaceContextFromContext: loadAcceleratorWorkspaceContextFromContextMock,
  loadOptionalAcceleratorWorkspaceContext: vi.fn(),
  requireResolvedAcceleratorWorkspaceContext: vi.fn(),
}));

describe("accelerator workspace frame props", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    loadAcceleratorSidebarCountsMock.mockResolvedValue({
      ask: 2,
      directory: 9,
      requests: 4,
    });
    loadAcceleratorWorkspaceContextFromContextMock.mockImplementation(async (context: Record<string, unknown>) => ({
      canManageCampaigns: false,
      db: {},
      productConfig: {
        enabledPages: ["directory", "requests", "results", "ask"],
      },
      sessionUserEmail: typeof context.user === "object" && context.user && "email" in context.user
        ? context.user.email
        : "viewer@example.com",
      sessionUserName: "Viewer One",
      settings: {
        branding: {
          aiHighlightColor: "#0F8A5F",
        },
      },
      tenant: {
        id: "tenant-1",
        name: "BFN UofT",
        slug: "bfn-uoft",
      },
      tenantRole: context.tenantRole,
      uiConfig: {
        workspaceSublabel: "Networking",
      },
      vertical: "accelerator",
      workspacePaths: {
        ask: "/bfn-uoft/dashboard/ask",
        campaigns: "/bfn-uoft/dashboard/campaigns",
        directory: "/bfn-uoft/directory",
        questionnaires: "/bfn-uoft/dashboard/questionnaires",
        requests: "/bfn-uoft/dashboard/requests",
        results: "/bfn-uoft/dashboard/results",
        settings: "/bfn-uoft/dashboard/settings",
      },
    }));
  });

  it("only requests sidebar counts for pages the current user can see", async () => {
    const { loadAcceleratorWorkspaceFramePropsFromContext } = await import("@/lib/accelerator/workspace-frame-props");
    const frameProps = await loadAcceleratorWorkspaceFramePropsFromContext({
      tenant: {
        id: "tenant-1",
        name: "BFN UofT",
        slug: "bfn-uoft",
      } as never,
      tenantRole: "viewer",
      user: {
        email: "viewer@example.com",
        user_metadata: {
          full_name: "Viewer One",
        },
      } as never,
    });

    expect(loadAcceleratorSidebarCountsMock).toHaveBeenCalledWith({
      db: {},
      include: ["ask", "directory", "requests"],
      productConfig: {
        enabledPages: ["directory", "requests", "results", "ask"],
      },
      settings: {
        branding: {
          aiHighlightColor: "#0F8A5F",
        },
      },
      tenantId: "tenant-1",
      tenantName: "BFN UofT",
      tenantSlug: "bfn-uoft",
    });
    expect(frameProps).toMatchObject({
      campaignsHref: null,
      counts: {
        ask: 2,
        campaigns: 0,
        directory: 9,
        gated: 0,
        questionnaires: 0,
        requests: 4,
      },
      questionnairesHref: null,
    });
  });

  it("includes the gated count for owner and admin users on the BFN pilot tenant", async () => {
    loadAcceleratorSidebarCountsMock.mockResolvedValue({
      ask: 2,
      directory: 9,
      gated: 3,
      requests: 4,
    });

    const { loadAcceleratorWorkspaceFramePropsFromContext } = await import("@/lib/accelerator/workspace-frame-props");
    const frameProps = await loadAcceleratorWorkspaceFramePropsFromContext({
      tenant: {
        id: "tenant-1",
        name: "BFN UofT",
        slug: "bfn-uoft",
      } as never,
      tenantRole: "admin",
      user: {
        email: "admin@example.com",
        user_metadata: {
          full_name: "Admin One",
        },
      } as never,
    });

    expect(loadAcceleratorSidebarCountsMock).toHaveBeenCalledWith(expect.objectContaining({
      include: ["ask", "directory", "gated", "requests"],
    }));
    expect(frameProps?.counts.gated).toBe(3);
  });
});
