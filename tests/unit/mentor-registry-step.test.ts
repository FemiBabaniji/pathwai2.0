// @vitest-environment jsdom

import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import MentorRegistryStep from "@/components/dashboard/accelerator/onboarding/MentorRegistryStep";

function setTextareaValue(element: HTMLTextAreaElement, value: string) {
  const descriptor = Object.getOwnPropertyDescriptor(
    window.HTMLTextAreaElement.prototype,
    "value",
  );

  descriptor?.set?.call(element, value);
  element.dispatchEvent(new Event("input", { bubbles: true }));
}

describe("MentorRegistryStep", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    document.body.innerHTML = "";
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("creates mentors from onboarding and refreshes the live registry", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ mentor: { id: "mentor-1" } }),
    });
    const onRegistryRefresh = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("fetch", fetchMock);

    await act(async () => {
      root.render(createElement(MentorRegistryStep, {
        foundersMissingCoverageCount: 2,
        mentors: [],
        onRegistryRefresh,
        programName: "BFN UofT Accelerator",
        cohortLabel: "Summer 2026",
      }));
    });

    const textarea = container.querySelector("textarea");
    expect(textarea).toBeTruthy();

    await act(async () => {
      if (!textarea) return;
      setTextareaValue(textarea, "mentor@example.com");
    });

    const addButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Add mentors")
    ));
    expect(addButton).toBeTruthy();

    await act(async () => {
      addButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(fetchMock).toHaveBeenCalledWith("/api/accelerator/mentors", expect.objectContaining({
      method: "POST",
    }));
    expect(onRegistryRefresh).toHaveBeenCalledTimes(1);
    expect(container.textContent).toContain("1 mentor added to the registry.");
  });

  it("surfaces API failures without pretending the mentor was added", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ error: "Registry write failed." }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await act(async () => {
      root.render(createElement(MentorRegistryStep, {
        foundersMissingCoverageCount: 1,
        mentors: [],
        programName: "BFN UofT Accelerator",
      }));
    });

    const textarea = container.querySelector("textarea");
    expect(textarea).toBeTruthy();

    await act(async () => {
      if (!textarea) return;
      setTextareaValue(textarea, "mentor@example.com");
    });

    const addButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Add mentors")
    ));
    expect(addButton).toBeTruthy();

    await act(async () => {
      addButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(container.textContent).toContain("Registry write failed.");
    expect(container.textContent).not.toContain("1 mentor added to the registry.");
  });
});
