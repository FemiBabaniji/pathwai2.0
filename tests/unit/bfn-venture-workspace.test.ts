import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BfnVentureWorkspacePage } from "@/components/accelerator/shell/BfnVentureWorkspacePage";
import {
  buildBfnPortfolioRenderModel,
  type BfnPortfolioWidgetRenderEntry,
} from "@/lib/accelerator/portfolio";
import {
  buildBfnSamplePortalDataPack,
  buildBfnSamplePortalPresentation,
  buildBfnSamplePortalTemplate,
} from "@/lib/accelerator/demo/bfn-sample-portal";

function findWidget<T extends BfnPortfolioWidgetRenderEntry["id"]>(
  widgets: readonly BfnPortfolioWidgetRenderEntry[],
  id: T,
) {
  return widgets.find((widget): widget is Extract<BfnPortfolioWidgetRenderEntry, { id: T }> => widget.id === id) ?? null;
}

describe("BFN venture workspace", () => {
  it("keeps datapack-backed venture content inside the calmer portal shell", () => {
    const template = buildBfnSamplePortalTemplate();
    const dataPack = buildBfnSamplePortalDataPack();
    const presentation = buildBfnSamplePortalPresentation(template, dataPack);
    const model = buildBfnPortfolioRenderModel({
      dataPack,
      presentation,
      latestChanges: ["Founder updated Venture summary."],
    });

    const html = renderToStaticMarkup(
      createElement(BfnVentureWorkspacePage, {
        dataPack,
        presentation,
        founderIdentity: findWidget(model.widgets, "founder_identity"),
        ventureSummary: findWidget(model.widgets, "venture_summary")!,
        ventureWebsite: findWidget(model.widgets, "venture_website"),
        documents: findWidget(model.widgets, "documents"),
        introVideo: findWidget(model.widgets, "intro_video"),
        metricStrip: findWidget(model.widgets, "metric_strip"),
        programGoals: findWidget(model.widgets, "program_goals"),
        latestActivity: findWidget(model.widgets, "latest_activity"),
        contact: findWidget(model.widgets, "contact"),
        onBack: () => undefined,
        showBackButton: true,
      }),
    );

    expect(html).toContain("Naomi Clarke");
    expect(html).toContain("Venture");
    expect(html).toContain("Sora Health");
    expect(html).toContain("Culturally responsive period care for Black and Brown women.");
    expect(html).toContain("Currently seeking");
    expect(html).toContain("Community help");
    expect(html).toContain("Links and media");
    expect(html).toContain("sorahealth.co");
  });
});
