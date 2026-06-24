// @vitest-environment jsdom

import { act } from "react";
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const {
  useFounderPortalEditingMock,
} = vi.hoisted(() => ({
  useFounderPortalEditingMock: vi.fn(),
}));

vi.mock("@/components/accelerator/shell/FounderPortalEditingContext", () => ({
  useFounderPortalEditing: useFounderPortalEditingMock,
}));

import { AiConnectionSuggestions } from "@/components/accelerator/shell/AiConnectionSuggestions";

function flushAsyncWork() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

describe("AiConnectionSuggestions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

    useFounderPortalEditingMock.mockReturnValue({
      isFeatureEnabled: vi.fn((feature: string) => feature === "founder_intro_recommendations"),
    });
  });

  afterEach(() => {
    document.body.innerHTML = "";
    vi.unstubAllGlobals();
  });

  it("shows founder-friendly intro badges instead of raw fit numbers", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        matches: [
          {
            profile: {
              id: "profile-2",
              slug: "climate-grid",
              founderName: "Mina Solis",
              founderRole: "CEO",
              founderLocation: "Toronto",
              founderBio: "Building grid software for climate resilience.",
              startupName: "Climate Grid",
              headline: "Grid intelligence for climate operators.",
              stage: "Seed",
              industries: ["Climate Tech"],
              cohort: "Spring 2026",
              openTo: ["Pilot partners"],
              supportAreas: ["Introductions"],
              mentorExpertise: [],
              expertiseOffered: ["Go-to-market"],
              peerTopics: [],
              strengths: [],
              growthAreas: [],
              goals: [],
              qualitiesSought: [],
              currentTools: [],
              links: [],
              updatedAt: "2026-05-04T12:00:00.000Z",
              publishedAt: "2026-05-01T12:00:00.000Z",
            },
            score: 97,
            reasons: [
              "Shared industry fit: Climate Tech",
              "Both founders are looking for active pilot conversations.",
            ],
            relationshipSummary: "A timely intro because both sides can exchange active market context.",
            matchedSignals: ["Climate Tech", "Pilot partners"],
            inferenceMode: "ai",
            inferenceProvider: "openai",
            inferenceModel: "gpt-5",
            confidence: 0.86,
          },
        ],
        mode: "ai",
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(AiConnectionSuggestions, {
        sourcePortalSlug: "sora-health",
        directoryHref: "/network/directory",
        tenantLabel: "BFN",
        tenantSlug: "bfn",
        variant: "compact",
      }));
    });

    await act(async () => {
      await flushAsyncWork();
      await flushAsyncWork();
    });

    expect(fetchMock).toHaveBeenCalledWith("/api/accelerator/network-directory/infer", expect.objectContaining({
      method: "POST",
    }));
    expect(container.textContent).toContain("Suggested connections");
    expect(container.textContent).toContain("Suggested from shared founder, support, and reciprocal-fit context across BFN.");
    expect(container.textContent).toContain("Best next intro");
    expect(container.textContent).toContain("Mina Solis");
    expect(container.textContent).toContain("Climate Grid");
    expect(container.textContent).not.toContain("97");

    await act(async () => {
      root.unmount();
    });
  });
});
