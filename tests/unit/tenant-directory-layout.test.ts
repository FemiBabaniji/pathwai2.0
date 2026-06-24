import { createElement, isValidElement } from "react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { loadOptionalAcceleratorWorkspaceShellSeedMock } = vi.hoisted(() => ({
  loadOptionalAcceleratorWorkspaceShellSeedMock: vi.fn(),
}));
const { getDemoAdminClientMock, hasGeneratedDirectoryAppArtifactMock } = vi.hoisted(() => ({
  getDemoAdminClientMock: vi.fn(),
  hasGeneratedDirectoryAppArtifactMock: vi.fn(),
}));
const {
  redirectMock,
  resolveFounderOnlyTenantWorkspaceRedirectMock,
  resolveTenantBySlugMock,
} = vi.hoisted(() => ({
  redirectMock: vi.fn(),
  resolveFounderOnlyTenantWorkspaceRedirectMock: vi.fn(),
  resolveTenantBySlugMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
}));

vi.mock("@/components/dashboard/accelerator/sidebar/AcceleratorTenantWorkspaceLayout", () => ({
  AcceleratorTenantWorkspaceLayout: ({ children }: { children: ReactNode }) => children,
}));

vi.mock("@/lib/accelerator/workspace-frame-props", () => ({
  loadOptionalAcceleratorWorkspaceShellSeed: loadOptionalAcceleratorWorkspaceShellSeedMock,
}));

vi.mock("@/lib/accelerator/network-directory/generated-app-artifact", () => ({
  hasGeneratedDirectoryAppArtifact: hasGeneratedDirectoryAppArtifactMock,
}));

vi.mock("@/lib/accelerator/founder-only-tenant-redirect", () => ({
  resolveFounderOnlyTenantWorkspaceRedirect: resolveFounderOnlyTenantWorkspaceRedirectMock,
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/tenant/resolve", () => ({
  resolveTenantBySlug: resolveTenantBySlugMock,
}));

import TenantDirectoryLayout from "@/app/[tenantSlug]/directory/layout";

describe("tenant directory layout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getDemoAdminClientMock.mockReturnValue({ from: vi.fn() });
    resolveTenantBySlugMock.mockImplementation(async (slug: string) => ({
      hostname: `${slug}.coarray.com`,
      id: `tenant_${slug.replaceAll("-", "_")}`,
      name: "BFN UofT",
      slug,
    }));
    hasGeneratedDirectoryAppArtifactMock.mockResolvedValue(false);
    resolveFounderOnlyTenantWorkspaceRedirectMock.mockResolvedValue(null);
    loadOptionalAcceleratorWorkspaceShellSeedMock.mockResolvedValue({
      fetchedAt: 1_715_000_000_000,
      shell: {
        askHref: "/bfn-uoft/dashboard/ask",
        campaignsHref: null,
        counts: {
          ask: 7,
          campaigns: 0,
          directory: 18,
          questionnaires: 0,
          requests: 3,
        },
        directoryHref: "/bfn-uoft/directory",
        enabledPages: ["directory", "requests", "results", "ask"],
        questionnairesHref: null,
        requestsHref: "/bfn-uoft/dashboard/requests",
        resultsHref: "/bfn-uoft/dashboard/results",
        sessionUserEmail: "operator@example.com",
        sessionUserName: "Operator One",
        settingsHref: null,
        tenantName: "BFN UofT",
        tenantSlug: "bfn-uoft",
        workspaceSubtitle: "Networking",
      },
    });
  });

  it("renders generated directory app artifacts without the workspace sidebar layout", async () => {
    hasGeneratedDirectoryAppArtifactMock.mockResolvedValue(true);
    const child = createElement("div", null, "generated directory child");
    const layout = await TenantDirectoryLayout({
      children: child,
      params: Promise.resolve({ tenantSlug: "primitive-directory-lab" }),
    });

    expect(hasGeneratedDirectoryAppArtifactMock).toHaveBeenCalledWith({
      db: { from: expect.any(Function) },
      tenantId: "tenant_primitive_directory_lab",
      tenantSlug: "primitive-directory-lab",
    });
    expect(layout).toBe(child);
    expect(resolveFounderOnlyTenantWorkspaceRedirectMock).not.toHaveBeenCalled();
    expect(loadOptionalAcceleratorWorkspaceShellSeedMock).not.toHaveBeenCalled();
  });

  it("passes the seeded shell snapshot into the client workspace shell", async () => {
    const child = createElement("div", null, "directory child");
    const layout = await TenantDirectoryLayout({
      children: child,
      params: Promise.resolve({ tenantSlug: "bfn-uoft" }),
    });
    const layoutElement = expectReactElement<{
      children: ReactNode;
      initialShellSnapshot: unknown;
      tenantSlug: string;
      variant: string;
    }>(layout);

    expect(loadOptionalAcceleratorWorkspaceShellSeedMock).toHaveBeenCalledWith("bfn-uoft");
    expect(layoutElement.props.initialShellSnapshot).toEqual({
      fetchedAt: 1_715_000_000_000,
      shell: {
        askHref: "/bfn-uoft/dashboard/ask",
        campaignsHref: null,
        counts: {
          ask: 7,
          campaigns: 0,
          directory: 18,
          questionnaires: 0,
          requests: 3,
        },
        directoryHref: "/bfn-uoft/directory",
        enabledPages: ["directory", "requests", "results", "ask"],
        questionnairesHref: null,
        requestsHref: "/bfn-uoft/dashboard/requests",
        resultsHref: "/bfn-uoft/dashboard/results",
        sessionUserEmail: "operator@example.com",
        sessionUserName: "Operator One",
        settingsHref: null,
        tenantName: "BFN UofT",
        tenantSlug: "bfn-uoft",
        workspaceSubtitle: "Networking",
      },
    });
    expect(layoutElement.props.tenantSlug).toBe("bfn-uoft");
    expect(layoutElement.props.variant).toBe("directory");
    expect(layoutElement.props.children).toBe(child);
  });

  it("redirects founder-only claimed users back to their founder portal", async () => {
    resolveFounderOnlyTenantWorkspaceRedirectMock.mockResolvedValue("/t/portal/naomi-clarke");
    redirectMock.mockImplementation(() => {
      throw new Error("NEXT_REDIRECT");
    });

    await expect(TenantDirectoryLayout({
      children: createElement("div", null, "directory child"),
      params: Promise.resolve({ tenantSlug: "bfn-uoft" }),
    })).rejects.toThrow("NEXT_REDIRECT");

    expect(redirectMock).toHaveBeenCalledWith("/t/portal/naomi-clarke");
    expect(loadOptionalAcceleratorWorkspaceShellSeedMock).not.toHaveBeenCalled();
  });
});

function expectReactElement<TProps>(value: ReactNode) {
  if (!isValidElement<TProps>(value)) {
    throw new Error("Expected a React element.");
  }
  return value;
}
