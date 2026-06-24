// @vitest-environment jsdom

import { act } from "react";
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const {
  useFounderPortalEditingMock,
  usePortalControllerDispatchMock,
  submitContextMock,
} = vi.hoisted(() => ({
  useFounderPortalEditingMock: vi.fn(),
  usePortalControllerDispatchMock: vi.fn(),
  submitContextMock: vi.fn(),
}));

vi.mock("@/components/accelerator/shell/FounderPortalEditingContext", () => ({
  useFounderPortalEditing: useFounderPortalEditingMock,
}));

vi.mock("@/components/accelerator/shell/usePortalControllerDispatch", () => ({
  usePortalControllerDispatch: usePortalControllerDispatchMock,
}));

import { TopUtilityBar } from "@/components/accelerator/shell/TopUtilityBar";

describe("founder context agent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

    submitContextMock.mockResolvedValue({
      id: "proposal-1",
    });
    usePortalControllerDispatchMock.mockReturnValue({
      statusMessage: null,
    });
    useFounderPortalEditingMock.mockReturnValue({
      canEdit: true,
      reason: null,
      latestChanges: [],
      aiPending: false,
      statusMessage: null,
      pendingProposal: null,
      isFeatureEnabled: vi.fn().mockReturnValue(true),
      getExperimentVariant: vi.fn().mockReturnValue(null),
      submitContext: submitContextMock,
    });
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("submits document context through the shared contextualization path", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(TopUtilityBar, {
        backLabel: "Back",
        backHref: "/",
      }));
    });

    const openButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.trim() === "Context agent"
    ));
    expect(openButton).toBeTruthy();

    await act(async () => {
      openButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const select = container.querySelector("select") as HTMLSelectElement | null;
    expect(select).not.toBeNull();

    await act(async () => {
      if (select) {
        select.value = "document";
        select.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });

    const textarea = container.querySelector("textarea") as HTMLTextAreaElement | null;
    const fileRefInput = container.querySelector('input[placeholder*="storage://founder-updates"]') as HTMLInputElement | null;
    expect(fileRefInput).not.toBeNull();
    expect(textarea).not.toBeNull();

    await act(async () => {
      if (fileRefInput) {
        const setInputValue = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
        setInputValue?.call(fileRefInput, "storage://founder-updates/pilot-deck.pdf");
        fileRefInput.dispatchEvent(new Event("input", { bubbles: true }));
      }
      if (textarea) {
        const setTextareaValue = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")?.set;
        setTextareaValue?.call(textarea, "This deck includes updated traction and the refined pricing story.");
        textarea.dispatchEvent(new Event("input", { bubbles: true }));
      }
    });

    const submitButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.trim() === "Generate proposal"
    ));
    expect(submitButton).toBeTruthy();

    await act(async () => {
      submitButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(submitContextMock).toHaveBeenCalledWith({
      kind: "document",
      text: "This deck includes updated traction and the refined pricing story.",
      fileRef: "storage://founder-updates/pilot-deck.pdf",
      successMessage: "AI proposal ready for review.",
    });

    await act(async () => {
      root.unmount();
    });
  });
});
