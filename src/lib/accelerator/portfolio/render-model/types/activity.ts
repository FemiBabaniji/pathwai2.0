import type { PortfolioDetailSection, PortfolioLabeledValue, PortfolioRenderWidget, PortfolioWidgetQualitySummary } from "@/lib/accelerator/portfolio/schema";

export type LatestActivityRenderItem = {
  summary: string;
  at: string | null;
  sourceLabel: string | null;
  widgetLabel: string | null;
};

export type LatestActivityDefaultState = {
  eyebrow: string;
  title: string;
  summary: string;
  items: readonly LatestActivityRenderItem[];
  quality: PortfolioWidgetQualitySummary;
};

export type LatestActivityDropdownState = {
  eyebrow: string;
  title: string;
  detailRows: readonly PortfolioLabeledValue[];
  prompt: string;
  quality: PortfolioWidgetQualitySummary;
};

export type LatestActivityDrilldownState = {
  eyebrow: string;
  title: string;
  summary: string;
  sections: readonly PortfolioDetailSection[];
  editingNotes: readonly string[];
  provenanceNotes: readonly string[];
  items: readonly LatestActivityRenderItem[];
  quality: PortfolioWidgetQualitySummary;
};

export type LatestActivityRenderEntry = PortfolioRenderWidget<
  LatestActivityDefaultState,
  LatestActivityDropdownState,
  LatestActivityDrilldownState
> & {
  id: "latest_activity";
  slot: "main_left";
};
