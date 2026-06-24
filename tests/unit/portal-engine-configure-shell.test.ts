import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/hooks/useBreakpoint", () => ({
  useBreakpoint: () => "lg",
}));

import { FleetConfigureLifecycle } from "@/components/dashboard/fleet-workspace/FleetConfigureLifecycle";
import { buildFleetConfigureLifecycleSeed } from "./fleet-workspace/fixtures";

describe("portal engine configure shell", () => {
  it("renders explicit engine tabs inside the dedicated data engine view", () => {
    const html = renderToStaticMarkup(
      createElement(FleetConfigureLifecycle, {
        initialSeed: buildFleetConfigureLifecycleSeed(),
        initialWorkspaceMode: "preview",
        initialPreviewCanvasMode: "engine",
      }),
    );

    expect(html).toContain("Data engine view");
    expect(html).toContain("Overview");
    expect(html).toContain("Data packet");
    expect(html).toContain("Listeners");
    expect(html).toContain("Controller");
    expect(html).toContain("Activity log");
    expect(html).toContain("Your portal engine at a glance");
    expect(html).toContain("4. Controller");
  });

  it("can boot directly into the controller view for targeted review", () => {
    const html = renderToStaticMarkup(
      createElement(FleetConfigureLifecycle, {
        initialSeed: buildFleetConfigureLifecycleSeed(),
        initialWorkspaceMode: "preview",
        initialPreviewCanvasMode: "engine",
        initialEngineView: "controller",
      }),
    );

    expect(html).toContain("Decision summary");
    expect(html).toContain("Guard and verifier settings");
    expect(html).toContain("Context engine and AI enrichment");
  });
});
