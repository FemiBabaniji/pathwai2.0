import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { AcceleratorSectionRenderer } from "@/components/accelerator/sections/AcceleratorSectionRenderer";
import { StartupPortfolioCanvas } from "@/components/accelerator/StartupPortfolioCanvas";
import { buildAcceleratorPresentation } from "@/lib/accelerator/projection/build-presentation";
import { buildAcceleratorDataPack } from "@/lib/accelerator/packet/build-packet";
import type { LoadedAcceleratorTemplate } from "@/lib/accelerator/repositories/template-repository.types";
import { STARTUP_PORTFOLIO_TEMPLATE } from "@/lib/accelerator/templates";

const loadedTemplate: LoadedAcceleratorTemplate = {
  templateId: "template-1",
  versionId: "version-1",
  slug: "startup_portfolio",
  ref: "startup_portfolio",
  name: "Startup Portfolio",
  summary: "Startup portfolio page for incubator and accelerator tenants.",
  fleetId: "fleet-1",
  version: 1,
  draft: STARTUP_PORTFOLIO_TEMPLATE,
};

describe("accelerator sections render", () => {
  it("renders the extracted accelerator surface kit from plain props only", () => {
    const html = renderToStaticMarkup(
      createElement(AcceleratorSectionRenderer, {
        section: {
          id: "metrics",
          kind: "metrics_grid",
          title: "Traction",
          metrics: [
            { label: "MRR", value: "$22k" },
            { label: "Users", value: "3,400" },
          ],
        },
        theme: {
          accent: "#9a3412",
          surface: "#fffdf8",
          surfaceAlt: "#f7efe1",
          text: "#1f1b16",
          mutedText: "#6e6256",
          border: "rgba(87, 53, 25, 0.16)",
        },
      }),
    );

    expect(html).toContain("Traction");
    expect(html).toContain("$22k");
    expect(html).toContain("Users");
  });

  it("renders the startup portfolio canvas with hero, people, and resource surfaces", () => {
    const dataPack = buildAcceleratorDataPack({
      template: loadedTemplate,
      engagement: { name: "Nord Labs", phase: "delivery" },
      existingDataPack: {
        founder: { name: "Amina Yusuf", role: "CEO" },
        startup: {
          name: "Nord Labs",
          oneLiner: "Climate accounting for heavy industry",
          problem: "Factories still reconcile emissions in spreadsheets.",
          solution: "A workflow layer that turns supplier and meter data into audit-ready reports.",
          market: "Industrial decarbonization",
          stage: "Seed",
          location: "Toronto",
        },
        traction: {
          metrics: [
            { label: "MRR", value: "$18k" },
            { label: "Pilots", value: "7" },
          ],
        },
        team: {
          advisors: [{ name: "Leah Hart", role: "Advisor" }],
        },
        documents: {
          deck: { label: "Investor deck", kind: "deck", href: "https://example.com/deck" },
        },
      },
    });
    const presentation = buildAcceleratorPresentation({
      template: loadedTemplate,
      dataPack,
    });

    const html = renderToStaticMarkup(
      createElement(StartupPortfolioCanvas, {
        template: loadedTemplate,
        dataPack,
        presentation,
      }),
    );

    expect(html).toContain("Nord Labs");
    expect(html).toContain("Climate accounting for heavy industry");
    expect(html).toContain("Amina Yusuf");
    expect(html).toContain("Investor deck");
  });
});
