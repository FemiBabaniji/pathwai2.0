// @vitest-environment jsdom

import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { act } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock("@/hooks/useBreakpoint", () => ({
  useBreakpoint: () => "lg",
}));

import { FleetWorkspace } from "@/components/dashboard/fleet-workspace/FleetWorkspace";
import { buildFleetWorkspaceSeed } from "./fixtures";

describe("fleet workspace selection", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("persists selection across filter changes within the same session", async () => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(FleetWorkspace, {
        initialSeed: buildFleetWorkspaceSeed(),
      }));
    });

    const alphaCheckbox = container.querySelector('input[aria-label="Select Owner Alpha"]') as HTMLInputElement | null;
    expect(alphaCheckbox).not.toBeNull();

    await act(async () => {
      alphaCheckbox?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(container.textContent).toContain("1 selected");
    expect(container.textContent).toContain("Upload document");
    expect(container.textContent).toContain("Open notes");

    const documentLink = Array.from(container.querySelectorAll("a")).find((link) => (
      link.textContent?.trim() === "Upload document"
    ));
    const notesLink = Array.from(container.querySelectorAll("a")).find((link) => (
      link.textContent?.trim() === "Open notes"
    ));

    expect(documentLink?.getAttribute("href")).toContain("/dashboard/portal-preview/eng-owner-1?mode=operator&section=documents");
    expect(notesLink?.getAttribute("href")).toContain("/dashboard/portal-preview/eng-owner-1?mode=operator&section=notes");
    expect(container.textContent).not.toContain("Send message");

    const atRiskChip = Array.from(container.querySelectorAll("button")).find((button) => button.textContent?.trim() === "At risk");
    expect(atRiskChip).toBeDefined();

    await act(async () => {
      atRiskChip?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(container.textContent).toContain("1 selected · 1 hidden by filters");

    await act(async () => {
      root.unmount();
    });
  });
});
