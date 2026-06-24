import { describe, expect, it } from "vitest";
import {
  getPortfolioWidgetSystemRegistration,
  listPortfolioWidgetSystemRegistrations,
} from "@/lib/accelerator/portfolio/widget-system";

describe("accelerator portfolio widget system registry", () => {
  it("keeps masonry admin metadata and wiring explicit for future widget additions", () => {
    const openTo = getPortfolioWidgetSystemRegistration("open_to");

    expect(openTo.shell.desktopBand).toBe("masonry_full_width");
    expect(openTo.wiring.admin).toEqual({
      canAddToMasonry: true,
      defaultDesktopBand: "masonry_full_width",
      defaultColumn: "right",
      startsPlaced: true,
    });
    expect(openTo.wiring.portalDataPack.paths).toEqual(openTo.definition.portalDataPackPaths);
    expect(openTo.wiring.tenantRecords.paths).toEqual(openTo.definition.tenantRecordPaths);
    expect(openTo.wiring.portalLedger.reads).toEqual(["provenance", "matchFeedback", "proposals"]);
    expect(openTo.wiring.dataPacket.paths).toEqual(openTo.definition.acceleratorPaths);
    expect(openTo.wiring.records.paths).toEqual(openTo.definition.canonicalPaths);
    expect(openTo.wiring.ledger.reads).toEqual(["provenance", "matchFeedback", "proposals"]);
  });

  it("lists reusable widget system records for accelerator founder portfolio shells", () => {
    const widgets = listPortfolioWidgetSystemRegistrations("accelerator_portfolio_v1");

    expect(widgets.map((widget) => widget.id)).toEqual([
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

    const documents = widgets.find((widget) => widget.id === "documents");
    expect(documents?.dataBindings.portalDataPackPaths).toEqual(documents?.definition.portalDataPackPaths);
    expect(documents?.dataBindings.tenantRecordPaths).toEqual(documents?.definition.tenantRecordPaths);
    expect(documents?.wiring.portalLedger.reads).toEqual([
      "provenance",
      "latestActivity",
      "contextSubmissions",
      "documentProcessing",
    ]);
    expect(documents?.wiring.ledger.reads).toEqual([
      "provenance",
      "latestActivity",
      "contextSubmissions",
      "documentProcessing",
    ]);
    expect(documents?.wiring.admin.defaultDesktopBand).toBe("masonry_column");
  });
});
