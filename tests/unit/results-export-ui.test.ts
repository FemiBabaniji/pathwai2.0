// @vitest-environment jsdom

import * as React from "react";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ResultsExportDrawer } from "@/components/dashboard/accelerator/results/ResultsExportDrawer";
import { ResultsExportDropdown } from "@/components/dashboard/accelerator/results/ResultsExportDropdown";
import { DirectoryDesktopTable } from "@/components/accelerator/network/DirectoryDesktopTable";
import { DirectoryMobileCards } from "@/components/accelerator/network/DirectoryMobileCards";
import type { AcceleratorNetworkDirectoryMatch } from "@/lib/accelerator/network-directory/types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    prefetch: vi.fn(),
    push: vi.fn(),
    refresh: vi.fn(),
  }),
}));

vi.mock("@/components/portal-system/PortalDropdownPrimitives", () => ({
  PortalDropdownTrigger: ({ children, icon, showChevron, trailing, ...props }: Record<string, unknown>) => {
    void showChevron;
    return (
    createElement("button", props, icon, children, trailing)
    );
  },
}));

vi.mock("@/components/ui/portal-stack-dropdown", () => {
  return {
    PortalStackDropdown: ({ initial, onOpenChange, open, trigger, views }: Record<string, unknown>) => {
      const [viewId, setViewId] = React.useState(initial as string);
      React.useEffect(() => {
        if (open) {
          setViewId(initial as string);
        }
      }, [initial, open]);
      const triggerNode = React.isValidElement(trigger)
        ? React.cloneElement(trigger, {
            onClick: () => onOpenChange?.(!(open as boolean)),
          })
        : trigger;
      const activeView = (views as Record<string, { render: (context: Record<string, unknown>) => React.ReactNode }>)[viewId];

      return createElement("div", {}, triggerNode, open ? activeView.render({
        close: () => onOpenChange?.(false),
        isActive: true,
        pop: () => setViewId(initial as string),
        push: (next: string) => setViewId(next),
        reset: (next: string) => setViewId(next),
      }) : null);
    },
    PortalStackOption: ({ label, disabled, onClick, trailing }: Record<string, unknown>) => (
      createElement("button", { disabled, onClick }, label, trailing ? ` ${trailing as string}` : "")
    ),
  };
});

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
    confidence: null,
    inferenceModel: null,
  };
}

async function click(element: Element | null | undefined) {
  if (!element) throw new Error("Expected clickable element.");
  await act(async () => {
    element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  });
}

describe("results export UI", () => {
  beforeEach(() => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  });

  afterEach(() => {
    document.body.innerHTML = "";
    vi.clearAllMocks();
  });

  it("opens from the Cmd+G shortcut and steps through provider then document type", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const onSelectDocument = vi.fn();

    await act(async () => {
      root.render(createElement(ResultsExportDropdown, {
        runtimeConfig: {
          availableProviders: { claude: true, manus: false },
          defaultProvider: "claude",
        },
        onSelectDocument,
      }));
    });

    expect(container.textContent).toContain("⌘G");

    await act(async () => {
      window.dispatchEvent(new KeyboardEvent("keydown", {
        bubbles: true,
        key: "g",
        metaKey: true,
      }));
    });

    const providerButtons = Array.from(container.querySelectorAll("button"));
    const claudeButton = providerButtons.find((button) => button.textContent?.includes("Claude"));
    const manusButton = providerButtons.find((button) => button.textContent?.includes("Manus"));
    expect(claudeButton).toBeTruthy();
    expect(manusButton).toBeTruthy();
    expect((manusButton as HTMLButtonElement).disabled).toBe(true);

    await click(claudeButton);
    const documentButton = Array.from(container.querySelectorAll("button"))
      .find((button) => button.textContent?.includes("BFN one-page flyer PDF"));
    await click(documentButton);

    expect(onSelectDocument).toHaveBeenCalledWith({
      documentLabel: "BFN one-page flyer PDF",
      provider: "claude",
      providerLabel: "Claude",
    });

    await act(async () => {
      root.unmount();
    });
  });

  it("renders seeded drawer selection and generates in candidate order", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const onGenerate = vi.fn();

    await act(async () => {
      root.render(createElement(ResultsExportDrawer, {
        activeDocumentLabel: "BFN one-page flyer PDF",
        activeProviderLabel: "Claude",
        candidates: [
          { id: "portal-1", label: "Naomi Clarke", meta: "Sora Health", orderKey: "1:portal-1" },
          { id: "portal-2", label: "Nadia Cho", meta: "Northline Carbon", orderKey: "2:portal-2" },
        ],
        generating: false,
        open: true,
        selectedIds: new Set(["portal-2", "portal-1"]),
        sourceViewLabel: "Results view",
        onClose: vi.fn(),
        onGenerate,
        onSelectedIdsChange: vi.fn(),
      }));
    });

    expect(container.textContent).toContain("2 selected");
    await click(Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Generate flyer")
    )));

    expect(onGenerate).toHaveBeenCalledWith(["portal-1", "portal-2"]);

    await act(async () => {
      root.unmount();
    });
  });

  it("highlights included founders on both desktop and mobile directory surfaces", async () => {
    const matches = [buildMatch({
      founderName: "Naomi Clarke",
      id: "portal-sora",
      slug: "sora-health",
      startupName: "Sora Health",
    })];
    const highlightedIds = new Set(["portal-sora"]);

    const desktopContainer = document.createElement("div");
    document.body.appendChild(desktopContainer);
    const desktopRoot = createRoot(desktopContainer);
    await act(async () => {
      desktopRoot.render(createElement(DirectoryDesktopTable, {
        highlightedIds,
        matches,
        onSelect: vi.fn(),
        selectedId: null,
        showMatchRank: true,
      }));
    });
    expect(desktopContainer.querySelector('button[data-export-highlighted="true"]')).toBeTruthy();

    const mobileContainer = document.createElement("div");
    document.body.appendChild(mobileContainer);
    const mobileRoot = createRoot(mobileContainer);
    await act(async () => {
      mobileRoot.render(createElement(DirectoryMobileCards, {
        highlightedIds,
        matches,
        onSelect: vi.fn(),
        showMatchRank: true,
      }));
    });
    expect(mobileContainer.querySelector('button[data-export-highlighted="true"]')).toBeTruthy();

    await act(async () => {
      desktopRoot.unmount();
      mobileRoot.unmount();
    });
  });
});
