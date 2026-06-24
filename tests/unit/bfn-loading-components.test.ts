// @vitest-environment jsdom

import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AmbientDotGridState,
  DeterminateProgressCard,
  InlineDots,
  MagicProcessingPanel,
  RouteProgressStrip,
  SkeletonLine,
  SkeletonSurface,
  SplashLoader,
  StreamingText,
  finishBfnRouteTransition,
  getBfnLoadingControllerState,
  resetBfnLoadingController,
  startBfnRouteTransition,
} from "@/components/accelerator/loading";

describe("BFN loading components", () => {
  beforeEach(() => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    resetBfnLoadingController();
  });

  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("renders the shared BFN loading primitives", () => {
    const html = renderToStaticMarkup(
      createElement("div", {}, [
        createElement(SplashLoader, {
          key: "splash",
          title: "BFN Portal",
          words: ["Loading room..."],
        }),
        createElement(SkeletonSurface, {
          key: "skeleton",
        }, createElement(SkeletonLine, { className: "w-24" })),
        createElement(MagicProcessingPanel, {
          key: "magic",
          title: "Drafting your Ask answer",
          steps: [
            { id: "snapshot", label: "Loaded snapshot", status: "done" as const, meta: "12 founders" },
            { id: "reasoning", label: "Drafting summary", status: "active" as const },
          ],
        }),
        createElement(DeterminateProgressCard, {
          key: "progress",
          title: "Uploading founder document",
          subtitle: "founder-update.pdf",
          percent: 42,
          status: "Uploading to the founder portal…",
          metaLeft: "42 KB of 100 KB",
        }),
        createElement(AmbientDotGridState, {
          key: "ambient",
          title: "Choose where to start",
          description: "Drop a node onto the canvas, or pick from the panel.",
        }),
        createElement(InlineDots, {
          key: "dots",
          label: "Saving",
        }),
      ]),
    );

    expect(html).toContain("BFN Portal");
    expect(html).toContain("Drafting your Ask answer");
    expect(html).toContain("Uploading founder document");
    expect(html).toContain("Choose where to start");
    expect(html).toContain("Saving");
  });

  it("reacts to route transition state changes", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(RouteProgressStrip, { fixed: false }));
    });

    const strip = container.querySelector('div[aria-hidden="true"]');
    expect(strip?.className).toContain("opacity-0");

    await act(async () => {
      startBfnRouteTransition({ href: "/dashboard/ask", tone: "magic" });
    });

    expect(strip?.className).toContain("opacity-100");
    expect(getBfnLoadingControllerState().route.tone).toBe("magic");

    await act(async () => {
      finishBfnRouteTransition();
    });

    expect(strip?.className).toContain("opacity-0");

    await act(async () => {
      root.unmount();
    });
  });

  it("reveals streaming text progressively", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(StreamingText, {
        blocks: [
          { kind: "paragraph", text: "Northline Carbon Labs needs help next.", citationIds: [] },
        ],
        streaming: true,
      }));
    });

    await act(async () => {
      await new Promise((resolve) => window.setTimeout(resolve, 70));
    });

    expect(container.textContent).toContain("Northline");

    await act(async () => {
      await new Promise((resolve) => window.setTimeout(resolve, 220));
    });

    expect(container.textContent).toContain("Northline Carbon Labs needs help next.");

    await act(async () => {
      root.unmount();
    });
  });
});
