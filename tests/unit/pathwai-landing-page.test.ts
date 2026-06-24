// @vitest-environment jsdom

import { act } from "react";
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock("@/hooks/useBreakpoint", () => ({
  useBreakpoint: () => "lg",
}));

vi.mock("@/components/primitives/ThemeToggle", () => ({
  ThemeToggle: () => createElement("div", { "data-testid": "theme-toggle" }, "theme"),
}));

vi.mock("@/components/pathwai", async () => {
  const actual = await vi.importActual<typeof import("@/components/pathwai")>("@/components/pathwai");

  return {
    ...actual,
    FounderFlowPreview: () => createElement("div", { "data-testid": "founder-flow-preview" }, "founder-flow"),
    PathwaiOperatorBrowserPreview: () => createElement("div", { "data-testid": "operator-browser-preview" }, "operator-preview"),
  };
});

import PathwaiLandingPage from "@/app/pathwai/page";

describe("Pathwai landing page", () => {
  afterEach(() => {
    pushMock.mockReset();
    document.body.innerHTML = "";
  });

  it("keeps preview CTAs on supported in-page anchors instead of the sample portal route", async () => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(PathwaiLandingPage));
    });

    const founderPreviewLink = Array.from(container.querySelectorAll("a")).find((link) => (
      link.textContent?.trim() === "See founder workflow"
    ));
    const operatorPreviewLink = Array.from(container.querySelectorAll("a")).find((link) => (
      link.textContent?.trim() === "See operator preview"
    ));

    expect(founderPreviewLink?.getAttribute("href")).toBe("#founder-preview");
    expect(operatorPreviewLink?.getAttribute("href")).toBe("#preview");
    expect(container.querySelector("#founder-preview")).not.toBeNull();
    expect(container.querySelector('a[href="/bfn-uoft/sample-portal"]')).toBeNull();

    await act(async () => {
      root.unmount();
    });
  });
});
