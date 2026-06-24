// @vitest-environment jsdom

import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

let pathname = "/bfn-uoft/directory";
let search = "";

vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(search),
}));

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    isLoading: false,
    signOut: vi.fn(),
    user: {
      email: "operator@coarray.example.com",
      user_metadata: {
        full_name: "Jordan Banks",
      },
    },
  }),
}));

import { BfnNetworkDirectory } from "@/components/accelerator/network/BfnNetworkDirectory";
import { AcceleratorTenantSidebar } from "@/components/dashboard/accelerator/sidebar/AcceleratorTenantSidebar";
import type {
  AcceleratorNetworkDirectoryData,
  AcceleratorNetworkDirectoryMatch,
} from "@/lib/accelerator/network-directory/types";

const data: AcceleratorNetworkDirectoryData = {
  tenant: {
    id: "tenant-1",
    slug: "bfn-uoft",
    name: "BFN UofT",
    hostname: "network.example.com",
    productPresetKey: "bfn_networking",
    publicRouteStyle: "tenant_slug",
  },
  stats: {
    totalProfiles: 1,
    openToIntroProfiles: 1,
    expertiseProfiles: 1,
    supportProfiles: 1,
    scopeCounts: {
      all: 1,
      pilot: 1,
      recent: 0,
      smart: 1,
    },
  },
  profiles: [
    {
      id: "profile-1",
      slug: "northline",
      founderName: "Ari Stone",
      founderRole: "CEO",
      founderLocation: "Toronto",
      founderBio: "Building software for local manufacturing teams.",
      startupName: "Northline Robotics",
      headline: "Automation systems for warehouse teams.",
      stage: "Pilot",
      industries: ["Climate", "Logistics"],
      cohort: "Spring 2026",
      openTo: ["Investors", "Pilot partners"],
      supportAreas: ["Fundraising"],
      mentorExpertise: [],
      expertiseOffered: ["Operations"],
      peerTopics: [],
      strengths: [],
      growthAreas: [],
      goals: [],
      qualitiesSought: [],
      currentTools: [],
      links: [],
      updatedAt: "2026-04-30T12:00:00.000Z",
      publishedAt: "2026-04-20T12:00:00.000Z",
    },
  ],
  sourceProfile: null,
};

const initialMatches: AcceleratorNetworkDirectoryMatch[] = [
  {
    profile: data.profiles[0],
    score: 92,
    reasons: ["Strong overlap on fundraising support."],
    relationshipSummary: "A high-signal intro because both sides can trade relevant operator context.",
    matchedSignals: ["Fundraising"],
    inferenceMode: "ai",
    inferenceProvider: "openai",
    inferenceModel: "gpt-5",
    confidence: 0.88,
  },
];

describe("directory saved search sync", () => {
  beforeEach(() => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    pathname = "/bfn-uoft/directory";
    search = "";
    window.localStorage.clear();
    window.history.replaceState({}, "", "/bfn-uoft/directory");
  });

  it("saves a directory view and reflects it in the sidebar immediately", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const container = document.createElement("div");
      document.body.innerHTML = "";
      document.body.appendChild(container);
      const root = createRoot(container);

      await act(async () => {
        root.render(createElement("div", {}, [
          createElement(BfnNetworkDirectory, {
            key: "directory",
            baseHref: "/bfn-uoft/directory",
            data,
            initialMatches,
            initialQuery: "climate founders",
            initialScope: "pilot",
            initialSearchMode: "keyword",
            showSurfaceNav: false,
          }),
          createElement(AcceleratorTenantSidebar, {
            key: "sidebar",
            campaignsHref: "/bfn-uoft/dashboard/campaigns",
            directoryHref: "/bfn-uoft/directory",
            tenantName: "BFN UofT",
            tenantSlug: "bfn-uoft",
          }),
        ]));
      });

      expect(container.textContent).toContain("Save a directory view to pin it here.");

      const saveButton = Array.from(container.querySelectorAll("button"))
        .find((button) => button.textContent?.includes("Save search"));
      expect(saveButton).toBeTruthy();

      await act(async () => {
        saveButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
        await Promise.resolve();
      });

      expect(container.textContent).toContain("climate founders · Pilot-ready · Keyword");
      expect(container.textContent).not.toContain("Save a directory view to pin it here.");
      expect(consoleError.mock.calls.some((call) => call.some((value) => (
        typeof value === "string"
        && value.includes("Cannot update a component (`AcceleratorTenantSidebar`) while rendering a different component (`BfnNetworkDirectory`)")
      )))).toBe(false);

      await act(async () => {
        root.unmount();
      });
    } finally {
      consoleError.mockRestore();
    }
  });

  it("keeps portal-holder access params in the canonical directory url", async () => {
    pathname = "/immigration-workspace-demo/directory";
    search = "?portal=priya-singh-immigration-workspace&token=share-token-123";
    window.history.replaceState({}, "", `${pathname}${search}`);

    const container = document.createElement("div");
    document.body.innerHTML = "";
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(BfnNetworkDirectory, {
        accessPortalSlug: "priya-singh-immigration-workspace",
        accessToken: "share-token-123",
        baseHref: "/immigration-workspace-demo/directory?portal=priya-singh-immigration-workspace&token=share-token-123",
        data: {
          ...data,
          tenant: {
            ...data.tenant,
            slug: "immigration-workspace-demo",
            name: "Immigration Workspace Demo",
          },
        },
        initialMatches,
        showSurfaceNav: true,
      }));
      await Promise.resolve();
    });

    expect(window.location.pathname).toBe("/immigration-workspace-demo/directory");
    expect(window.location.search).toBe("?portal=priya-singh-immigration-workspace&token=share-token-123");

    await act(async () => {
      root.unmount();
    });
  });

  it("lets operators minimize saved searches in the sidebar and remembers the choice", async () => {
    const container = document.createElement("div");
    document.body.innerHTML = "";
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(AcceleratorTenantSidebar, {
        campaignsHref: "/bfn-uoft/dashboard/campaigns",
        directoryHref: "/bfn-uoft/directory",
        savedSearches: [
          {
            href: "/bfn-uoft/directory?q=climate+founders&scope=pilot&mode=keyword",
            label: "climate founders · Pilot-ready · Keyword",
          },
        ],
        tenantName: "BFN UofT",
        tenantSlug: "bfn-uoft",
      }));
    });

    const toggleButton = container.querySelector(
      'button[aria-controls="saved-searches-panel-bfn-uoft"]',
    ) as HTMLButtonElement | null;

    expect(toggleButton?.getAttribute("aria-expanded")).toBe("true");
    expect(container.textContent).toContain("climate founders · Pilot-ready · Keyword");

    await act(async () => {
      toggleButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await Promise.resolve();
    });

    expect(toggleButton?.getAttribute("aria-expanded")).toBe("false");
    expect(container.textContent).not.toContain("climate founders · Pilot-ready · Keyword");
    expect(
      window.localStorage.getItem("accelerator-sidebar-saved-searches-collapsed:bfn-uoft"),
    ).toBe("true");

    await act(async () => {
      root.unmount();
    });

    const remountRoot = createRoot(container);
    await act(async () => {
      remountRoot.render(createElement(AcceleratorTenantSidebar, {
        campaignsHref: "/bfn-uoft/dashboard/campaigns",
        directoryHref: "/bfn-uoft/directory",
        savedSearches: [
          {
            href: "/bfn-uoft/directory?q=climate+founders&scope=pilot&mode=keyword",
            label: "climate founders · Pilot-ready · Keyword",
          },
        ],
        tenantName: "BFN UofT",
        tenantSlug: "bfn-uoft",
      }));
    });

    const remountedToggleButton = container.querySelector(
      'button[aria-controls="saved-searches-panel-bfn-uoft"]',
    ) as HTMLButtonElement | null;

    expect(remountedToggleButton?.getAttribute("aria-expanded")).toBe("false");
    expect(container.textContent).not.toContain("climate founders · Pilot-ready · Keyword");

    await act(async () => {
      remountRoot.unmount();
    });
  });
});
