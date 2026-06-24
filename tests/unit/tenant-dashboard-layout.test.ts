import {
  createElement,
} from "react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TenantDashboardSuspenseBoundary } from "@/app/[tenantSlug]/dashboard/page-suspense";

const { loadOptionalAcceleratorWorkspaceShellSeedMock } = vi.hoisted(() => ({
  loadOptionalAcceleratorWorkspaceShellSeedMock: vi.fn(),
}));
const {
  redirectMock,
  resolveFounderOnlyTenantWorkspaceRedirectMock,
} = vi.hoisted(() => ({
  redirectMock: vi.fn(),
  resolveFounderOnlyTenantWorkspaceRedirectMock: vi.fn(),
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

vi.mock("@/lib/accelerator/founder-only-tenant-redirect", () => ({
  resolveFounderOnlyTenantWorkspaceRedirect: resolveFounderOnlyTenantWorkspaceRedirectMock,
}));

import TenantDashboardLayout, {
  TenantDashboardLayoutContent,
} from "@/app/[tenantSlug]/dashboard/layout";

function WorkspaceAwareChild() {
  return createElement("div", null, "dashboard child");
}

describe("tenant dashboard layout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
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

  it("wraps the workspace shell in the shared suspense boundary", () => {
    const layout = TenantDashboardLayout({
      children: createElement("div", null, "dashboard child"),
      params: Promise.resolve({ tenantSlug: "bfn-uoft" }),
    });

    expect(layout.type).toBe(TenantDashboardSuspenseBoundary);
  });

  it("renders dashboard children inside the client workspace shell without cloning them", async () => {
    const child = createElement(WorkspaceAwareChild);
    const layout = await TenantDashboardLayoutContent({
      children: child,
      params: Promise.resolve({ tenantSlug: "bfn-uoft" }),
    });

    expect(loadOptionalAcceleratorWorkspaceShellSeedMock).toHaveBeenCalledWith("bfn-uoft");
    expect(layout.props.initialShellSnapshot).toEqual({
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
    expect(layout.props.tenantSlug).toBe("bfn-uoft");
    expect(layout.props.variant).toBe("dashboard");
    expect(layout.props.children).toBe(child);
  });

  it("redirects founder-only claimed users back to their founder portal", async () => {
    resolveFounderOnlyTenantWorkspaceRedirectMock.mockResolvedValue("/t/portal/naomi-clarke");
    redirectMock.mockImplementation(() => {
      throw new Error("NEXT_REDIRECT");
    });

    await expect(TenantDashboardLayoutContent({
      children: createElement("div", null, "dashboard child"),
      params: Promise.resolve({ tenantSlug: "bfn-uoft" }),
    })).rejects.toThrow("NEXT_REDIRECT");

    expect(redirectMock).toHaveBeenCalledWith("/t/portal/naomi-clarke");
    expect(loadOptionalAcceleratorWorkspaceShellSeedMock).not.toHaveBeenCalled();
  });
});
