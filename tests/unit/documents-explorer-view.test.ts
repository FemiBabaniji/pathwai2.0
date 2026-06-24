// @vitest-environment jsdom

import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { useFounderPortalEditingMock } = vi.hoisted(() => ({
  useFounderPortalEditingMock: vi.fn(),
}));

vi.mock("@/components/accelerator/shell/FounderPortalEditingContext", () => ({
  useFounderPortalEditing: useFounderPortalEditingMock,
}));

import { DocumentsExplorerView } from "@/components/accelerator/portfolio/widgets/documents/shared";
import { buildDocumentsEntryFromItems } from "@/lib/accelerator/portfolio";

function buildEditingContextMock(overrides: Record<string, unknown> = {}) {
  return {
    available: true,
    canEdit: true,
    uploadProgress: null,
    statusMessage: null,
    uploadContextDocument: async () => null,
    deleteSavedDocument: async () => null,
    ...overrides,
  };
}

function buildDocumentsProps() {
  const documents = buildDocumentsEntryFromItems({
    items: [
      {
        label: "Pitch deck",
        description: "Founder upload",
        href: "https://example.com/pitch-deck.pdf",
        kind: "deck",
        contentOrigin: "upload",
        contentType: "application/pdf",
      },
    ],
    sourceLabel: "Founder portal",
    editingNotes: [],
    provenanceNotes: [],
  });

  return {
    items: documents.defaultState.items,
    explorer: documents.defaultState.explorer,
  };
}

async function click(element: Element | null | undefined) {
  if (!element) {
    throw new Error("Expected clickable element.");
  }

  await act(async () => {
    element.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });
}

describe("documents explorer view", () => {
  beforeEach(() => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    useFounderPortalEditingMock.mockReturnValue(buildEditingContextMock());
  });

  afterEach(() => {
    document.body.innerHTML = "";
    vi.clearAllMocks();
  });

  it("opens the file picker from the document workspace header action", async () => {
    const inputClickSpy = vi.spyOn(HTMLInputElement.prototype, "click");
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const props = buildDocumentsProps();

    await act(async () => {
      root.render(createElement(DocumentsExplorerView, {
        ...props,
        layout: "workspace",
      }));
    });

    expect(container.textContent).toContain("Add documents");
    await click(Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Add documents")
    )));
    expect(inputClickSpy).toHaveBeenCalledTimes(1);

    inputClickSpy.mockRestore();
    await act(async () => {
      root.unmount();
    });
  });
});
