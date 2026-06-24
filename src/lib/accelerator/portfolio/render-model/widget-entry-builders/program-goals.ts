import type { AcceleratorDataPack, AcceleratorPresentation } from "@/lib/accelerator/packet/types";
import type { ResolvedAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/schema";
import type { AcceleratorDocumentsFilterSystem } from "@/lib/accelerator/productization/document-filter-types";
import type { BfnPortfolioViewModel } from "@/components/accelerator/shell/bfn-view-model";
import type { PortfolioLabeledValue } from "@/lib/accelerator/portfolio/schema";
import type { PortfolioStoredState } from "@/lib/accelerator/portfolio/provenance-types";
import { getPortfolioWidgetDefinition } from "@/lib/accelerator/portfolio/widget-definitions";
import { buildPortfolioDropdownPrompt } from "@/lib/accelerator/portfolio/quality-signals";
import { buildPortfolioDomainState } from "@/lib/accelerator/portfolio/reducer";
import { getPortfolioLayoutOrder } from "@/lib/accelerator/portfolio/widget-layout";
import { buildAcceleratorPortalHref } from "@/lib/accelerator/preview";
import { resolveAcceleratorFounderImageUrl } from "@/lib/accelerator/founder-image";
import { resolveAcceleratorDocumentsFilterSystemFromConfig } from "@/lib/accelerator/productization/document-filter-system";
import { compact, compactCopy, sourceLabel, initialsFromName, normalizeBfnSocialKind, buildFounderRoleLine, buildMetricRowsFromState, clampPercent, buildGoalRowsFromState, buildContactItemsFromState } from "../helpers";
import { buildDocumentsFromPacket, buildWebsiteAssetFromPacket, findIntroVideoResource, isVideoUrl, normalizeVideoProviderLabel, toEmbedVideoUrl } from "../asset-query";
import { buildDocumentsExplorerModelFromItems } from "../document-query";
import { buildLatestActivityItems } from "../latest-activity-query";
import { buildContactQuality, buildDocumentsQuality, buildFounderIdentityQuality, buildIntroVideoQuality, buildLatestActivityQuality, buildMetricStripQuality, buildProgramGoalsQuality, buildVentureWebsiteQuality } from "../quality/bfn";
import type { ContactRenderEntry, DocumentsExplorerFilterId, DocumentsRenderEntry, FounderIdentityRenderEntry, IntroVideoRenderEntry, LatestActivityRenderEntry, MetricStripRenderEntry, ProgramGoalsRenderEntry, VentureWebsiteRenderEntry } from "../types";

export function buildProgramGoalsEntry(args: {
  dataPack: AcceleratorDataPack;
  presentation: AcceleratorPresentation;
  portfolioState?: PortfolioStoredState | null;
}) : ProgramGoalsRenderEntry {
  const definition = getPortfolioWidgetDefinition("program_goals");
  const state = buildPortfolioDomainState({
    dataPack: args.dataPack,
    presentation: args.presentation,
    storedState: args.portfolioState,
  });
  const goals = buildGoalRowsFromState({
    goals: state.program.goals.value,
    milestones: state.program.milestones.value,
  });
  const detailRows: PortfolioLabeledValue[] = goals.length > 0
    ? goals.map((goal) => ({
        label: goal.label,
        value: goal.target,
        sourceLabel: sourceLabel(state.program.goals),
      }))
    : [{
        label: "Status",
        value: "Program goals and milestone targets have not been added yet.",
        sourceLabel: sourceLabel(state.program.goals),
      }];
  const quality = buildProgramGoalsQuality({
    goals,
  });

  return {
    id: "program_goals",
    slot: "main_right",
    order: getPortfolioLayoutOrder("program_goals"),
    defaultState: {
      eyebrow: definition.surfaces.default.title,
      title: "Program goals",
      summary: goals.length > 0
        ? goals[0]?.label ?? "Program goals"
        : "Program goals and milestone targets have not been added yet.",
      goals,
      completenessLabel: quality.completenessLabel,
      quality,
    },
    dropdownState: {
      eyebrow: definition.surfaces.dropdown.title,
      title: "Program goals overview",
      detailRows,
      prompt: buildPortfolioDropdownPrompt({
        quality,
        fallbackPrompt: "Goals stay shared portfolio content, not shell-only progress cards.",
      }),
      quality,
    },
    drilldownState: {
      eyebrow: definition.surfaces.drilldown.title,
      title: "Program goals detail",
      summary: goals.length > 0
        ? goals.map((goal) => goal.label).join(" / ")
        : "Program goals and milestone targets have not been added yet.",
      sections: [
        {
          label: "Goals",
          values: state.program.goals.value.length > 0 ? state.program.goals.value : ["No program goals yet."],
          sourceLabel: sourceLabel(state.program.goals),
        },
        {
          label: "Milestone targets",
          values: state.program.milestones.value.length > 0 ? state.program.milestones.value : ["No milestone targets yet."],
          sourceLabel: sourceLabel(state.program.milestones),
        },
      ],
      editingNotes: [
        "Program goals now use the same shared widget contract in the BFN shell and the packet runtime.",
        `Editable paths: ${definition.controllerEditablePaths.join(", ")}`,
      ],
      provenanceNotes: [
        `program.goals -> ${sourceLabel(state.program.goals)}`,
        `program.milestones -> ${sourceLabel(state.program.milestones)}`,
      ],
      quality,
    },
  };
}
