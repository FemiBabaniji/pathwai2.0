import type { BfnPortfolioViewModel } from "@/components/accelerator/shell/bfn-view-model";
import type { PortfolioDetailSection, PortfolioLabeledValue, PortfolioRenderWidget, PortfolioWidgetQualitySummary } from "@/lib/accelerator/portfolio/schema";

export type ProgramGoalsDefaultState = {
  eyebrow: string;
  title: string;
  summary: string;
  goals: BfnPortfolioViewModel["goals"];
  completenessLabel: string;
  quality: PortfolioWidgetQualitySummary;
};

export type ProgramGoalsDropdownState = {
  eyebrow: string;
  title: string;
  detailRows: readonly PortfolioLabeledValue[];
  prompt: string;
  quality: PortfolioWidgetQualitySummary;
};

export type ProgramGoalsDrilldownState = {
  eyebrow: string;
  title: string;
  summary: string;
  sections: readonly PortfolioDetailSection[];
  editingNotes: readonly string[];
  provenanceNotes: readonly string[];
  quality: PortfolioWidgetQualitySummary;
};

export type ContactDefaultState = {
  eyebrow: string;
  title: string;
  summary: string;
  items: BfnPortfolioViewModel["contact"];
  completenessLabel: string;
  quality: PortfolioWidgetQualitySummary;
};

export type ContactDropdownState = {
  eyebrow: string;
  title: string;
  detailRows: readonly PortfolioLabeledValue[];
  prompt: string;
  quality: PortfolioWidgetQualitySummary;
};

export type ContactDrilldownState = {
  eyebrow: string;
  title: string;
  summary: string;
  sections: readonly PortfolioDetailSection[];
  editingNotes: readonly string[];
  provenanceNotes: readonly string[];
  items: BfnPortfolioViewModel["contact"];
  quality: PortfolioWidgetQualitySummary;
};

export type ProgramGoalsRenderEntry = PortfolioRenderWidget<
  ProgramGoalsDefaultState,
  ProgramGoalsDropdownState,
  ProgramGoalsDrilldownState
> & {
  id: "program_goals";
  slot: "main_right";
};

export type ContactRenderEntry = PortfolioRenderWidget<
  ContactDefaultState,
  ContactDropdownState,
  ContactDrilldownState
> & {
  id: "contact";
  slot: "footer";
};
