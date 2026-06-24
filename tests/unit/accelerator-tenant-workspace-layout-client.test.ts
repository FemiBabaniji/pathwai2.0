// @vitest-environment jsdom

import { act, createElement, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { writeCachedAcceleratorWorkspaceShellSnapshot } from "@/lib/accelerator/workspace-client-cache";

let pathname = "/bfn-uoft/dashboard/requests";
let search = "";
let segments = ["requests"];

vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(search),
  useSelectedLayoutSegments: () => segments,
}));

vi.mock("@/components/accelerator/loading/RouteProgressStrip", () => ({
  RouteProgressStrip: () => createElement("div", { "data-testid": "route-progress" }),
}));

vi.mock("@/components/accelerator/loading/bfn-loading-controller", () => ({
  finishBfnRouteTransition: vi.fn(),
  startBfnRouteTransition: vi.fn(),
}));

vi.mock("@/components/dashboard/accelerator/sidebar/AcceleratorSidebarSavedSearchesSection", () => ({
  AcceleratorSidebarSavedSearchesSection: ({ tenantSlug }: { tenantSlug: string }) => (
    createElement("div", null, `Saved searches for ${tenantSlug}`)
  ),
}));

vi.mock("@/components/dashboard/accelerator/sidebar/AcceleratorSidebarSessionFooter", () => ({
  AcceleratorSidebarSessionFooter: ({
    sessionUserEmail,
    sessionUserName,
  }: {
    sessionUserEmail?: string | null;
    sessionUserName?: string | null;
  }) => createElement(
    "div",
    null,
    `${sessionUserName ?? "Unknown user"} ${sessionUserEmail ?? "unknown@example.com"}`,
  ),
}));

import { AcceleratorTenantWorkspaceLayout } from "@/components/dashboard/accelerator/sidebar/AcceleratorTenantWorkspaceLayout";

describe("accelerator tenant workspace layout client", () => {
  beforeEach(() => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    pathname = "/bfn-uoft/dashboard/requests";
    search = "";
    segments = ["requests"];
    document.body.innerHTML = "";
    window.localStorage.clear();
    window.sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it("hydrates shell data once without remounting children", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        shell: {
          askHref: "/bfn-uoft/dashboard/ask",
          campaignsHref: null,
          counts: {
            ask: 7,
            campaigns: 0,
            directory: 18,
            gated: 2,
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
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    let mountCount = 0;
    let unmountCount = 0;

    function ChildProbe({ label }: { label: string }) {
      useEffect(() => {
        mountCount += 1;
        return () => {
          unmountCount += 1;
        };
      }, []);

      return createElement("div", null, label);
    }

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(
        AcceleratorTenantWorkspaceLayout,
        {
          tenantSlug: "bfn-uoft",
          variant: "dashboard",
        },
        createElement(ChildProbe, { label: "Workspace child" }),
      ));
    });

    expect(container.textContent).toContain("Workspace child");
    expect(mountCount).toBe(1);
    expect(unmountCount).toBe(0);

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/accelerator/workspace-shell?tenantSlug=bfn-uoft",
      expect.objectContaining({
        credentials: "include",
      }),
    );
    expect(fetchMock.mock.calls[0]?.[1]).not.toHaveProperty("cache");
    expect(container.textContent).toContain("BFN UofT");
    expect(container.textContent).toContain("Networking");
    expect(container.textContent).toContain("Operator One operator@example.com");
    expect(container.textContent).toContain("18");
    expect(container.textContent).toContain("3");
    expect(mountCount).toBe(1);
    expect(unmountCount).toBe(0);

    await act(async () => {
      root.render(createElement(
        AcceleratorTenantWorkspaceLayout,
        {
          tenantSlug: "bfn-uoft",
          variant: "dashboard",
        },
        createElement(ChildProbe, { label: "Workspace child v2" }),
      ));
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(container.textContent).toContain("Workspace child v2");
    expect(mountCount).toBe(1);
    expect(unmountCount).toBe(0);

    await act(async () => {
      root.unmount();
    });

    expect(unmountCount).toBe(1);
  });

  it("renders from a fresh client cache snapshot before any network revalidation", async () => {
    writeCachedAcceleratorWorkspaceShellSnapshot("cached-shell", {
      askHref: "/cached-shell/dashboard/ask",
      campaignsHref: null,
      counts: {
        ask: 2,
        campaigns: 0,
        directory: 9,
        gated: 0,
        questionnaires: 0,
        requests: 4,
      },
      directoryHref: "/cached-shell/directory",
      enabledPages: ["directory", "requests", "ask"],
      questionnairesHref: null,
      requestsHref: "/cached-shell/dashboard/requests",
      resultsHref: "/cached-shell/dashboard/results",
      sessionUserEmail: "cached@example.com",
      sessionUserName: "Cached User",
      settingsHref: null,
      tenantName: "Cached Shell",
      tenantSlug: "cached-shell",
      workspaceSubtitle: "Cached subtitle",
    });

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ shell: null }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(
        AcceleratorTenantWorkspaceLayout,
        {
          tenantSlug: "cached-shell",
          variant: "dashboard",
        },
        createElement("div", null, "Cached child"),
      ));
    });

    expect(container.textContent).toContain("Cached Shell");
    expect(container.textContent).toContain("Cached subtitle");
    expect(container.textContent).toContain("Cached User cached@example.com");
    expect(container.textContent).toContain("Cached child");
    expect(fetchMock).not.toHaveBeenCalled();

    await act(async () => {
      root.unmount();
    });
  });

  it("hydrates from a server-seeded shell snapshot without an initial fetch", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ shell: null }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(
        AcceleratorTenantWorkspaceLayout,
        {
          initialShellSnapshot: {
            fetchedAt: Date.now(),
            shell: {
              askHref: "/seeded-shell/dashboard/ask",
              campaignsHref: null,
              counts: {
                ask: 5,
                campaigns: 0,
                directory: 14,
                questionnaires: 0,
                requests: 2,
              },
              directoryHref: "/seeded-shell/directory",
              enabledPages: ["directory", "requests", "ask"],
              questionnairesHref: null,
              requestsHref: "/seeded-shell/dashboard/requests",
              resultsHref: "/seeded-shell/dashboard/results",
              sessionUserEmail: "seeded@example.com",
              sessionUserName: "Seeded User",
              settingsHref: null,
              tenantName: "Seeded Shell",
              tenantSlug: "seeded-shell",
              workspaceSubtitle: "Seeded subtitle",
            },
          },
          tenantSlug: "seeded-shell",
          variant: "dashboard",
        },
        createElement("div", null, "Seeded child"),
      ));
    });

    expect(container.textContent).toContain("Seeded Shell");
    expect(container.textContent).toContain("Seeded subtitle");
    expect(container.textContent).toContain("Seeded User seeded@example.com");
    expect(container.textContent).toContain("Seeded child");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(window.sessionStorage.getItem("accelerator-workspace-client-cache:v1")).toContain(
      "\"seeded-shell\"",
    );

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(fetchMock).not.toHaveBeenCalled();

    await act(async () => {
      root.unmount();
    });
  });
});
