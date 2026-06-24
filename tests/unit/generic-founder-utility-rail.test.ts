// @vitest-environment jsdom

import { act } from "react";
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildDefaultAcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/defaults";

const {
  replaceMock,
  useFounderPortalEditingMock,
  useRouterMock,
  useSearchParamsMock,
} = vi.hoisted(() => ({
  replaceMock: vi.fn(),
  useFounderPortalEditingMock: vi.fn(),
  useRouterMock: vi.fn(),
  useSearchParamsMock: vi.fn(),
}));

vi.mock("@/components/accelerator/shell/FounderPortalEditingContext", () => ({
  useFounderPortalEditing: useFounderPortalEditingMock,
}));

vi.mock("next/navigation", () => ({
  useRouter: useRouterMock,
  useSearchParams: useSearchParamsMock,
}));

import { GenericFounderUtilityRail } from "@/components/accelerator/shell/GenericFounderUtilityRail";

function flushAsyncWork() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

describe("GenericFounderUtilityRail", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    Object.defineProperty(HTMLElement.prototype, "scrollTo", {
      configurable: true,
      value: vi.fn(),
    });
    vi.spyOn(console, "error").mockImplementation(() => {});

    useRouterMock.mockReturnValue({
      replace: replaceMock,
    });
    useSearchParamsMock.mockReturnValue(new URLSearchParams());
    useFounderPortalEditingMock.mockReturnValue({
      canEdit: true,
      profile: {
        founderName: "Naomi Clarke",
        founderRole: "Founder & CEO",
        founderLocation: "Toronto",
        founderEmail: "naomi@example.com",
        founderPhone: "",
        founderBio: "Founder bio",
        startupName: "Sora Health",
      },
      savingWidgetId: null,
      connection: {
        audits: [],
        health: {
          overallStatus: "healthy",
          healthyCount: 1,
          needsAttentionCount: 0,
          pendingAsyncCount: 0,
          blockedCount: 0,
          blockers: [],
          nextStep: null,
        },
        currentMatchCount: 1,
        zeroMatchState: false,
        refreshPending: false,
        highlightedWidgetId: null,
      },
      statusMessage: null,
      draftDiscordAgentConfig: buildDefaultAcceleratorDiscordAgentConfig(),
      publishedDiscordAgentConfig: {
        ...buildDefaultAcceleratorDiscordAgentConfig(),
        enabled: true,
        guildId: "guild-1",
        channelIds: ["channel-1"],
      },
      discordAgentConfigDirty: false,
      discordAgentPersistenceScope: "session",
      requestInbox: [],
      pendingProposal: null,
      changeTimeline: [],
      isFeatureEnabled: vi.fn((feature: string) => (
        feature === "founder_intro_recommendations" || feature === "founder_ai_search"
      )),
      saveWidget: vi.fn(),
    });
  });

  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("opens the live founder assistant drawer from the Ask AI shortcut", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(GenericFounderUtilityRail, {
        slug: "sora-health",
        tenantLabel: "Sora Ventures",
        token: "share-123",
      }));
    });

    const aiMatchButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Ask AI")
    ));
    expect(aiMatchButton).toBeTruthy();

    await act(async () => {
      aiMatchButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(container.textContent).toContain("Portal assistant");
    expect(container.textContent).toContain("Ask Sora Ventures AI");
    expect(container.textContent).toContain("Warm intro");

    await act(async () => {
      root.unmount();
    });
  });

  it("keeps Discord controls out of the live assistant drawer", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(GenericFounderUtilityRail, {
        slug: "sora-health",
        tenantLabel: "Sora Ventures",
        token: "share-123",
        showClosedShortcuts: false,
        open: true,
      }));
    });

    const discordButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Discord")
    ));
    expect(discordButton).toBeFalsy();
    expect(container.textContent).toContain("Portal assistant");

    await act(async () => {
      root.unmount();
    });
  });

  it("hides the assistant pill when the viewer is not allowed to use it", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(GenericFounderUtilityRail, {
        slug: "sora-health",
        tenantLabel: "Sora Ventures",
        token: "share-123",
        assistantAllowed: false,
      }));
    });

    expect(container.textContent).not.toContain("Ask AI");
    expect(container.textContent).not.toContain("Portal assistant");

    await act(async () => {
      root.unmount();
    });
  });

  it("shows the founder audit review pill for the BFN pilot tenant", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({
        fields: [
          {
            provenanceId: "portal-1:networkIntent.openTo",
            canonicalPath: "networkIntent.openTo",
            reason: "Operator marked this as legal-disclosure.",
            value: "Clinic operators",
          },
        ],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(GenericFounderUtilityRail, {
        slug: "sora-health",
        tenantSlug: "bfn-uoft",
        tenantLabel: "Sora Ventures",
        token: "share-123",
      }));
    });

    await act(async () => {
      await flushAsyncWork();
      await flushAsyncWork();
    });

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/t/portal/sora-health/my-gated-fields?token=share-123"),
      expect.objectContaining({
        credentials: "same-origin",
      }),
    );
    expect(container.textContent).toContain("Founder audit");
    expect(container.textContent).toContain("1 restricted field need your review.");

    const reviewButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent === "Review"
    ));
    expect(reviewButton).toBeTruthy();

    await act(async () => {
      reviewButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(container.textContent).toContain("Restricted founder fields");
    expect(container.textContent).toContain("Operator marked this as legal-disclosure.");
    expect(container.textContent).toContain("Clinic operators");

    await act(async () => {
      root.unmount();
    });
  });

  it("skips founder audit loading outside the pilot tenant", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(GenericFounderUtilityRail, {
        slug: "sora-health",
        tenantSlug: "cantova",
        tenantLabel: "Sora Ventures",
        token: "share-123",
      }));
    });

    await act(async () => {
      await flushAsyncWork();
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(container.textContent).not.toContain("Founder audit");

    await act(async () => {
      root.unmount();
    });
  });
});
