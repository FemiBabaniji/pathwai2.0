import { describe, expect, it } from "vitest";
import { buildBfnPortfolioViewModel } from "@/components/accelerator/shell/bfn-view-model";
import { buildBfnPortfolioRenderModel } from "@/lib/accelerator/portfolio";
import {
  buildBfnSamplePortalDataPack,
  buildBfnSamplePortalPresentation,
  buildBfnSamplePortalTemplate,
} from "@/lib/accelerator/demo/bfn-sample-portal";
import {
  buildBfnPortfolioPacket,
  type BfnPortfolioPacketVisibleData,
} from "@/lib/packets/bfn-portfolio";

describe("portfolio runtime parity", () => {
  it("builds the same shared render data from the live shell view model and the packet-visible payload", () => {
    const template = buildBfnSamplePortalTemplate();
    const dataPack = buildBfnSamplePortalDataPack();
    const presentation = buildBfnSamplePortalPresentation(template, dataPack);

    const shellViewModel = buildBfnPortfolioViewModel(dataPack, presentation);
    const shellModel = buildBfnPortfolioRenderModel({
      viewModel: shellViewModel,
      latestChanges: ["Founder updated Venture summary."],
    });

    const packet = buildBfnPortfolioPacket({
      packetId: "packet-parity",
      engagementId: "eng-parity",
      template,
      dataPack,
      presentation,
    });

    const visible = packet.data.visible as unknown as BfnPortfolioPacketVisibleData;
    const packetModel = buildBfnPortfolioRenderModel({
      viewModel: {
        founder: visible.founder,
        metrics: visible.metrics,
        snapshot: visible.snapshot,
        venture: visible.venture,
        meta: visible.meta,
        goals: visible.goals,
        openTo: visible.openTo,
        assets: visible.assets,
        contact: visible.contact,
      },
      latestChanges: ["Founder updated Venture summary."],
    });

    expect(packetModel).toEqual(shellModel);
  });

  it("keeps venture-summary guidance aligned when overview copy is standing in for a dedicated pitch", () => {
    const template = buildBfnSamplePortalTemplate();
    const dataPack = buildBfnSamplePortalDataPack();
    dataPack.startup.oneLiner = null;
    const presentation = buildBfnSamplePortalPresentation(template, dataPack);

    const shellViewModel = buildBfnPortfolioViewModel(dataPack, presentation);
    const shellModel = buildBfnPortfolioRenderModel({
      viewModel: shellViewModel,
      latestChanges: [],
    });

    const packet = buildBfnPortfolioPacket({
      packetId: "packet-pitch-fallback",
      engagementId: "eng-pitch-fallback",
      template,
      dataPack,
      presentation,
    });

    const visible = packet.data.visible as unknown as BfnPortfolioPacketVisibleData;
    const packetModel = buildBfnPortfolioRenderModel({
      viewModel: {
        founder: visible.founder,
        metrics: visible.metrics,
        snapshot: visible.snapshot,
        venture: visible.venture,
        meta: visible.meta,
        goals: visible.goals,
        openTo: visible.openTo,
        assets: visible.assets,
        contact: visible.contact,
      },
      latestChanges: [],
    });

    const shellVentureSummary = shellModel.widgets.find((widget) => widget.id === "venture_summary");
    const packetVentureSummary = packetModel.widgets.find((widget) => widget.id === "venture_summary");

    expect(shellVentureSummary?.defaultState.summary).toBeTruthy();
    expect(shellVentureSummary?.defaultState.quality.primaryGap?.reason).toBe(
      "The venture still needs a crisp one-line pitch.",
    );
    expect(packetVentureSummary?.defaultState.quality.primaryGap?.reason).toBe(
      "The venture still needs a crisp one-line pitch.",
    );
    expect(packetModel).toEqual(shellModel);
  });
});
