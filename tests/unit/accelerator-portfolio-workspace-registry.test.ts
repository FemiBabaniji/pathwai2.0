import { describe, expect, it } from "vitest";
import {
  buildBfnPortfolioRenderModel,
  type BfnPortfolioWidgetRenderEntry,
} from "@/lib/accelerator/portfolio";
import {
  buildBfnSamplePortalDataPack,
  buildBfnSamplePortalPresentation,
  buildBfnSamplePortalTemplate,
} from "@/lib/accelerator/demo/bfn-sample-portal";
import {
  buildAcceleratorPortfolioWorkspaceRegistry,
  resolveAcceleratorPortfolioWidgetOpenContract,
} from "@/components/accelerator/shell/accelerator-portfolio-workspace-registry";

function findWidget<T extends BfnPortfolioWidgetRenderEntry["id"]>(
  widgets: readonly BfnPortfolioWidgetRenderEntry[],
  id: T,
) {
  return widgets.find((widget): widget is Extract<BfnPortfolioWidgetRenderEntry, { id: T }> => widget.id === id) ?? null;
}

describe("accelerator portfolio workspace registry", () => {
  it("derives workspace routing and interaction payloads from module metadata plus the registry", () => {
    const template = buildBfnSamplePortalTemplate();
    const dataPack = buildBfnSamplePortalDataPack();
    const presentation = buildBfnSamplePortalPresentation(template, dataPack);
    const model = buildBfnPortfolioRenderModel({
      dataPack,
      presentation,
      latestChanges: ["Founder updated Venture summary."],
    });

    const founderIdentity = findWidget(model.widgets, "founder_identity");
    const founderSnapshot = findWidget(model.widgets, "founder_snapshot");
    const ventureSummary = findWidget(model.widgets, "venture_summary");
    const metricStrip = findWidget(model.widgets, "metric_strip");
    const programGoals = findWidget(model.widgets, "program_goals");
    const latestActivity = findWidget(model.widgets, "latest_activity");
    const contact = findWidget(model.widgets, "contact");
    const ventureWebsite = findWidget(model.widgets, "venture_website");
    const documents = findWidget(model.widgets, "documents");
    const introVideo = findWidget(model.widgets, "intro_video");

    const registry = buildAcceleratorPortfolioWorkspaceRegistry({
      contact,
      dataPack,
      directoryWorkspaceContent: "Directory workspace",
      documents,
      founderIdentity,
      founderSnapshot,
      introVideo,
      latestActivity,
      metricStrip,
      model,
      presentation,
      programGoals,
      ventureSummary,
      ventureWebsite,
    });

    expect(resolveAcceleratorPortfolioWidgetOpenContract("founder_snapshot")).toMatchObject({
      openBehavior: "workspace",
      interaction: "founder_workspace_opened",
      workspaceRoute: "founder_workspace",
    });
    expect(resolveAcceleratorPortfolioWidgetOpenContract("program_goals")).toMatchObject({
      openBehavior: "none",
      workspaceRoute: null,
    });
    expect(resolveAcceleratorPortfolioWidgetOpenContract("open_to")).toMatchObject({
      openBehavior: "drilldown",
      supportsExpandedSurface: true,
      workspaceRoute: null,
    });
    expect(resolveAcceleratorPortfolioWidgetOpenContract("readiness_scorecard")).toMatchObject({
      openBehavior: "drilldown",
      supportsExpandedSurface: true,
      workspaceRoute: null,
    });

    expect(registry.founder_workspace).toMatchObject({
      routeKey: "founder_workspace",
      widgetId: "founder_snapshot",
      interaction: "founder_workspace_opened",
      enabled: true,
    });
    expect(registry.founder_workspace.buildInteractionPayload()).toEqual({
      widgetId: "founder_snapshot",
      founderName: "Naomi Clarke",
    });

    expect(registry.venture_workspace.buildInteractionPayload()).toEqual({
      widgetId: "venture_summary",
      ventureName: "Sora Health",
    });

    expect(registry.documents_workspace.buildInteractionPayload()).toEqual({
      widgetId: "documents",
      documentCount: documents?.defaultState.items.length ?? 0,
    });

    expect(registry.directory_workspace).toMatchObject({
      routeKey: "directory_workspace",
      widgetId: "founder_identity",
      interaction: null,
      enabled: true,
    });
  });
});
