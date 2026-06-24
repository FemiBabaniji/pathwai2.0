// @vitest-environment jsdom

import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const {
  saveWidgetMock,
  useFounderPortalEditingMock,
} = vi.hoisted(() => ({
  saveWidgetMock: vi.fn(),
  useFounderPortalEditingMock: vi.fn(),
}));

vi.mock("@/components/accelerator/shell/FounderPortalEditingContext", () => ({
  useFounderPortalEditing: useFounderPortalEditingMock,
}));

import { OpenToWidget } from "@/components/accelerator/shell/OpenToWidget";

function buildEditingContextMock(overrides?: Record<string, unknown>) {
  return {
    canEdit: true,
    profile: {
      openToSelections: "Investors\nMentorship",
    },
    savingWidgetId: null,
    saveWidget: saveWidgetMock,
    ...overrides,
  };
}

function findButtonByText(container: HTMLElement, text: string) {
  return Array.from(container.querySelectorAll("button")).find((button) => (
    button.textContent?.includes(text)
  )) as HTMLButtonElement | undefined;
}

async function click(element: Element | null | undefined) {
  if (!element) {
    throw new Error("Expected clickable element.");
  }

  await act(async () => {
    element.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });
}

describe("OpenToWidget", () => {
  beforeEach(() => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    saveWidgetMock.mockResolvedValue(undefined);
    useFounderPortalEditingMock.mockReturnValue(buildEditingContextMock());
  });

  afterEach(() => {
    document.body.innerHTML = "";
    vi.clearAllMocks();
  });

  it("lets founders add a custom ask from the chromeless add control", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(OpenToWidget, {
        items: [
          {
            title: "Investors",
            body: "Pre-seed and seed-stage investors aligned with the mission and market.",
          },
          {
            title: "Mentorship",
            body: "Experienced founders and operators for strategic guidance and accountability.",
          },
        ],
      }));
    });

    await click(findButtonByText(container, "Add another ask"));

    const input = container.querySelector('input[aria-label="Open To ask 3"]');
    if (!(input instanceof HTMLInputElement)) {
      throw new Error("Expected the third Open To input.");
    }

    await act(async () => {
      const valueSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
      valueSetter?.call(input, "Toronto fintech angels");
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
    });

    await click(findButtonByText(container, "Save"));

    expect(saveWidgetMock).toHaveBeenCalledWith({
      widgetId: "open_to",
      updates: {
        openToSelections: "Investors\nMentorship\nToronto fintech angels",
      },
      successMessage: "Open To selections updated.",
    });

    await act(async () => {
      root.unmount();
    });
  });
});
