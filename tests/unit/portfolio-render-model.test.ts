import { describe, expect, it } from "vitest";
import {
  applyPortfolioStoredStateMutation,
  buildBfnPortfolioRenderModel,
  buildPhaseOnePortfolioRenderModel,
} from "@/lib/accelerator/portfolio";
import {
  buildBfnSamplePortalDataPack,
  buildBfnSamplePortalPresentation,
  buildBfnSamplePortalTemplate,
} from "@/lib/accelerator/demo/bfn-sample-portal";

describe("portfolio render model", () => {
  it("surfaces stored provenance labels in the phase-1 render model", () => {
    const template = buildBfnSamplePortalTemplate();
    const dataPack = buildBfnSamplePortalDataPack();
    const presentation = buildBfnSamplePortalPresentation(template, dataPack);
    const portfolioState = applyPortfolioStoredStateMutation({
      source: "founder_portal_update",
      changedCanonicalPaths: ["snapshot.bio", "venture.oneLiner"],
      at: "2026-04-30T12:00:00.000Z",
      summary: "Founder updated Founder snapshot.",
      widgetId: "founder_snapshot",
    });

    const model = buildPhaseOnePortfolioRenderModel({
      dataPack,
      presentation,
      portfolioState,
    });

    const founderSnapshot = model.widgets.find((widget) => widget.id === "founder_snapshot");
    const ventureSummary = model.widgets.find((widget) => widget.id === "venture_summary");

    expect(founderSnapshot?.defaultState.summarySourceLabel).toBe("Founder edit");
    expect(founderSnapshot?.dropdownState.detailRows[0]?.sourceLabel).toBe("Founder edit");
    expect(ventureSummary?.defaultState.summarySourceLabel).toBe("Founder edit");
  });

  it("builds grouped explorer state for documents from the sample packet", () => {
    const template = buildBfnSamplePortalTemplate();
    const dataPack = buildBfnSamplePortalDataPack();
    const presentation = buildBfnSamplePortalPresentation(template, dataPack);
    const model = buildBfnPortfolioRenderModel({
      dataPack,
      presentation,
      latestChanges: [],
    });

    const documents = model.widgets.find((widget) => widget.id === "documents");
    expect(documents?.defaultState.explorer.totalCount).toBe(2);
    expect(documents?.defaultState.explorer.groups.map((group) => group.label)).toEqual([
      "Pitch & investor",
    ]);
    expect(documents?.defaultState.explorer.groups[0]?.items.map((item) => item.label)).toEqual([
      "Investor deck",
      "One-pager",
    ]);
    expect(documents?.defaultState.explorer.filterOptions.map((option) => ({
      id: option.id,
      label: option.label,
      count: option.count,
    }))).toEqual([
      { id: "all", label: "All", count: 2 },
      { id: "decks", label: "Decks", count: 1 },
      { id: "pdfs", label: "PDFs", count: 2 },
      { id: "docs", label: "Docs", count: 0 },
      { id: "links", label: "Links", count: 0 },
    ]);
    expect(documents?.defaultState.explorer.aiIndexText).toContain("document_filters:");
  });

  it("prefers saved packet groups over heuristic document grouping", () => {
    const template = buildBfnSamplePortalTemplate();
    const dataPack = buildBfnSamplePortalDataPack();
    dataPack.documents.resources.unshift({
      label: "Customer brief",
      description: "Neutral label that should follow the saved group.",
      href: "https://example.com/customer-brief.pdf",
      kind: "document",
      portalGroup: "pilot_results",
      contentOrigin: "upload",
      contentType: "application/pdf",
    });
    const presentation = buildBfnSamplePortalPresentation(template, dataPack);
    const model = buildBfnPortfolioRenderModel({
      dataPack,
      presentation,
      latestChanges: [],
    });

    const documents = model.widgets.find((widget) => widget.id === "documents");
    expect(documents?.defaultState.explorer.groups.map((group) => ({
      label: group.label,
      items: group.items.map((item) => item.label),
    }))).toEqual([
      {
        label: "Pitch & investor",
        items: ["Investor deck", "One-pager"],
      },
      {
        label: "Pilot results",
        items: ["Customer brief"],
      },
    ]);
  });
});
