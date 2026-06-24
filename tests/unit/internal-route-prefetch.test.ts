// @vitest-environment jsdom

import { act } from "react";
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { Search } from "lucide-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const prefetchMock = vi.fn();
const pathnameMock = vi.fn(() => "/bfn-uoft/dashboard");
const searchParamsMock = vi.fn(() => new URLSearchParams());

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    prefetch: prefetchMock,
    push: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => pathnameMock(),
  useSearchParams: () => searchParamsMock(),
}));

import { WorkspaceSidebarFrameBody } from "@/components/dashboard/accelerator/sidebar/AcceleratorSidebarFrame";
import { AcceleratorSidebarSessionFooter } from "@/components/dashboard/accelerator/sidebar/AcceleratorSidebarSessionFooter";
import { DirectoryDesktopTable } from "@/components/accelerator/network/DirectoryDesktopTable";
import { OperatorWorkspaceSideRail } from "@/components/dashboard/accelerator/operator-workspace/OperatorWorkspaceSideRail";
import { resetPrefetchedClientRoutesForTests } from "@/lib/navigation/client-route-prefetch";
import type { OperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import type { AcceleratorNetworkDirectoryMatch } from "@/lib/accelerator/network-directory/types";

function buildMatch(overrides: Partial<AcceleratorNetworkDirectoryMatch["profile"]> & {
  founderName: string;
  id: string;
  slug: string;
  startupName: string;
}): AcceleratorNetworkDirectoryMatch {
  return {
    profile: {
      id: overrides.id,
      slug: overrides.slug,
      founderName: overrides.founderName,
      founderRole: "Founder",
      founderLocation: "Toronto",
      founderBio: "Founder profile",
      startupName: overrides.startupName,
      headline: "Company headline",
      stage: "MVP",
      industries: ["Health Tech"],
      cohort: "BFN 2026",
      openTo: ["Peer Mentorship"],
      supportAreas: ["Fundraising"],
      mentorExpertise: [],
      expertiseOffered: ["Product Strategy"],
      peerTopics: [],
      strengths: [],
      growthAreas: [],
      goals: [],
      qualitiesSought: [],
      currentTools: [],
      links: [],
      updatedAt: "2026-05-04T12:00:00.000Z",
      publishedAt: "2026-05-04T12:00:00.000Z",
      ...overrides,
    },
    score: 0.92,
    reasons: ["Strong shared context"],
    relationshipSummary: "Strong shared context",
    matchedSignals: [],
    inferenceMode: "rules",
    inferenceProvider: null,
    inferenceModel: null,
    confidence: null,
  };
}

describe("internal route prefetch", () => {
  beforeEach(() => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    document.body.innerHTML = "";
    prefetchMock.mockReset();
    pathnameMock.mockReturnValue("/bfn-uoft/dashboard");
    searchParamsMock.mockReturnValue(new URLSearchParams());
    resetPrefetchedClientRoutesForTests();
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("prefetches campaign workspace routes from the operator side rail only once on hover", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(OperatorWorkspaceSideRail, {
        activeSection: "campaigns",
        activeQueueRefinements: [],
        campaignsHref: "/bfn-uoft/dashboard/campaigns",
        detail: null,
        hasActiveQueueRefinement: false,
        hasVisibleRecords: true,
        onSelectSection: vi.fn(),
        recommendationPanelEnabled: false,
        snapshot: {
          campaignSegments: [],
          onboardingState: null,
          resolvedReviewTasks: [],
          reviewTasks: [],
        } as OperatorWorkspaceSnapshot,
      }));
    });

    const anchor = container.querySelector("a[href='/bfn-uoft/dashboard/campaigns']");
    expect(anchor).toBeTruthy();

    await act(async () => {
      anchor?.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
      anchor?.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
    });

    expect(prefetchMock).toHaveBeenCalledTimes(1);
    expect(prefetchMock).toHaveBeenCalledWith("/bfn-uoft/dashboard/campaigns");

    await act(async () => {
      root.unmount();
    });
  });

  it("prefetches founder profile routes when a directory row is hovered", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const matches = [
      buildMatch({
        founderName: "Sara Pope",
        id: "portal-sparrow",
        slug: "sparrow-labs",
        startupName: "Sparrow Labs",
      }),
    ];

    await act(async () => {
      root.render(createElement(DirectoryDesktopTable, {
        matches,
        onSelect: vi.fn(),
        selectedId: null,
        showMatchRank: true,
      }));
    });

    const rowButton = container.querySelector("button");
    expect(rowButton).toBeTruthy();

    await act(async () => {
      rowButton?.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
    });

    expect(prefetchMock).toHaveBeenCalledTimes(1);
    expect(prefetchMock).toHaveBeenCalledWith("/t/portal/sparrow-labs");

    await act(async () => {
      root.unmount();
    });
  });

  it("prefetches accelerator sidebar routes when a primary item is hovered", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(WorkspaceSidebarFrameBody, {
        primaryItems: [{
          href: "/bfn-uoft/dashboard/campaigns",
          icon: Search,
          label: "Campaigns",
        }],
        tenantName: "BFN UofT",
      }));
    });

    const anchor = container.querySelector("a[href='/bfn-uoft/dashboard/campaigns']");
    expect(anchor).toBeTruthy();

    await act(async () => {
      anchor?.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
      anchor?.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
    });

    expect(prefetchMock).toHaveBeenCalledTimes(1);
    expect(prefetchMock).toHaveBeenCalledWith("/bfn-uoft/dashboard/campaigns");

    await act(async () => {
      root.unmount();
    });
  });

  it("prefetches the login route for the session footer sign-out action", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(AcceleratorSidebarSessionFooter, {
        sessionUserEmail: "operator@example.com",
        sessionUserName: "Operator",
      }));
    });

    expect(prefetchMock).toHaveBeenCalledTimes(1);
    expect(prefetchMock).toHaveBeenCalledWith("/auth/login");

    await act(async () => {
      root.unmount();
    });
  });
});
