import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PortfolioShell } from "@/components/accelerator/portfolio/PortfolioShell";
import { BFN_PORTFOLIO_WIDGET_COMPONENTS } from "@/components/accelerator/portfolio/widgets";
import {
  BFN_PORTFOLIO_V2_LAYOUT_PRESET,
  PORTFOLIO_WIDGET_DEFINITIONS,
  PHASE_ONE_WIDGET_DEFINITIONS,
  buildBfnPortfolioRenderModel,
  listPortfolioWidgetsByPhase,
} from "@/lib/accelerator/portfolio";
import {
  buildBfnSamplePortalDataPack,
  buildBfnSamplePortalPresentation,
  buildBfnSamplePortalTemplate,
} from "@/lib/accelerator/demo/bfn-sample-portal";

function buildPhaseOneFixture() {
  const template = buildBfnSamplePortalTemplate();
  const dataPack = buildBfnSamplePortalDataPack();
  const presentation = buildBfnSamplePortalPresentation(template, dataPack);

  return {
    template,
    dataPack,
    presentation,
    model: buildBfnPortfolioRenderModel({
      dataPack,
      presentation,
      latestChanges: ["Founder updated Venture summary."],
    }),
  };
}

describe("BFN portfolio widget system", () => {
  it("declares the shared widget registry and keeps controller adjunct surfaces out of it", () => {
    expect(PHASE_ONE_WIDGET_DEFINITIONS.map((definition) => definition.id)).toEqual([
      "founder_snapshot",
      "venture_summary",
      "open_to",
    ]);

    expect(listPortfolioWidgetsByPhase(1).map((definition) => definition.id)).toEqual([
      "founder_snapshot",
      "venture_summary",
      "open_to",
    ]);

    expect(listPortfolioWidgetsByPhase(2).map((definition) => definition.id).sort()).toEqual([
      "contact",
      "documents",
      "founder_identity",
      "intro_video",
      "latest_activity",
      "metric_strip",
      "program_goals",
      "venture_website",
    ].sort());

    expect(BFN_PORTFOLIO_V2_LAYOUT_PRESET.slots).toEqual([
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
    ]);

    for (const definition of PHASE_ONE_WIDGET_DEFINITIONS) {
      expect(definition.phase).toBe(1);
      expect(definition.supportsEditing).toBe(true);
      expect(definition.surfaces.default.purpose).toBe("glance");
      expect(definition.surfaces.dropdown.purpose).toBe("expand");
      expect(definition.surfaces.drilldown.purpose).toBe("detail");
    }

    expect("ai_connection_suggestions" in PORTFOLIO_WIDGET_DEFINITIONS).toBe(false);
  });

  it("keeps the React widget registry aligned with the shared portfolio definitions", () => {
    expect(Object.keys(BFN_PORTFOLIO_WIDGET_COMPONENTS).sort()).toEqual(
      Object.keys(PORTFOLIO_WIDGET_DEFINITIONS).sort(),
    );

    for (const widget of Object.values(BFN_PORTFOLIO_WIDGET_COMPONENTS)) {
      expect(Object.keys(widget.surfaces).sort()).toEqual([
        "default",
        "drilldown",
        "dropdown",
        "mobile",
      ]);
      expect(widget.surfaces.mobile).toBe(widget.surfaces.default);
    }

    expect(BFN_PORTFOLIO_WIDGET_COMPONENTS.founder_snapshot.workspace).toBeDefined();
    expect(BFN_PORTFOLIO_WIDGET_COMPONENTS.venture_summary.workspace).toBeDefined();
    expect(BFN_PORTFOLIO_WIDGET_COMPONENTS.documents.workspace).toBeDefined();
    expect(BFN_PORTFOLIO_WIDGET_COMPONENTS.contact.workspace).toBeUndefined();
  });

  it("builds a shared render model for the migrated BFN widget set", () => {
    const { model } = buildPhaseOneFixture();

    expect(model.layoutId).toBe(BFN_PORTFOLIO_V2_LAYOUT_PRESET.id);
    expect(model.widgets.map((widget) => ({
      id: widget.id,
      slot: widget.slot,
      order: widget.order,
    }))).toEqual([
      { id: "founder_identity", slot: "hero", order: 1 },
      { id: "metric_strip", slot: "metrics", order: 2 },
      { id: "founder_snapshot", slot: "main_left", order: 3 },
      { id: "venture_summary", slot: "main_right", order: 4 },
      { id: "program_goals", slot: "main_right", order: 5 },
      { id: "open_to", slot: "network", order: 6 },
      { id: "latest_activity", slot: "main_left", order: 7 },
      { id: "contact", slot: "footer", order: 8 },
      { id: "venture_website", slot: "main_left", order: 9 },
      { id: "documents", slot: "main_right", order: 10 },
      { id: "intro_video", slot: "main_right", order: 11 },
    ]);

    const founderIdentity = model.widgets.find((widget) => widget.id === "founder_identity");
    const founderSnapshot = model.widgets.find((widget) => widget.id === "founder_snapshot");
    const ventureSummary = model.widgets.find((widget) => widget.id === "venture_summary");
    const programGoals = model.widgets.find((widget) => widget.id === "program_goals");
    const openTo = model.widgets.find((widget) => widget.id === "open_to");
    const latestActivity = model.widgets.find((widget) => widget.id === "latest_activity");
    const contact = model.widgets.find((widget) => widget.id === "contact");

    expect(founderIdentity?.defaultState.founderName).toBe("Naomi Clarke");
    expect(founderIdentity?.defaultState.socials.length).toBeGreaterThan(0);
    expect(founderSnapshot?.defaultState.summary).toContain("Former nurse turned founder");
    expect(founderSnapshot?.dropdownState.detailRows).toHaveLength(3);
    expect(founderSnapshot?.drilldownState.sections[0]?.values[0]).toContain("Former nurse turned founder");
    expect(founderSnapshot?.drilldownState.sections[0]?.sourceLabel).toBe("Founder intake");

    expect(ventureSummary?.defaultState.title).toBe("Sora Health");
    expect(ventureSummary?.defaultState.summary).toContain("Culturally responsive period care");
    expect(ventureSummary?.drilldownState.sections[0]?.values).toContain("Sora Health");
    expect(ventureSummary?.drilldownState.sections[0]?.sourceLabel).toBe("Founder intake");

    expect(programGoals?.defaultState.goals.length).toBeGreaterThan(0);
    expect(openTo?.defaultState.summary).toContain("Co-founder / Investors");
    expect(openTo?.dropdownState.detailRows).toHaveLength(3);
    expect(openTo?.drilldownState.sections[0]?.values).toContain("Co-founder");
    expect(openTo?.drilldownState.sections[0]?.sourceLabel).toBe("Founder intake");

    expect(latestActivity?.defaultState.summary).toBe("Founder updated Venture summary.");
    expect(contact?.defaultState.items.map((item) => item.kind)).toEqual([
      "email",
      "phone",
      "schedule",
      "website",
    ]);
  });

  it("renders default, dropdown, and drilldown surfaces through the shared portfolio shell", () => {
    const { model } = buildPhaseOneFixture();

    const html = renderToStaticMarkup(
      createElement(PortfolioShell, {
        model,
        surfaceByWidget: {
          founder_identity: "dropdown",
          venture_summary: "drilldown",
          latest_activity: "default",
        },
      }),
    );

    expect(html).toContain("Founder identity overview");
    expect(html).toContain("Venture summary detail");
    expect(html).toContain("Latest activity");
    expect(html).toContain("Founder intake");
    expect(html).toContain("Public profiles");
    expect(html).toContain("dropdown");
    expect(html).toContain("drilldown");
    expect(html).toContain("default");
  });

  it("renders founder note submissions through the latest activity widget in venture workspace surfaces", () => {
    const template = buildBfnSamplePortalTemplate();
    const dataPack = buildBfnSamplePortalDataPack();
    const presentation = buildBfnSamplePortalPresentation(template, dataPack);
    const model = buildBfnPortfolioRenderModel({
      dataPack,
      presentation,
      portfolioState: {
        provenance: {},
        latestActivity: [
          {
            summary: "Founder shared note for Founder snapshot: Updated positioning for mentor intros.",
            at: "2026-05-11T14:00:00.000Z",
            source: "founder_portal_update",
            widgetId: "founder_snapshot",
          },
        ],
        contextSubmissions: [],
        proposals: [],
        matchFeedback: [],
        documentProcessing: {},
      },
    });
    const latestActivity = model.widgets.find((widget) => widget.id === "latest_activity");

    expect(latestActivity?.defaultState.summary).toBe(
      "Founder shared note for Founder snapshot: Updated positioning for mentor intros.",
    );
    expect(latestActivity?.defaultState.items[0]).toMatchObject({
      summary: "Founder shared note for Founder snapshot: Updated positioning for mentor intros.",
      sourceLabel: "Founder edit",
      widgetLabel: "founder_snapshot",
    });
    expect(latestActivity?.drilldownState.sections[0]).toMatchObject({
      sourceLabel: "Founder edit",
      values: ["Founder shared note for Founder snapshot: Updated positioning for mentor intros."],
    });
  });

  it("prefers chronological context ledger entries for the latest activity widget", () => {
    const template = buildBfnSamplePortalTemplate();
    const dataPack = buildBfnSamplePortalDataPack();
    const presentation = buildBfnSamplePortalPresentation(template, dataPack);
    dataPack.contextLedger = [
      {
        submissionId: "submission-older",
        proposalId: "proposal-older",
        createdAt: "2026-05-10T14:00:00.000Z",
        kind: "update",
        visibilityScope: "publishable_to_portal",
        proposalStatus: "confirmed",
        widgetLabel: "Venture summary",
        note: "Older ledger update from the founder.",
        fileRef: null,
        proposalSummary: "Older founder proposal summary.",
        proposedFields: ["Overview"],
      },
      {
        submissionId: "submission-newer",
        proposalId: "proposal-newer",
        createdAt: "2026-05-12T09:30:00.000Z",
        kind: "context",
        visibilityScope: "ai_only",
        proposalStatus: null,
        widgetLabel: "Founder snapshot",
        note: "Newest founder context from the ledger.",
        fileRef: null,
        proposalSummary: "Internal founder context captured.",
        proposedFields: ["Market"],
      },
    ];

    const model = buildBfnPortfolioRenderModel({
      dataPack,
      presentation,
      portfolioState: {
        provenance: {},
        latestActivity: [{
          summary: "Legacy controller activity should not win when the ledger is present.",
          at: "2026-05-13T08:00:00.000Z",
          source: "founder_portal_update",
          widgetId: "founder_snapshot",
        }],
        contextSubmissions: [],
        proposals: [],
        matchFeedback: [],
        documentProcessing: {},
      },
    });
    const latestActivity = model.widgets.find((widget) => widget.id === "latest_activity");

    expect(latestActivity?.defaultState.summary).toBe("Newest founder context from the ledger.");
    expect(latestActivity?.defaultState.items.map((item) => item.summary)).toEqual([
      "Newest founder context from the ledger.",
      "Older ledger update from the founder.",
    ]);
    expect(latestActivity?.defaultState.items[0]).toMatchObject({
      at: "2026-05-12T09:30:00.000Z",
      sourceLabel: "AI only · Saved",
      widgetLabel: "Founder snapshot",
    });
  });

  it("builds deterministic widget guidance for sparse founder profiles", () => {
    const template = buildBfnSamplePortalTemplate();
    const dataPack = buildBfnSamplePortalDataPack();
    dataPack.founder.bio = null;
    dataPack.networking.strengths = [];
    dataPack.networking.growthAreas = [];
    dataPack.startup.oneLiner = null;
    dataPack.startup.industries = [];
    dataPack.startup.businessModel = null;
    dataPack.networking.openTo = [];
    dataPack.networking.supportAreas = [];
    dataPack.networking.supportQuestions = [];
    dataPack.networking.mentorExpertise = [];
    dataPack.networking.qualitiesSought = [];
    dataPack.founder.email = null;
    dataPack.founder.phone = null;
    dataPack.startup.website = null;
    dataPack.startup.demoUrl = null;

    const presentation = buildBfnSamplePortalPresentation(template, dataPack);
    const model = buildBfnPortfolioRenderModel({
      dataPack,
      presentation,
      latestChanges: [],
    });

    const founderSnapshot = model.widgets.find((widget) => widget.id === "founder_snapshot");
    const ventureSummary = model.widgets.find((widget) => widget.id === "venture_summary");
    const openTo = model.widgets.find((widget) => widget.id === "open_to");
    const contact = model.widgets.find((widget) => widget.id === "contact");

    expect(founderSnapshot?.defaultState.quality.primaryGap).toMatchObject({
      severity: "high",
      dimension: "completeness",
      reason: "Your founder story is still too thin to anchor the profile.",
    });
    expect(founderSnapshot?.dropdownState.prompt).toContain("Add a short bio");
    expect(founderSnapshot?.drilldownState.quality.gapSignals.map((signal) => signal.severity)).toEqual([
      "high",
      "medium",
      "medium",
    ]);

    expect(ventureSummary?.defaultState.quality.primaryGap?.reason).toBe(
      "The venture still needs a crisp one-line pitch.",
    );
    expect(openTo?.defaultState.quality.primaryGap?.reason).toBe(
      "The profile does not yet say what connections you are open to.",
    );
    expect(contact?.defaultState.quality.primaryGap?.reason).toBe(
      "There is no direct contact path published yet.",
    );

    const html = renderToStaticMarkup(
      createElement(PortfolioShell, {
        model,
        surfaceByWidget: {
          founder_snapshot: "default",
          venture_summary: "dropdown",
          open_to: "drilldown",
        },
      }),
    );

    expect(model.widgets.find((widget) => widget.id === "founder_identity")?.defaultState.quality.confidenceLabel).toBe("High confidence");
    expect(model.widgets.find((widget) => widget.id === "founder_identity")?.defaultState.quality.freshnessLabel).toBe("Still based on intake");
    expect(html).toContain("The venture still needs a crisp one-line pitch.");
    expect(html).toContain("The profile does not yet say what connections you are open to.");
    expect(html).toContain("Guidance");
  });
});
