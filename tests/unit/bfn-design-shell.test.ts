import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BfnStartupPortfolioShell } from "@/components/accelerator/shell/BfnStartupPortfolioShell";
import {
  buildBfnSamplePortalDataPack,
  buildBfnSamplePortalPresentation,
  buildBfnSamplePortalTemplate,
} from "@/lib/accelerator/demo/bfn-sample-portal";

describe("BFN design shell", () => {
  it("renders the founder portal through the dedicated BFN design shell", () => {
    const template = buildBfnSamplePortalTemplate();
    const dataPack = buildBfnSamplePortalDataPack();
    const presentation = buildBfnSamplePortalPresentation(template, dataPack);

    const html = renderToStaticMarkup(
      createElement(BfnStartupPortfolioShell, {
        template,
        dataPack,
        presentation,
        latestChanges: [
          "Founder updated Venture summary.",
          "AI enriched Founder snapshot from a new note.",
        ],
      }),
    );

    expect(html).toContain("Naomi Clarke");
    expect(html).toContain("Directory");
    expect(html).toContain("Founder note");
    expect(html).toContain("Program goals");
    expect(html).toContain("Documents");
    expect(html).toContain("At a glance");
    expect(html).toContain("Activity");
    expect(html).toContain("Team");
    expect(html).toContain("Ask AI");
    expect(html).not.toContain("Founder identity");
  });
});
