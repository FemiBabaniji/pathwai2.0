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

export function buildOpenToEntry(args: {
  dataPack: AcceleratorDataPack;
  presentation: AcceleratorPresentation;
  portfolioState?: PortfolioStoredState | null;
}): OpenToRenderEntry {
  const definition = getPortfolioWidgetDefinition("open_to");
  const state = buildPortfolioDomainState({
    dataPack: args.dataPack,
    presentation: args.presentation,
    storedState: args.portfolioState,
  });
  const openToItems = buildPhaseOneOpenToItems(state);
  const previewRows: PortfolioLabeledValue[] = openToItems.length > 0
    ? openToItems.slice(0, 3).map((item) => ({
        label: item.title,
        value: compactCopy(item.body, 74) || "Open for aligned introductions.",
        sourceLabel: formatPortfolioSourceLabel(item.sourceLabel),
      }))
    : [{
        label: "Status",
        value: "No networking signals are published yet.",
        sourceLabel: sourceLabel(state.networkIntent.openTo),
      }];
  const quality = buildOpenToQuality({
    openTo: state.networkIntent.openTo.value,
    supportAreas: state.networkIntent.supportAreas.value,
    supportQuestions: state.networkIntent.supportQuestions.value,
    mentorExpertise: state.networkIntent.mentorExpertise.value,
    qualitiesSought: state.networkIntent.qualitiesSought.value,
    sources: {
      openTo: state.networkIntent.openTo,
      supportAreas: state.networkIntent.supportAreas,
      supportQuestions: state.networkIntent.supportQuestions,
      mentorExpertise: state.networkIntent.mentorExpertise,
      qualitiesSought: state.networkIntent.qualitiesSought,
    },
  });

  return {
    id: "open_to",
    slot: "network",
    order: getPortfolioLayoutOrder("open_to"),
    defaultState: {
      eyebrow: definition.surfaces.default.title,
      title: "Open To",
      summary: openToItems.length > 0
        ? openToItems.slice(0, 2).map((item) => item.title).join(" / ")
        : "Networking intent has not been configured yet.",
      summarySourceLabel: openToItems.length > 0
        ? formatPortfolioSourceLabel(openToItems[0]!.sourceLabel)
        : sourceLabel(state.networkIntent.openTo),
      previewRows: previewRows.slice(0, 3),
      completenessLabel: quality.completenessLabel,
      quality,
    },
    dropdownState: {
      eyebrow: definition.surfaces.dropdown.title,
      title: "Networking intent overview",
      detailRows: previewRows,
      prompt: buildPortfolioDropdownPrompt({
        quality,
        fallbackPrompt: "Dropdown expands the networking picture. Editing and full provenance stay in drilldown.",
      }),
      quality,
    },
    drilldownState: {
      eyebrow: definition.surfaces.drilldown.title,
      title: "Open To detail",
      summary: openToItems.length > 0
        ? openToItems.map((item) => item.title).join(" / ")
        : "Networking intent and support preferences.",
      sections: [
        {
          label: "Open To",
          values: state.networkIntent.openTo.value.length > 0 ? state.networkIntent.openTo.value : ["No open-to selections yet."],
          sourceLabel: sourceLabel(state.networkIntent.openTo),
        },
        {
          label: "Support areas",
          values: state.networkIntent.supportAreas.value.length > 0 ? state.networkIntent.supportAreas.value : ["No support areas published yet."],
          sourceLabel: sourceLabel(state.networkIntent.supportAreas),
        },
        {
          label: "Support questions",
          values: state.networkIntent.supportQuestions.value.length > 0 ? state.networkIntent.supportQuestions.value : ["No support questions published yet."],
          sourceLabel: sourceLabel(state.networkIntent.supportQuestions),
        },
        {
          label: "Mentor expertise",
          values: state.networkIntent.mentorExpertise.value.length > 0 ? state.networkIntent.mentorExpertise.value : ["No mentor expertise requests yet."],
          sourceLabel: sourceLabel(state.networkIntent.mentorExpertise),
        },
        {
          label: "Qualities sought",
          values: compact([
            ...state.networkIntent.qualitiesSought.value,
            state.networkIntent.qualitiesContext.value,
          ]).length > 0
            ? compact([
                ...state.networkIntent.qualitiesSought.value,
                state.networkIntent.qualitiesContext.value,
              ])
            : ["No qualities context published yet."],
          sourceLabel: sourceLabel(state.networkIntent.qualitiesSought),
        },
      ],
      editingNotes: [
        "Founder and operator edits both go through the same draft-to-data-pack mutation helper for this widget now.",
        `Editable paths: ${definition.controllerEditablePaths.join(", ")}`,
      ],
      provenanceNotes: [
        `networkIntent.openTo -> ${sourceLabel(state.networkIntent.openTo)}`,
        `networkIntent.supportAreas -> ${sourceLabel(state.networkIntent.supportAreas)}`,
        `networkIntent.supportQuestions -> ${sourceLabel(state.networkIntent.supportQuestions)}`,
        `networkIntent.mentorExpertise -> ${sourceLabel(state.networkIntent.mentorExpertise)}`,
      ],
      quality,
    },
  };
}
