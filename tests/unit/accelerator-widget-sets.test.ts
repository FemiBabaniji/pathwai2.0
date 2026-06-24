import { describe, expect, it } from "vitest";
import {
  buildAcceleratorPortfolioRenderModel,
  getPortfolioLayoutPreset,
} from "@/lib/accelerator/portfolio";
import {
  ACCELERATOR_WIDGET_SET_DEFINITIONS,
  getAcceleratorWidgetSet,
} from "@/lib/accelerator/productization";
import {
  buildBfnSamplePortalDataPack,
  buildBfnSamplePortalPresentation,
  buildBfnSamplePortalTemplate,
} from "@/lib/accelerator/demo/bfn-sample-portal";

describe("accelerator widget-set resolution", () => {
  it("lets derived widget sets inherit the shared portfolio widget registry", () => {
    const baseWidgetSet = getAcceleratorWidgetSet("accelerator_portfolio_v1");
    const editorialWidgetSet = getAcceleratorWidgetSet("accelerator_portfolio_editorial_v1");
    const immigrationPortfolioWidgetSet = getAcceleratorWidgetSet("immigration_workspace_portfolio_v1");

    expect(ACCELERATOR_WIDGET_SET_DEFINITIONS.accelerator_portfolio_editorial_v1).toMatchObject({
      extends: "accelerator_portfolio_v1",
      layoutId: "accelerator_portfolio_editorial_v1",
    });
    expect(ACCELERATOR_WIDGET_SET_DEFINITIONS.accelerator_portfolio_editorial_v1.widgets).toBeUndefined();
    expect(editorialWidgetSet?.widgets).toEqual(baseWidgetSet?.widgets);
    expect(editorialWidgetSet?.layoutId).toBe("accelerator_portfolio_editorial_v1");
    expect(immigrationPortfolioWidgetSet?.widgets).toEqual(baseWidgetSet?.widgets);
    expect(immigrationPortfolioWidgetSet?.layoutId).toBe("immigration_workspace_portfolio_v1");
  });

  it("derives layout presets from the shared widget-set registry", () => {
    expect(getPortfolioLayoutPreset("accelerator_portfolio_v1")).toEqual({
      id: "accelerator_portfolio_v1",
      slots: [
        { widgetId: "founder_identity", slot: "hero", order: 1 },
        { widgetId: "metric_strip", slot: "metrics", order: 2 },
        { widgetId: "founder_snapshot", slot: "main_left", order: 3 },
        { widgetId: "venture_summary", slot: "main_right", order: 4 },
        { widgetId: "program_goals", slot: "main_right", order: 5 },
        { widgetId: "open_to", slot: "network", order: 6 },
        { widgetId: "latest_activity", slot: "main_left", order: 7 },
        { widgetId: "contact", slot: "footer", order: 8 },
        { widgetId: "venture_website", slot: "main_left", order: 9 },
        { widgetId: "documents", slot: "main_right", order: 10 },
        { widgetId: "intro_video", slot: "main_right", order: 11 },
      ],
    });
  });

  it("can build the shared accelerator portfolio model against a non-BFN widget-set key", () => {
    const template = buildBfnSamplePortalTemplate();
    const dataPack = buildBfnSamplePortalDataPack();
    const presentation = buildBfnSamplePortalPresentation(template, dataPack);

    const model = buildAcceleratorPortfolioRenderModel({
      dataPack,
      presentation,
      widgetSetKey: "accelerator_portfolio_v1",
      latestChanges: ["Founder refreshed their profile."],
    });

    expect(model.layoutId).toBe("accelerator_portfolio_v1");
    expect(model.widgets.map((widget) => widget.id)).toEqual([
      "founder_identity",
      "metric_strip",
      "founder_snapshot",
      "venture_summary",
      "program_goals",
      "open_to",
      "latest_activity",
      "contact",
      "venture_website",
      "documents",
      "intro_video",
    ]);
    expect(model.widgets.find((widget) => widget.id === "latest_activity")?.defaultState.summary).toBe(
      "Founder refreshed their profile.",
    );
  });
});
