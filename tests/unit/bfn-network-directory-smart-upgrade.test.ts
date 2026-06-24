// @vitest-environment jsdom

import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useBfnNetworkDirectoryState } from "@/components/accelerator/network/useBfnNetworkDirectoryState";
import type { DirectoryScopeCounts } from "@/lib/accelerator/network-directory/results";
import type { AcceleratorNetworkDirectoryMatch } from "@/lib/accelerator/network-directory/types";

function flushAsyncWork() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function flushMicrotasks() {
  return Promise.resolve();
}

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
    score: 0,
    reasons: [],
    relationshipSummary: null,
    matchedSignals: [],
    inferenceMode: "rules",
    inferenceProvider: null,
    inferenceModel: null,
    confidence: null,
  };
}

const defaultScopeCounts: DirectoryScopeCounts = {
  all: 2,
  pilot: 0,
  recent: 2,
  smart: 2,
};

function SmartUpgradeHarness(props: {
  deferInitialSmartResults?: boolean;
  initialMatches: AcceleratorNetworkDirectoryMatch[];
  initialQuery?: string;
  sourceProfileSlug?: string | null;
  tenantSlug?: string;
}) {
  const state = useBfnNetworkDirectoryState({
    data: {
      sourceProfile: props.sourceProfileSlug ? { slug: props.sourceProfileSlug } : null,
      tenant: { slug: props.tenantSlug ?? "smart-upgrade-tenant" },
    },
    deferInitialSmartResults: props.deferInitialSmartResults,
    initialMatches: props.initialMatches,
    initialQuery: props.initialQuery ?? "",
    initialScope: "smart",
    initialScopeCounts: defaultScopeCounts,
    initialSearchMode: "ai",
    initialTotalMatches: props.initialMatches.length,
    initialTotalPages: 1,
  });

  return createElement("div", {
    "data-inference-state": state.inferenceState,
    "data-match-names": state.pagedMatches.map((match) => match.profile.founderName).join("|"),
    "data-query": state.query,
  }, createElement("button", {
    id: "apply-query",
    onClick: () => state.setQuery("climate founders"),
    type: "button",
  }), createElement("button", {
    id: "clear-query",
    onClick: () => state.setQuery(""),
    type: "button",
  }));
}

describe("bfn network directory smart upgrade", () => {
  beforeEach(() => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    document.body.innerHTML = "";
    window.sessionStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("upgrades a from-driven directory view after hydration", async () => {
    const defaultBrowseMatches = [
      buildMatch({
        founderName: "Alicia Stone",
        id: "portal-atlas",
        slug: "atlas-health",
        startupName: "Atlas Health",
      }),
      buildMatch({
        founderName: "Cara Mills",
        id: "portal-cinder",
        slug: "cinder-ops",
        startupName: "Cinder Ops",
      }),
    ];
    const smartMatches = [
      buildMatch({
        founderName: "Bianca Reed",
        id: "portal-beacon",
        slug: "beacon-care",
        startupName: "Beacon Care",
      }),
    ];
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        currentPage: 1,
        matches: smartMatches,
        mode: "rules",
        pageSize: 12,
        scope: "smart",
        scopeCounts: {
          all: 1,
          pilot: 0,
          recent: 1,
          smart: 1,
        },
        searchMode: "ai",
        totalMatches: 1,
        totalPages: 1,
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(SmartUpgradeHarness, {
        deferInitialSmartResults: true,
        initialMatches: defaultBrowseMatches,
        initialQuery: "",
        sourceProfileSlug: "atlas-health",
      }));
    });

    expect(container.firstElementChild?.getAttribute("data-inference-state")).toBe("loading");
    expect(container.firstElementChild?.getAttribute("data-match-names")).toBe("Alicia Stone|Cara Mills");

    await act(async () => {
      await flushAsyncWork();
      await flushAsyncWork();
    });

    expect(fetchMock).toHaveBeenCalledWith("/api/accelerator/network-directory/infer", expect.objectContaining({
      method: "POST",
    }));
    const request = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(JSON.parse(String(request.body))).toMatchObject({
      fromSlug: "atlas-health",
      query: "",
      scope: "smart",
      tenantSlug: "smart-upgrade-tenant",
    });
    expect(container.firstElementChild?.getAttribute("data-inference-state")).toBe("rules");
    expect(container.firstElementChild?.getAttribute("data-match-names")).toBe("Bianca Reed");

    await act(async () => {
      root.unmount();
    });
  });

  it("reuses cached directory results when the user returns to the same view", async () => {
    const defaultBrowseMatches = [
      buildMatch({
        founderName: "Dylan Moore",
        id: "portal-delta",
        slug: "delta-ops",
        startupName: "Delta Ops",
      }),
    ];
    const climateMatches = [
      buildMatch({
        founderName: "Elena Park",
        id: "portal-ember",
        slug: "ember-climate",
        startupName: "Ember Climate",
      }),
    ];
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        currentPage: 1,
        matches: climateMatches,
        mode: "ai",
        pageSize: 12,
        scope: "all",
        scopeCounts: {
          all: 1,
          pilot: 0,
          recent: 1,
          smart: 1,
        },
        searchMode: "ai",
        summary: "Cached climate view",
        totalMatches: 1,
        totalPages: 1,
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const container = document.createElement("div");
    document.body.appendChild(container);
    let root = createRoot(container);

    await act(async () => {
      root.render(createElement(SmartUpgradeHarness, {
        deferInitialSmartResults: true,
        initialMatches: defaultBrowseMatches,
        sourceProfileSlug: "delta-ops",
        tenantSlug: "cache-tenant",
      }));
    });

    await act(async () => {
      await flushAsyncWork();
      await flushAsyncWork();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(container.firstElementChild?.getAttribute("data-match-names")).toBe("Elena Park");
    expect(container.firstElementChild?.getAttribute("data-inference-state")).toBe("ai");

    await act(async () => {
      root.unmount();
    });

    root = createRoot(container);

    await act(async () => {
      root.render(createElement(SmartUpgradeHarness, {
        deferInitialSmartResults: true,
        initialMatches: defaultBrowseMatches,
        sourceProfileSlug: "delta-ops",
        tenantSlug: "cache-tenant",
      }));
      await flushMicrotasks();
      await flushMicrotasks();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(container.firstElementChild?.getAttribute("data-match-names")).toBe("Elena Park");
    expect(container.firstElementChild?.getAttribute("data-inference-state")).toBe("ai");

    await act(async () => {
      root.unmount();
    });
  });
});
