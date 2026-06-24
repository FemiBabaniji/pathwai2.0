// @vitest-environment jsdom

import { act, createElement, useState } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildDefaultAcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/defaults";
import type { AcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/types";

const {
  useFounderPortalEditingMock,
  usePortalControllerDispatchMock,
} = vi.hoisted(() => ({
  useFounderPortalEditingMock: vi.fn(),
  usePortalControllerDispatchMock: vi.fn(),
}));

vi.mock("@/components/accelerator/shell/FounderPortalEditingContext", () => ({
  useFounderPortalEditing: useFounderPortalEditingMock,
}));

vi.mock("@/components/accelerator/shell/usePortalControllerDispatch", () => ({
  usePortalControllerDispatch: usePortalControllerDispatchMock,
}));

vi.mock("@/components/accelerator/shell/BfnFounderContentControl", () => ({
  BfnFounderContentControl: () => null,
}));

import { DiscordAgentDropdownPanel } from "@/components/accelerator/shell/DiscordAgentDropdown";
import { BFNPortfolioHeader } from "@/components/accelerator/shell/BFNPortfolioHeader";
import { TopUtilityBar } from "@/components/accelerator/shell/TopUtilityBar";

function setElementValue(element: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, value: string) {
  const prototype = element instanceof window.HTMLTextAreaElement
    ? window.HTMLTextAreaElement.prototype
    : window.HTMLInputElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(prototype, "value")
    ?? Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, "value");
  descriptor?.set?.call(element, value);
}

function DiscordAgentDropdownPanelHarness() {
  const [publishedConfig, setPublishedConfig] = useState<AcceleratorDiscordAgentConfig>(() => buildDefaultAcceleratorDiscordAgentConfig());
  const [draftConfig, setDraftConfig] = useState<AcceleratorDiscordAgentConfig>(() => buildDefaultAcceleratorDiscordAgentConfig());
  const dirty = JSON.stringify(draftConfig) !== JSON.stringify(publishedConfig);

  return createElement(DiscordAgentDropdownPanel, {
    draftConfig,
    publishedConfig,
    dirty,
    savePending: false,
    publishPending: false,
    persistenceScope: "local_browser",
    lastSavedAt: null,
    lastPublishedAt: null,
    statusMessage: null,
    onDraftChange: (updater: AcceleratorDiscordAgentConfig | ((current: AcceleratorDiscordAgentConfig) => AcceleratorDiscordAgentConfig)) => {
      setDraftConfig((current) => (
        typeof updater === "function" ? updater(current) : updater
      ));
    },
    onSaveDraft: () => undefined,
    onPublish: () => setPublishedConfig(draftConfig),
    onReset: () => setDraftConfig(publishedConfig),
  });
}

describe("DiscordAgentDropdown", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    usePortalControllerDispatchMock.mockReturnValue({
      statusMessage: null,
    });
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("renders founder link status and Discord identity controls", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(DiscordAgentDropdownPanelHarness));
    });

    expect(container.textContent).toContain("Discord agent");
    expect(container.textContent).toContain("Not connected");
    expect(container.textContent).toContain("Founder identity");
    expect(container.textContent).toContain("Link Discord");

    await act(async () => {
      root.unmount();
    });
  });

  it("shows the dropdown trigger only in active edit surfaces", async () => {
    useFounderPortalEditingMock.mockReturnValue({
      canEdit: true,
      reason: null,
      latestChanges: [],
      aiPending: false,
      statusMessage: null,
      pendingProposal: null,
      draftDiscordAgentConfig: buildDefaultAcceleratorDiscordAgentConfig(),
      publishedDiscordAgentConfig: buildDefaultAcceleratorDiscordAgentConfig(),
      discordAgentConfig: buildDefaultAcceleratorDiscordAgentConfig(),
      discordAgentConfigDirty: false,
      discordAgentSavePending: false,
      discordAgentPublishPending: false,
      discordAgentPersistenceScope: "session",
      discordAgentLastSavedAt: null,
      discordAgentLastPublishedAt: null,
      updateDiscordAgentConfigDraft: vi.fn(),
      saveDiscordAgentConfigDraft: vi.fn(),
      publishDiscordAgentConfig: vi.fn(),
      resetDiscordAgentConfigDraft: vi.fn(),
      isFeatureEnabled: vi.fn().mockReturnValue(true),
      getExperimentVariant: vi.fn().mockReturnValue(null),
      submitContext: vi.fn(),
    });

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(TopUtilityBar, {
        backLabel: "Back",
        backHref: "/",
      }));
    });

    expect(container.textContent).toContain("Discord agent");

    await act(async () => {
      root.render(createElement(TopUtilityBar, {
        backLabel: "Back",
        backHref: "/",
        layoutMode: "notice-only",
      }));
    });

    expect(container.textContent).not.toContain("Discord agent");

    await act(async () => {
      root.unmount();
    });
  });

  it("renders the Discord dropdown in the BFN portfolio header actions", async () => {
    useFounderPortalEditingMock.mockReturnValue({
      canEdit: true,
      reason: null,
      latestChanges: [],
      aiPending: false,
      statusMessage: null,
      pendingProposal: null,
      requestInbox: [],
      changeTimeline: [],
      draftDiscordAgentConfig: buildDefaultAcceleratorDiscordAgentConfig(),
      publishedDiscordAgentConfig: buildDefaultAcceleratorDiscordAgentConfig(),
      discordAgentConfig: buildDefaultAcceleratorDiscordAgentConfig(),
      discordAgentConfigDirty: false,
      discordAgentSavePending: false,
      discordAgentPublishPending: false,
      discordAgentPersistenceScope: "session",
      discordAgentLastSavedAt: null,
      discordAgentLastPublishedAt: null,
      updateDiscordAgentConfigDraft: vi.fn(),
      saveDiscordAgentConfigDraft: vi.fn(),
      publishDiscordAgentConfig: vi.fn(),
      resetDiscordAgentConfigDraft: vi.fn(),
      isFeatureEnabled: vi.fn().mockReturnValue(true),
      getExperimentVariant: vi.fn().mockReturnValue(null),
    });

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(BFNPortfolioHeader, {
        initials: "AY",
        directoryHref: "/directory",
      }));
    });

    expect(container.textContent).toContain("Share profile");
    expect(container.textContent).toContain("Discord");

    await act(async () => {
      root.unmount();
    });
  });
});
