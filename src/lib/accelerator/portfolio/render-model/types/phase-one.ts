import type { PortfolioDetailSection, PortfolioLabeledValue, PortfolioRenderWidget, PortfolioWidgetQualitySummary } from "@/lib/accelerator/portfolio/schema";

export type PhaseOneWidgetId = "founder_snapshot" | "venture_summary" | "open_to";

export type FounderSnapshotDefaultState = {
  eyebrow: string;
  title: string;
  summary: string;
  summarySourceLabel?: string | null;
  previewRows: readonly PortfolioLabeledValue[];
  completenessLabel: string;
  quality: PortfolioWidgetQualitySummary;
};

export type FounderSnapshotDropdownState = {
  eyebrow: string;
  title: string;
  detailRows: readonly PortfolioLabeledValue[];
  prompt: string;
  quality: PortfolioWidgetQualitySummary;
};

export type FounderSnapshotDrilldownState = {
  eyebrow: string;
  title: string;
  summary: string;
  sections: readonly PortfolioDetailSection[];
  editingNotes: readonly string[];
  provenanceNotes: readonly string[];
  quality: PortfolioWidgetQualitySummary;
};

export type VentureSummaryDefaultState = {
  eyebrow: string;
  title: string;
  summary: string;
  summarySourceLabel?: string | null;
  previewRows: readonly PortfolioLabeledValue[];
  completenessLabel: string;
  quality: PortfolioWidgetQualitySummary;
};

export type VentureSummaryDropdownState = {
  eyebrow: string;
  title: string;
  detailRows: readonly PortfolioLabeledValue[];
  prompt: string;
  quality: PortfolioWidgetQualitySummary;
};

export type VentureSummaryDrilldownState = {
  eyebrow: string;
  title: string;
  summary: string;
  sections: readonly PortfolioDetailSection[];
  editingNotes: readonly string[];
  provenanceNotes: readonly string[];
  quality: PortfolioWidgetQualitySummary;
};

export type OpenToDefaultState = {
  eyebrow: string;
  title: string;
  summary: string;
  summarySourceLabel?: string | null;
  previewRows: readonly PortfolioLabeledValue[];
  completenessLabel: string;
  quality: PortfolioWidgetQualitySummary;
};

export type OpenToDropdownState = {
  eyebrow: string;
  title: string;
  detailRows: readonly PortfolioLabeledValue[];
  prompt: string;
  quality: PortfolioWidgetQualitySummary;
};

export type OpenToDrilldownState = {
  eyebrow: string;
  title: string;
  summary: string;
  sections: readonly PortfolioDetailSection[];
  editingNotes: readonly string[];
  provenanceNotes: readonly string[];
  quality: PortfolioWidgetQualitySummary;
};

export type FounderSnapshotRenderEntry = PortfolioRenderWidget<
  FounderSnapshotDefaultState,
  FounderSnapshotDropdownState,
  FounderSnapshotDrilldownState
> & {
  id: "founder_snapshot";
  slot: "main_left";
};

export type VentureSummaryRenderEntry = PortfolioRenderWidget<
  VentureSummaryDefaultState,
  VentureSummaryDropdownState,
  VentureSummaryDrilldownState
> & {
  id: "venture_summary";
  slot: "main_right";
};

export type OpenToRenderEntry = PortfolioRenderWidget<
  OpenToDefaultState,
  OpenToDropdownState,
  OpenToDrilldownState
> & {
  id: "open_to";
  slot: "network";
};

export type PhaseOnePortfolioWidgetRenderEntry =
  | FounderSnapshotRenderEntry
  | VentureSummaryRenderEntry
  | OpenToRenderEntry;
