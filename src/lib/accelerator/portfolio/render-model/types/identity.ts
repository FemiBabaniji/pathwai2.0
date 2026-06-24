import type { BfnPortfolioViewModel } from "@/components/accelerator/shell/bfn-view-model";
import type { PortfolioDetailSection, PortfolioLabeledValue, PortfolioRenderWidget, PortfolioWidgetQualitySummary } from "@/lib/accelerator/portfolio/schema";

export type FounderIdentityDefaultState = {
  eyebrow: string;
  title: string;
  founderName: string;
  founderTitle: string;
  startupName: string | null;
  location: string | null;
  cohort: string | null;
  summary: string | null;
  imageUrl: string | null;
  initials: string;
  identityGradientKey: string | null;
  tenantLogoUrl: string | null;
  socials: BfnPortfolioViewModel["founder"]["socials"];
  contactItems: BfnPortfolioViewModel["contact"];
  heroMetrics: ReadonlyArray<{
    label: string;
    value: string;
  }>;
  confidenceLabel: string;
  confidenceSummary: string;
  confidencePercent: number;
  completenessLabel: string;
  portalHref: string | null;
  quality: PortfolioWidgetQualitySummary;
};

export type FounderIdentityDropdownState = {
  eyebrow: string;
  title: string;
  detailRows: readonly PortfolioLabeledValue[];
  prompt: string;
  socials: BfnPortfolioViewModel["founder"]["socials"];
  quality: PortfolioWidgetQualitySummary;
};

export type FounderIdentityDrilldownState = {
  eyebrow: string;
  title: string;
  summary: string;
  sections: readonly PortfolioDetailSection[];
  editingNotes: readonly string[];
  provenanceNotes: readonly string[];
  imageUrl: string | null;
  initials: string;
  socials: BfnPortfolioViewModel["founder"]["socials"];
  quality: PortfolioWidgetQualitySummary;
};

export type MetricStripDefaultState = {
  eyebrow: string;
  title: string;
  metrics: BfnPortfolioViewModel["metrics"];
  completenessLabel: string;
  quality: PortfolioWidgetQualitySummary;
};

export type MetricStripDropdownState = {
  eyebrow: string;
  title: string;
  detailRows: readonly PortfolioLabeledValue[];
  prompt: string;
  quality: PortfolioWidgetQualitySummary;
};

export type MetricStripDrilldownState = {
  eyebrow: string;
  title: string;
  summary: string;
  sections: readonly PortfolioDetailSection[];
  editingNotes: readonly string[];
  provenanceNotes: readonly string[];
  quality: PortfolioWidgetQualitySummary;
};

export type FounderIdentityRenderEntry = PortfolioRenderWidget<
  FounderIdentityDefaultState,
  FounderIdentityDropdownState,
  FounderIdentityDrilldownState
> & {
  id: "founder_identity";
  slot: "hero";
};

export type MetricStripRenderEntry = PortfolioRenderWidget<
  MetricStripDefaultState,
  MetricStripDropdownState,
  MetricStripDrilldownState
> & {
  id: "metric_strip";
  slot: "metrics";
};
