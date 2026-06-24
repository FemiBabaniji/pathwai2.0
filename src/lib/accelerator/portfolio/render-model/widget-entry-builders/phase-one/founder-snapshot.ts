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

export function buildFounderSnapshotEntry(args: {
  dataPack: AcceleratorDataPack;
  presentation: AcceleratorPresentation;
  portfolioState?: PortfolioStoredState | null;
}): FounderSnapshotRenderEntry {
  const definition = getPortfolioWidgetDefinition("founder_snapshot");
  const state = buildPortfolioDomainState({
    dataPack: args.dataPack,
    presentation: args.presentation,
    storedState: args.portfolioState,
  });
  const previewRows: PortfolioLabeledValue[] = [
    {
      label: "Bio",
      value: compactCopy(state.snapshot.bio.value, 72) || "No founder bio yet.",
      sourceLabel: sourceLabel(state.snapshot.bio),
    },
    {
      label: "Strengths",
      value: compactCopy(state.snapshot.strengths.value.join(", "), 72) || "No strengths published yet.",
      sourceLabel: sourceLabel(state.snapshot.strengths),
    },
    {
      label: "Growth",
      value: compactCopy(state.snapshot.growthAreas.value.join(", "), 72) || "No growth edges published yet.",
      sourceLabel: sourceLabel(state.snapshot.growthAreas),
    },
  ];
  const quality = buildFounderSnapshotQuality({
    bio: state.snapshot.bio.value,
    strengths: state.snapshot.strengths.value,
    growthAreas: state.snapshot.growthAreas.value,
    sources: {
      bio: state.snapshot.bio,
      strengths: state.snapshot.strengths,
      growthAreas: state.snapshot.growthAreas,
    },
  });

  return {
    id: "founder_snapshot",
    slot: "main_left",
    order: getPortfolioLayoutOrder("founder_snapshot"),
    defaultState: {
      eyebrow: definition.surfaces.default.title,
      title: "Founder snapshot",
      summary: compactCopy(state.snapshot.bio.value, 110)
        || compactCopy(state.snapshot.strengths.value.join(", "), 110)
        || "Background, strengths, and founder-development context.",
      summarySourceLabel: state.snapshot.bio.value
        ? sourceLabel(state.snapshot.bio)
        : state.snapshot.strengths.value.length > 0
          ? sourceLabel(state.snapshot.strengths)
          : null,
      previewRows: previewRows.slice(0, 2),
      completenessLabel: quality.completenessLabel,
      quality,
    },
    dropdownState: {
      eyebrow: definition.surfaces.dropdown.title,
      title: "Founder snapshot overview",
      detailRows: previewRows,
      prompt: buildPortfolioDropdownPrompt({
        quality,
        fallbackPrompt: "Glanceable summary up front, richer context here, and editing plus provenance in the drilldown.",
      }),
      quality,
    },
    drilldownState: {
      eyebrow: definition.surfaces.drilldown.title,
      title: "Founder snapshot detail",
      summary: compactCopy(state.snapshot.bio.value, 140) || "Founder context and development signals.",
      sections: [
        {
          label: "Biography",
          values: [state.snapshot.bio.value || "No founder bio yet."],
          sourceLabel: sourceLabel(state.snapshot.bio),
        },
        {
          label: "Strengths",
          values: state.snapshot.strengths.value.length > 0 ? state.snapshot.strengths.value : ["No strengths published yet."],
          sourceLabel: sourceLabel(state.snapshot.strengths),
        },
        {
          label: "Growth areas",
          values: state.snapshot.growthAreas.value.length > 0 ? state.snapshot.growthAreas.value : ["No growth areas published yet."],
          sourceLabel: sourceLabel(state.snapshot.growthAreas),
        },
      ],
      editingNotes: [
        "Founder edits write back through the shared portfolio mutation helper before the controller event is recorded.",
        `Editable paths: ${definition.controllerEditablePaths.join(", ")}`,
      ],
      provenanceNotes: [
        `snapshot.bio -> ${sourceLabel(state.snapshot.bio)}`,
        `snapshot.strengths -> ${sourceLabel(state.snapshot.strengths)}`,
        `snapshot.growthAreas -> ${sourceLabel(state.snapshot.growthAreas)}`,
      ],
      quality,
    },
  };
}
