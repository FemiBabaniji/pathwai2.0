import type { BfnPortfolioViewModel } from "@/components/accelerator/shell/bfn-view-model";
import type { PortfolioLabeledValue, PortfolioRenderModel } from "@/lib/accelerator/portfolio/schema";
import { BFN_PORTFOLIO_V2_LAYOUT_PRESET, getPortfolioWidgetDefinition } from "@/lib/accelerator/portfolio/widget-definitions";
import { buildPortfolioDropdownPrompt } from "@/lib/accelerator/portfolio/quality-signals";
import { getPortfolioLayoutOrder } from "@/lib/accelerator/portfolio/widget-layout";
import { compactCopy } from "../helpers";
import { buildFounderSnapshotQuality, buildOpenToQuality, buildVentureSummaryQuality } from "../quality/phase-one";
import type { PhaseOnePortfolioWidgetRenderEntry } from "../types";

export function buildFromLegacyViewModel(args: {
  viewModel: BfnPortfolioViewModel;
}) : PortfolioRenderModel<PhaseOnePortfolioWidgetRenderEntry> {
  const founderSnapshotDefinition = getPortfolioWidgetDefinition("founder_snapshot");
  const ventureDefinition = getPortfolioWidgetDefinition("venture_summary");
  const openToDefinition = getPortfolioWidgetDefinition("open_to");
  const openToPreviewRows: PortfolioLabeledValue[] = args.viewModel.openTo.length > 0
    ? args.viewModel.openTo.slice(0, 3).map((item) => ({
        label: item.title,
        value: compactCopy(item.body, 74) || "Open for aligned introductions.",
        sourceLabel: "Founder intake",
      }))
    : [{ label: "Status", value: "No networking signals are published yet.", sourceLabel: "Founder intake" }];
  const founderSnapshotQuality = buildFounderSnapshotQuality({
    bio: args.viewModel.snapshot.bio,
    strengths: args.viewModel.snapshot.strengths ? [args.viewModel.snapshot.strengths] : [],
    growthAreas: args.viewModel.snapshot.growingAreas ? [args.viewModel.snapshot.growingAreas] : [],
    sources: {
      bio: { source: "founder_intake", updatedAt: null },
      strengths: { source: "founder_intake", updatedAt: null },
      growthAreas: { source: "founder_intake", updatedAt: null },
    },
  });
  const ventureSummaryQuality = buildVentureSummaryQuality({
    oneLiner: args.viewModel.venture.pitch,
    hasDedicatedPitch: args.viewModel.venture.pitchSource === "startup_one_liner",
    industries: args.viewModel.venture.industry,
    businessModel: args.viewModel.venture.businessModel,
    stage: args.viewModel.metrics.find((metric) => metric.label.toLowerCase() === "stage")?.value ?? null,
    revenueStatus: args.viewModel.metrics.find((metric) => metric.label.toLowerCase() === "revenue")?.value ?? null,
    sources: {
      oneLiner: { source: "founder_intake", updatedAt: null },
      industries: { source: "founder_intake", updatedAt: null },
      businessModel: { source: "founder_intake", updatedAt: null },
      stage: { source: "founder_intake", updatedAt: null },
      revenueStatus: { source: "founder_intake", updatedAt: null },
    },
  });
  const openToQuality = buildOpenToQuality({
    openTo: args.viewModel.openTo.map((item) => item.title),
    supportAreas: args.viewModel.openTo.map((item) => item.title),
    supportQuestions: args.viewModel.openTo.map((item) => item.body).filter((value) => value.trim().length > 0),
    mentorExpertise: [],
    qualitiesSought: [],
    sources: {
      openTo: { source: "founder_intake", updatedAt: null },
      supportAreas: { source: "founder_intake", updatedAt: null },
      supportQuestions: { source: "founder_intake", updatedAt: null },
      mentorExpertise: { source: "founder_intake", updatedAt: null },
      qualitiesSought: { source: "founder_intake", updatedAt: null },
    },
  });

  return {
    layoutId: BFN_PORTFOLIO_V2_LAYOUT_PRESET.id,
    widgets: [
      {
        id: "founder_snapshot",
        slot: "main_left",
        order: getPortfolioLayoutOrder("founder_snapshot"),
        defaultState: {
          eyebrow: founderSnapshotDefinition.surfaces.default.title,
          title: "Founder snapshot",
          summary: compactCopy(args.viewModel.snapshot.bio, 110)
            || compactCopy(args.viewModel.snapshot.strengths, 110)
            || "Background, strengths, and founder-development context.",
          summarySourceLabel: "Founder intake",
          previewRows: [
            { label: "Bio", value: compactCopy(args.viewModel.snapshot.bio, 72) || "No founder bio yet.", sourceLabel: "Founder intake" },
            { label: "Strengths", value: compactCopy(args.viewModel.snapshot.strengths, 72) || "No strengths published yet.", sourceLabel: "Founder intake" },
          ],
          completenessLabel: founderSnapshotQuality.completenessLabel,
          quality: founderSnapshotQuality,
        },
        dropdownState: {
          eyebrow: founderSnapshotDefinition.surfaces.dropdown.title,
          title: "Founder snapshot overview",
          detailRows: [
            { label: "Bio", value: compactCopy(args.viewModel.snapshot.bio, 72) || "No founder bio yet.", sourceLabel: "Founder intake" },
            { label: "Strengths", value: compactCopy(args.viewModel.snapshot.strengths, 72) || "No strengths published yet.", sourceLabel: "Founder intake" },
            { label: "Growth", value: compactCopy(args.viewModel.snapshot.growingAreas, 72) || "No growth edges published yet.", sourceLabel: "Founder intake" },
          ],
          prompt: buildPortfolioDropdownPrompt({
            quality: founderSnapshotQuality,
            fallbackPrompt: "Glanceable summary up front, richer context here, and editing plus provenance in the drilldown.",
          }),
          quality: founderSnapshotQuality,
        },
        drilldownState: {
          eyebrow: founderSnapshotDefinition.surfaces.drilldown.title,
          title: "Founder snapshot detail",
          summary: compactCopy(args.viewModel.snapshot.bio, 140) || "Founder context and development signals.",
          sections: [
            { label: "Biography", values: [args.viewModel.snapshot.bio || "No founder bio yet."], sourceLabel: "Founder intake" },
            { label: "Strengths", values: args.viewModel.snapshot.strengths ? [args.viewModel.snapshot.strengths] : ["No strengths published yet."], sourceLabel: "Founder intake" },
            { label: "Growth areas", values: args.viewModel.snapshot.growingAreas ? [args.viewModel.snapshot.growingAreas] : ["No growth areas published yet."], sourceLabel: "Founder intake" },
          ],
          editingNotes: ["This legacy builder is kept only as a fallback for tests and transitional call sites."],
          provenanceNotes: ["Founder snapshot fields currently default to founder-intake provenance in the legacy builder."],
          quality: founderSnapshotQuality,
        },
      },
      {
        id: "venture_summary",
        slot: "main_right",
        order: getPortfolioLayoutOrder("venture_summary"),
        defaultState: {
          eyebrow: ventureDefinition.surfaces.default.title,
          title: args.viewModel.venture.name || "Venture summary",
          summary: compactCopy(args.viewModel.venture.pitch, 110) || "Startup positioning, industry tags, and business model.",
          summarySourceLabel: "Founder intake",
          previewRows: [
            { label: "Market", value: compactCopy(args.viewModel.venture.industry.join(", "), 72) || "No industries tagged yet.", sourceLabel: "Founder intake" },
            { label: "Business model", value: compactCopy(args.viewModel.venture.businessModel, 72) || "No business model shared yet.", sourceLabel: "Founder intake" },
            {
              label: "Current stage",
              value: compactCopy(args.viewModel.metrics.find((metric) => metric.label.toLowerCase() === "stage")?.value ?? null, 72) || "No stage shared yet.",
              sourceLabel: "Founder intake",
            },
          ],
          completenessLabel: ventureSummaryQuality.completenessLabel,
          quality: ventureSummaryQuality,
        },
        dropdownState: {
          eyebrow: ventureDefinition.surfaces.dropdown.title,
          title: "Venture summary overview",
          detailRows: [
            { label: "Pitch", value: compactCopy(args.viewModel.venture.pitch, 72) || "No venture pitch yet.", sourceLabel: "Founder intake" },
            { label: "Market", value: compactCopy(args.viewModel.venture.industry.join(", "), 72) || "No industries tagged yet.", sourceLabel: "Founder intake" },
            { label: "Business model", value: compactCopy(args.viewModel.venture.businessModel, 72) || "No business model shared yet.", sourceLabel: "Founder intake" },
            {
              label: "Current stage",
              value: compactCopy(args.viewModel.metrics.find((metric) => metric.label.toLowerCase() === "stage")?.value ?? null, 72) || "No stage shared yet.",
              sourceLabel: "Founder intake",
            },
          ],
          prompt: buildPortfolioDropdownPrompt({
            quality: ventureSummaryQuality,
            fallbackPrompt: "Supporting venture details live here while the default surface stays quick to scan.",
          }),
          quality: ventureSummaryQuality,
        },
        drilldownState: {
          eyebrow: ventureDefinition.surfaces.drilldown.title,
          title: "Venture summary detail",
          summary: compactCopy(args.viewModel.venture.pitch, 140) || "Core venture positioning and market context.",
          sections: [
            { label: "Startup name", values: [args.viewModel.venture.name || "No startup name yet."], sourceLabel: "Founder intake" },
            { label: "Pitch", values: [args.viewModel.venture.pitch || "No venture pitch yet."], sourceLabel: "Founder intake" },
            { label: "Industry", values: args.viewModel.venture.industry.length > 0 ? args.viewModel.venture.industry : ["No industries tagged yet."], sourceLabel: "Founder intake" },
            { label: "Business model", values: [args.viewModel.venture.businessModel || "No business model shared yet."], sourceLabel: "Founder intake" },
          ],
          editingNotes: ["This legacy builder is kept only as a fallback for tests and transitional call sites."],
          provenanceNotes: ["Venture summary fields currently default to founder-intake provenance in the legacy builder."],
          quality: ventureSummaryQuality,
        },
      },
      {
        id: "open_to",
        slot: "network",
        order: getPortfolioLayoutOrder("open_to"),
        defaultState: {
          eyebrow: openToDefinition.surfaces.default.title,
          title: "Open To",
          summary: args.viewModel.openTo.length > 0
            ? args.viewModel.openTo.slice(0, 2).map((item) => item.title).join(" / ")
            : "Networking intent has not been configured yet.",
          summarySourceLabel: "Founder intake",
          previewRows: openToPreviewRows.slice(0, 3),
          completenessLabel: openToQuality.completenessLabel,
          quality: openToQuality,
        },
        dropdownState: {
          eyebrow: openToDefinition.surfaces.dropdown.title,
          title: "Networking intent overview",
          detailRows: openToPreviewRows,
          prompt: buildPortfolioDropdownPrompt({
            quality: openToQuality,
            fallbackPrompt: "Dropdown expands the networking picture. Editing and full provenance stay in drilldown.",
          }),
          quality: openToQuality,
        },
        drilldownState: {
          eyebrow: openToDefinition.surfaces.drilldown.title,
          title: "Open To detail",
          summary: args.viewModel.openTo.length > 0
            ? args.viewModel.openTo.map((item) => item.title).join(" / ")
            : "Networking intent and support preferences.",
          sections: [
            {
              label: "Open To",
              values: args.viewModel.openTo.length > 0 ? args.viewModel.openTo.map((item) => item.title) : ["No open-to selections yet."],
              sourceLabel: "Founder intake",
            },
          ],
          editingNotes: ["This legacy builder is kept only as a fallback for tests and transitional call sites."],
          provenanceNotes: ["Open To fields currently default to founder-intake provenance in the legacy builder."],
          quality: openToQuality,
        },
      },
    ],
  };
}
