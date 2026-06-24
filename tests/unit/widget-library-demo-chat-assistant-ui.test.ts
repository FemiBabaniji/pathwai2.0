// @vitest-environment jsdom

import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WidgetLibraryDemoChatAssistant } from "@/components/accelerator/shell/WidgetLibraryDemoChatAssistant";

function buildControllerContext(runtimeFamily: "accelerator" | "immigration" = "accelerator") {
  return {
    dispatchUrl: "/api/controller/dispatch",
    packetId: "packet-123",
    portalId: "portal-123",
    portalSlug: runtimeFamily === "immigration" ? "priya-singh-workspace" : "sora-health",
    tenantSlug: runtimeFamily === "immigration" ? "global-bridge" : "bfn-uoft",
    runtimeFamily,
    token: "token-abc",
    invite: "invite-xyz",
  };
}

async function flushAssistantRun() {
  await Promise.resolve();
  await vi.runAllTimersAsync();
  await Promise.resolve();
  await vi.runAllTimersAsync();
  await Promise.resolve();
}

describe("WidgetLibraryDemoChatAssistant UI", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    Object.defineProperty(HTMLElement.prototype, "scrollTo", {
      configurable: true,
      value: vi.fn(),
    });
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    document.body.innerHTML = "";
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("renders ranked member suggestion cards for warm intro answers", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        answer: "Best fit: Bianca Reed - Beacon Care. Why: shared healthtech buyer motion and complementary operator strengths.",
        provider: "openai",
        model: "gpt-4o-mini",
        memberSuggestionStatus: "grounded",
        memberSuggestionMessage: null,
        memberSuggestions: [
          {
            founderName: "Bianca Reed",
            startupName: "Beacon Care",
            headline: "Operational tooling for care teams.",
            href: "/portal/beacon-care",
            confidenceLabel: "high",
            evidenceCount: 3,
            reasons: [
              "Shared healthtech buyer motion",
              "Complementary operator strengths",
            ],
            warningLabel: null,
          },
          {
            founderName: "Lina Shah",
            startupName: "Lattice Works",
            headline: "Community ops tooling for education teams.",
            href: "/portal/lattice-works",
            confidenceLabel: "medium",
            evidenceCount: 2,
            reasons: [
              "Adjacent institutional buyer motion",
              "Strong peer topic overlap",
            ],
            warningLabel: null,
          },
        ],
        sourcesUsed: [],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(WidgetLibraryDemoChatAssistant, {
        founderName: "Naomi Clarke",
        startupName: "Sora Health",
        assistantTenantLabel: "Sora Ventures",
        readinessScore: 82,
        controllerContext: buildControllerContext(),
      }));
    });

    expect(container.textContent).toContain("Ask Sora Ventures AI");

    const warmIntroButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Warm intro")
    ));
    expect(warmIntroButton).toBeTruthy();

    await act(async () => {
      warmIntroButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await flushAssistantRun();
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/t/portal/sora-health/assistant?token=token-abc&invite=invite-xyz",
      expect.objectContaining({ method: "POST" }),
    );
    expect(container.textContent).toContain("Suggested members");
    expect(container.textContent).toContain("Bianca Reed");
    expect(container.textContent).toContain("Beacon Care");
    expect(container.textContent).toContain("Best fit");
    expect(container.textContent).toContain("Open member");
    expect(container.textContent).toContain("Lina Shah");
    expect(container.textContent).toContain("Also strong");

    await act(async () => {
      root.unmount();
    });
  });

  it("shows the thin-data warning state when no grounded member suggestions are available", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        answer: "Current tenant data is too thin for a reliable founder intro recommendation.",
        provider: "openai",
        model: "gpt-4o-mini",
        memberSuggestionStatus: "insufficient",
        memberSuggestionMessage: "Current tenant data is too thin for a reliable member introduction recommendation.",
        memberSuggestions: [],
        sourcesUsed: [],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(WidgetLibraryDemoChatAssistant, {
        founderName: "Naomi Clarke",
        startupName: "Sora Health",
        assistantTenantLabel: "Sora Ventures",
        readinessScore: 82,
        controllerContext: buildControllerContext(),
      }));
    });

    expect(container.textContent).toContain("Ask Sora Ventures AI");

    const warmIntroButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Warm intro")
    ));
    expect(warmIntroButton).toBeTruthy();

    await act(async () => {
      warmIntroButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await flushAssistantRun();
    });

    expect(container.textContent).toContain("Current tenant data is too thin for a reliable member introduction recommendation.");
    expect(container.textContent).not.toContain("Suggested members");

    await act(async () => {
      root.unmount();
    });
  });

  it("renders the immigration action button and executes the provided assistant action callback", async () => {
    const onAssistantAction = vi.fn().mockResolvedValue(undefined);
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        answer: "Your next step is to complete the intake questionnaire so the case can move out of eligibility assessment.",
        provider: "openai",
        model: "gpt-4o-mini",
        mode: "next_step",
        requiresConsultantReview: false,
        nextAction: {
          actionId: "open-request:request-1",
          kind: "open_request",
          label: "Open Complete your intake questionnaire",
        },
        memberSuggestionStatus: "not_requested",
        memberSuggestionMessage: null,
        memberSuggestions: [],
        sourcesUsed: [],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(WidgetLibraryDemoChatAssistant, {
        founderName: "Priya Singh",
        startupName: "Priya Singh PR File",
        assistantTenantLabel: "Global Bridge",
        readinessScore: 82,
        controllerContext: buildControllerContext("immigration"),
        onAssistantAction,
      }));
    });

    expect(container.textContent).toContain("Ask Global Bridge AI");
    expect(container.textContent).toContain("This case");

    const nextStepButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Next step")
    ));
    expect(nextStepButton).toBeTruthy();

    await act(async () => {
      nextStepButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await flushAssistantRun();
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/i/portal/priya-singh-workspace/assistant?token=token-abc&invite=invite-xyz",
      expect.objectContaining({ method: "POST" }),
    );
    expect(container.textContent).toContain("Open Complete your intake questionnaire");
    expect(container.textContent).not.toContain("Send to founder");

    const actionButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Open Complete your intake questionnaire")
    ));
    expect(actionButton).toBeTruthy();

    await act(async () => {
      actionButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await Promise.resolve();
    });

    expect(onAssistantAction).toHaveBeenCalledWith({
      actionId: "open-request:request-1",
      kind: "open_request",
      label: "Open Complete your intake questionnaire",
    });

    await act(async () => {
      root.unmount();
    });
  });

  it("deletes a recent portal assistant chat and resets the answer view", async () => {
    const confirmMock = vi.spyOn(window, "confirm").mockReturnValue(true);
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        answer: "Best fit: Bianca Reed - Beacon Care. Why: shared healthtech buyer motion and complementary operator strengths.",
        provider: "openai",
        model: "gpt-4o-mini",
        memberSuggestionStatus: "grounded",
        memberSuggestionMessage: null,
        memberSuggestions: [
          {
            founderName: "Bianca Reed",
            startupName: "Beacon Care",
            headline: "Operational tooling for care teams.",
            href: "/portal/beacon-care",
            confidenceLabel: "high",
            evidenceCount: 3,
            reasons: [
              "Shared healthtech buyer motion",
              "Complementary operator strengths",
            ],
            warningLabel: null,
          },
        ],
        sourcesUsed: [],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(WidgetLibraryDemoChatAssistant, {
        founderName: "Naomi Clarke",
        startupName: "Sora Health",
        assistantTenantLabel: "Sora Ventures",
        readinessScore: 82,
        controllerContext: buildControllerContext(),
      }));
    });

    const warmIntroButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Warm intro")
    ));
    expect(warmIntroButton).toBeTruthy();

    await act(async () => {
      warmIntroButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await flushAssistantRun();
    });

    expect(container.textContent).toContain("Best fit: Bianca Reed - Beacon Care.");

    const historyButton = container.querySelector('button[aria-label="History"]');
    expect(historyButton).toBeTruthy();

    await act(async () => {
      historyButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await Promise.resolve();
    });

    const deleteHistoryButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.getAttribute("aria-label")?.includes("Recommend the strongest next connection")
    ));
    expect(deleteHistoryButton).toBeTruthy();

    await act(async () => {
      deleteHistoryButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await Promise.resolve();
    });

    expect(confirmMock).toHaveBeenCalled();
    expect(container.textContent).toContain("Chat deleted");
    expect(container.textContent).toContain("Suggested actions");
    expect(container.textContent).not.toContain("Best fit: Bianca Reed - Beacon Care.");

    await act(async () => {
      root.unmount();
    });
  });

  it("shows a timeout error instead of thinking forever when the assistant request hangs", async () => {
    const fetchMock = vi.fn().mockImplementation((_input, init?: RequestInit) => (
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          reject(new Error("aborted"));
        });
      })
    ));
    vi.stubGlobal("fetch", fetchMock);

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(WidgetLibraryDemoChatAssistant, {
        founderName: "Naomi Clarke",
        startupName: "Sora Health",
        assistantTenantLabel: "Sora Ventures",
        readinessScore: 82,
        controllerContext: buildControllerContext(),
      }));
    });

    const warmIntroButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Warm intro")
    ));
    expect(warmIntroButton).toBeTruthy();

    await act(async () => {
      warmIntroButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await Promise.resolve();
      await vi.advanceTimersByTimeAsync(45_000);
      await Promise.resolve();
    });

    expect(container.textContent).toContain("The portal assistant timed out. Try again.");

    await act(async () => {
      root.unmount();
    });
  });
});
