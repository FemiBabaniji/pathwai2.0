import { NextRequest, NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ACCELERATOR_WORKSPACE_SHELL_CACHE_CONTROL } from "@/lib/accelerator/workspace-shell";

const {
  loadCachedAcceleratorWorkspaceFramePropsFromContextMock,
  requireTenantSlugRequestRoleMock,
} = vi.hoisted(() => ({
  loadCachedAcceleratorWorkspaceFramePropsFromContextMock: vi.fn(),
  requireTenantSlugRequestRoleMock: vi.fn(),
}));

vi.mock("@/lib/accelerator/workspace-frame-props", () => ({
  loadCachedAcceleratorWorkspaceFramePropsFromContext: loadCachedAcceleratorWorkspaceFramePropsFromContextMock,
}));

vi.mock("@/lib/tenant/auth", () => ({
  requireTenantSlugRequestRole: requireTenantSlugRequestRoleMock,
}));

describe("accelerator workspace shell route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireTenantSlugRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: {
          id: "tenant-1",
          slug: "bfn-uoft",
          name: "BFN UofT",
        },
        tenantRole: "admin",
        isPlatformAdmin: false,
        user: {
          email: "operator@example.com",
          user_metadata: {
            full_name: "Operator One",
          },
        },
      },
    });
    loadCachedAcceleratorWorkspaceFramePropsFromContextMock.mockResolvedValue({
      askHref: "/bfn-uoft/dashboard/ask",
      campaignsHref: "/bfn-uoft/dashboard/campaigns",
      counts: {
        ask: 4,
        campaigns: 3,
        directory: 18,
        gated: 2,
        questionnaires: 6,
        requests: 5,
      },
      directoryHref: "/bfn-uoft/directory",
      enabledPages: ["directory", "campaigns", "questionnaires", "requests", "results", "ask", "settings"],
      questionnairesHref: "/bfn-uoft/dashboard/questionnaires",
      requestsHref: "/bfn-uoft/dashboard/requests",
      resultsHref: "/bfn-uoft/dashboard/results",
      sessionUserEmail: "operator@example.com",
      sessionUserName: "Operator One",
      settingsHref: "/bfn-uoft/dashboard/settings",
      tenantName: "BFN UofT",
      tenantSlug: "bfn-uoft",
      workspaceSubtitle: "Networking",
    });
  });

  it("rejects requests without a tenant slug", async () => {
    const { GET } = await import("@/app/api/accelerator/workspace-shell/route");
    const response = await GET(new NextRequest("http://localhost/api/accelerator/workspace-shell"));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: "Missing tenant slug",
    });
    expect(requireTenantSlugRequestRoleMock).not.toHaveBeenCalled();
  });

  it("returns the authenticated tenant shell payload", async () => {
    const { GET } = await import("@/app/api/accelerator/workspace-shell/route");
    const response = await GET(new NextRequest("http://localhost/api/accelerator/workspace-shell?tenantSlug=bfn-uoft"));

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe(ACCELERATOR_WORKSPACE_SHELL_CACHE_CONTROL);
    expect(requireTenantSlugRequestRoleMock).toHaveBeenCalledWith("bfn-uoft", ["owner", "admin", "editor", "viewer"]);
    expect(loadCachedAcceleratorWorkspaceFramePropsFromContextMock).toHaveBeenCalledWith({
      tenant: {
        id: "tenant-1",
        slug: "bfn-uoft",
        name: "BFN UofT",
      },
      tenantRole: "admin",
      isPlatformAdmin: false,
      user: {
        email: "operator@example.com",
        user_metadata: {
          full_name: "Operator One",
        },
      },
    });
    await expect(response.json()).resolves.toMatchObject({
      shell: {
        tenantName: "BFN UofT",
        counts: {
          directory: 18,
          requests: 5,
        },
      },
    });
  });

  it("forwards auth failures from the tenant role guard", async () => {
    requireTenantSlugRequestRoleMock.mockResolvedValue({
      success: false,
      response: NextResponse.json(
        { error: "Unauthorized", message: "Authentication required" },
        { status: 401 },
      ),
    });

    const { GET } = await import("@/app/api/accelerator/workspace-shell/route");
    const response = await GET(new NextRequest("http://localhost/api/accelerator/workspace-shell?tenantSlug=bfn-uoft"));

    expect(response.status).toBe(401);
    expect(loadCachedAcceleratorWorkspaceFramePropsFromContextMock).not.toHaveBeenCalled();
  });
});
