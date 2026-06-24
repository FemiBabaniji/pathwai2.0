import type { BfnPortfolioViewModel } from "@/components/accelerator/shell/bfn-view-model";
import type { PortfolioLabeledValue } from "@/lib/accelerator/portfolio/schema";
import { getPortfolioWidgetDefinition } from "@/lib/accelerator/portfolio/widget-definitions";
import { buildPortfolioDropdownPrompt } from "@/lib/accelerator/portfolio/quality-signals";
import { getPortfolioLayoutOrder } from "@/lib/accelerator/portfolio/widget-layout";
import { resolveAcceleratorDocumentsFilterSystemFromConfig } from "@/lib/accelerator/productization/document-filter-system";
import { compact, compactCopy, clampPercent } from "../helpers";
import { buildProgramGoalsQuality } from "../quality/bfn";
import type { ProgramGoalsRenderEntry } from "../types";

export function buildProgramGoalsEntryFromViewModel(args: {
  viewModel: BfnPortfolioViewModel;
}) : ProgramGoalsRenderEntry {
  const definition = getPortfolioWidgetDefinition("program_goals");
  const goals = args.viewModel.goals;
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
      detailRows: goals.length > 0
        ? goals.map((goal) => ({
            label: goal.label,
            value: goal.target,
            sourceLabel: "Founder intake",
          }))
        : [{
            label: "Status",
            value: "Program goals and milestone targets have not been added yet.",
            sourceLabel: "Founder intake",
          }],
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
          values: goals.length > 0 ? goals.map((goal) => goal.label) : ["No program goals yet."],
          sourceLabel: "Founder intake",
        },
        {
          label: "Milestone targets",
          values: goals.length > 0 ? goals.map((goal) => goal.target) : ["No milestone targets yet."],
          sourceLabel: "Founder intake",
        },
      ],
      editingNotes: ["This legacy builder is kept only as a fallback for tests and transitional call sites."],
      provenanceNotes: ["Program-goal fields currently default to founder-intake provenance in the legacy builder."],
      quality,
    },
  };
}
