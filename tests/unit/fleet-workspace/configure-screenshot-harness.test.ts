import { writeFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/hooks/useBreakpoint", () => ({
  useBreakpoint: () => "lg",
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh: vi.fn(),
  }),
}));

import { FleetConfigureLifecycle } from "@/components/dashboard/fleet-workspace/FleetConfigureLifecycle";
import { buildFleetConfigureLifecycleSeed } from "./fixtures";

describe("fleet configure lifecycle screenshot harness", () => {
  it("writes configure lifecycle html for playwright capture", () => {
    const markup = renderToStaticMarkup(
      createElement(FleetConfigureLifecycle, {
        initialSeed: buildFleetConfigureLifecycleSeed(),
        initialWorkspaceMode: "preview",
      }),
    );

    const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Fleet configure lifecycle screenshot harness</title>
    <style>
      :root { color-scheme: light; }
      * { box-sizing: border-box; }
      html, body {
        margin: 0;
        min-height: 100%;
        background: #ffffff;
      }
      body {
        color: #171717;
        font-family: "DM Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
        text-rendering: optimizeLegibility;
      }
      a { color: inherit; }
      button, input, textarea, select { font: inherit; }
    </style>
  </head>
  <body>${markup}</body>
</html>`;

    writeFileSync("/tmp/fleet-configure-lifecycle-render.html", html, "utf8");

    const engineMarkup = renderToStaticMarkup(
      createElement(FleetConfigureLifecycle, {
        initialSeed: buildFleetConfigureLifecycleSeed(),
        initialWorkspaceMode: "preview",
        initialPreviewCanvasMode: "engine",
      }),
    );

    const engineHtml = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Fleet configure lifecycle engine screenshot harness</title>
    <style>
      :root { color-scheme: light; }
      * { box-sizing: border-box; }
      html, body {
        margin: 0;
        min-height: 100%;
        background: #ffffff;
      }
      body {
        color: #171717;
        font-family: "DM Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
        text-rendering: optimizeLegibility;
      }
      a { color: inherit; }
      button, input, textarea, select { font: inherit; }
    </style>
  </head>
  <body>${engineMarkup}</body>
</html>`;

    writeFileSync("/tmp/fleet-configure-lifecycle-engine-render.html", engineHtml, "utf8");
    expect(html).toContain("Owners fleet");
  });
});
