import type { AcceleratorDataPack, AcceleratorPresentation } from "@/lib/accelerator/packet/types";
import type { PortfolioLabeledValue } from "@/lib/accelerator/portfolio/schema";
import type { PortfolioStoredState } from "@/lib/accelerator/portfolio/provenance-types";
import { getPortfolioWidgetDefinition } from "@/lib/accelerator/portfolio/widget-definitions";
import { buildPortfolioDropdownPrompt } from "@/lib/accelerator/portfolio/quality-signals";
import { buildPhaseOneOpenToItems, buildPortfolioDomainState } from "@/lib/accelerator/portfolio/reducer";
import { formatPortfolioSourceLabel } from "@/lib/accelerator/portfolio/source-policy";
import { getPortfolioLayoutOrder } from "@/lib/accelerator/portfolio/widget-layout";
import { compact, compactCopy, sourceLabel } from "../../helpers";
import { buildFounderSnapshotQuality, buildOpenToQuality, buildVentureSummaryQuality } from "../../quality/phase-one";
import type { FounderSnapshotRenderEntry, OpenToRenderEntry, VentureSummaryRenderEntry } from "../../types";

export function buildVentureSummaryEntry(args: {
  dataPack: AcceleratorDataPack;
  presentation: AcceleratorPresentation;
  portfolioState?: PortfolioStoredState | null;
}): VentureSummaryRenderEntry {
  const definition = getPortfolioWidgetDefinition("venture_summary");
  const state = buildPortfolioDomainState({
    dataPack: args.dataPack,
    presentation: args.presentation,
    storedState: args.portfolioState,
  });
  const previewRows: PortfolioLabeledValue[] = [
    {
      label: "Market",
      value: compactCopy(state.venture.industries.value.join(", "), 72) || "No industries tagged yet.",
      sourceLabel: sourceLabel(state.venture.industries),
    },
    {
      label: "Business model",
      value: compactCopy(state.venture.businessModel.value, 72) || "No business model shared yet.",
      sourceLabel: sourceLabel(state.venture.businessModel),
    },
    {
      label: "Current stage",
      value: compactCopy(state.venture.stage.value, 72) || "No stage shared yet.",
      sourceLabel: sourceLabel(state.venture.stage),
    },
  ];
  const quality = buildVentureSummaryQuality({
    oneLiner: state.venture.oneLiner.value,
    hasDedicatedPitch: Boolean(args.dataPack.startup.oneLiner) || state.venture.oneLiner.source !== "founder_intake",
    industries: state.venture.industries.value,
    businessModel: state.venture.businessModel.value,
    stage: state.venture.stage.value,
    revenueStatus: state.venture.revenueStatus.value,
    sources: {
      oneLiner: state.venture.oneLiner,
      industries: state.venture.industries,
      businessModel: state.venture.businessModel,
      stage: state.venture.stage,
      revenueStatus: state.venture.revenueStatus,
    },
  });

  return {
    id: "venture_summary",
    slot: "main_right",
    order: getPortfolioLayoutOrder("venture_summary"),
    defaultState: {
      eyebrow: definition.surfaces.default.title,
      title: state.venture.startupName.value || "Venture summary",
      summary: compactCopy(state.venture.oneLiner.value, 110)
        || "Startup positioning, industry tags, and business model.",
      summarySourceLabel: state.venture.oneLiner.value ? sourceLabel(state.venture.oneLiner) : null,
      previewRows,
      completenessLabel: quality.completenessLabel,
      quality,
    },
    dropdownState: {
      eyebrow: definition.surfaces.dropdown.title,
      title: "Venture summary overview",
      detailRows: previewRows,
      prompt: buildPortfolioDropdownPrompt({
        quality,
        fallbackPrompt: "Supporting venture details live here while the default surface stays quick to scan.",
      }),
      quality,
    },
    drilldownState: {
      eyebrow: definition.surfaces.drilldown.title,
      title: "Venture summary detail",
      summary: compactCopy(state.venture.oneLiner.value, 140) || "Core venture positioning and market context.",
      sections: [
        {
          label: "Startup name",
          values: [state.venture.startupName.value || "No startup name yet."],
          sourceLabel: sourceLabel(state.venture.startupName),
        },
        {
          label: "Pitch",
          values: [state.venture.oneLiner.value || "No venture pitch yet."],
          sourceLabel: sourceLabel(state.venture.oneLiner),
        },
        {
          label: "Industry",
          values: state.venture.industries.value.length > 0 ? state.venture.industries.value : ["No industries tagged yet."],
          sourceLabel: sourceLabel(state.venture.industries),
        },
        {
          label: "Business model",
          values: [state.venture.businessModel.value || "No business model shared yet."],
          sourceLabel: sourceLabel(state.venture.businessModel),
        },
        {
          label: "Stage + revenue",
          values: compact([
            state.venture.stage.value ? `Stage: ${state.venture.stage.value}` : null,
            state.venture.revenueStatus.value ? `Revenue: ${state.venture.revenueStatus.value}` : null,
          ]),
          sourceLabel: sourceLabel(state.venture.stage),
          tone: "muted",
        },
      ],
      editingNotes: [
        "This widget now reads from canonical accelerator portfolio state instead of BFN-only JSX mapping.",
        `Editable paths: ${definition.controllerEditablePaths.join(", ")}`,
      ],
      provenanceNotes: [
        `venture.startupName -> ${sourceLabel(state.venture.startupName)}`,
        `venture.oneLiner -> ${sourceLabel(state.venture.oneLiner)}`,
        `venture.industries -> ${sourceLabel(state.venture.industries)}`,
        `venture.businessModel -> ${sourceLabel(state.venture.businessModel)}`,
      ],
      quality,
    },
  };
}
