import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/hooks/useBreakpoint", () => ({
  useBreakpoint: () => "lg",
}));

import { FleetConfigureLifecycle } from "@/components/dashboard/fleet-workspace/FleetConfigureLifecycle";
import { buildFleetConfigureLifecycleSeed } from "./fleet-workspace/fixtures";

describe("portal engine overview canvas", () => {
  it("shows the reference system rows and controller lane", () => {
    const html = renderToStaticMarkup(
      createElement(FleetConfigureLifecycle, {
        initialSeed: buildFleetConfigureLifecycleSeed(),
        initialWorkspaceMode: "preview",
        initialPreviewCanvasMode: "engine",
        initialEngineView: "overview",
      }),
    );

    expect(html).toContain("1. Sources");
    expect(html).toContain("2. Data packet");
    expect(html).toContain("3. Portal output");
    expect(html).toContain("4. Controller");
    expect(html).toContain("Operating model");
    expect(html).toContain("What it watches");
    expect(html).toContain("How it decides");
  });
});
