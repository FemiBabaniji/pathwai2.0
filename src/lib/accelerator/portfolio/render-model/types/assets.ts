import type { BfnPortfolioViewModel } from "@/components/accelerator/shell/bfn-view-model";
import type { PortfolioDetailSection, PortfolioLabeledValue, PortfolioRenderWidget, PortfolioWidgetQualitySummary } from "@/lib/accelerator/portfolio/schema";
import type { AcceleratorDocumentFilterCapabilityId, AcceleratorDocumentFilterDefinition } from "@/lib/accelerator/productization/document-filter-types";
import type { AcceleratorDocumentPortalGroup } from "@/lib/accelerator/document-metadata";

export type VentureWebsiteDefaultState = {
  eyebrow: string;
  title: string;
  summary: string;
  href: string | null;
  domain: string | null;
  headline: string;
  subheadline: string | null;
  meta: NonNullable<BfnPortfolioViewModel["assets"]["website"]>["meta"];
  completenessLabel: string;
  quality: PortfolioWidgetQualitySummary;
};

export type VentureWebsiteDropdownState = {
  eyebrow: string;
  title: string;
  detailRows: readonly PortfolioLabeledValue[];
  prompt: string;
  quality: PortfolioWidgetQualitySummary;
};

export type VentureWebsiteDrilldownState = {
  eyebrow: string;
  title: string;
  summary: string;
  sections: readonly PortfolioDetailSection[];
  editingNotes: readonly string[];
  provenanceNotes: readonly string[];
  href: string | null;
  quality: PortfolioWidgetQualitySummary;
};

export type DocumentsDefaultState = {
  eyebrow: string;
  title: string;
  summary: string;
  items: BfnPortfolioViewModel["assets"]["documents"];
  explorer: DocumentsExplorerModel;
  completenessLabel: string;
  quality: PortfolioWidgetQualitySummary;
};

export type DocumentsDropdownState = {
  eyebrow: string;
  title: string;
  detailRows: readonly PortfolioLabeledValue[];
  prompt: string;
  explorer: DocumentsExplorerModel;
  quality: PortfolioWidgetQualitySummary;
};

export type DocumentsDrilldownState = {
  eyebrow: string;
  title: string;
  summary: string;
  sections: readonly PortfolioDetailSection[];
  editingNotes: readonly string[];
  provenanceNotes: readonly string[];
  items: BfnPortfolioViewModel["assets"]["documents"];
  explorer: DocumentsExplorerModel;
  quality: PortfolioWidgetQualitySummary;
};

export type DocumentsExplorerFilterId = string;

export type DocumentsExplorerGroupId = AcceleratorDocumentPortalGroup;

export type DocumentsExplorerPreviewKind = "deck" | "pdf" | "doc" | "link";

export type DocumentsExplorerItem = BfnPortfolioViewModel["assets"]["documents"][number] & {
  id: string;
  extension: string | null;
  filterIds: readonly AcceleratorDocumentFilterCapabilityId[];
  groupId: DocumentsExplorerGroupId;
  previewKind: DocumentsExplorerPreviewKind;
  searchText: string;
  typeLabel: string;
};

export type DocumentsExplorerGroup = {
  id: DocumentsExplorerGroupId;
  label: string;
  count: number;
  items: readonly DocumentsExplorerItem[];
};

export type DocumentsExplorerFilterOption = AcceleratorDocumentFilterDefinition & {
  count: number;
};

export type DocumentsExplorerModel = {
  aiIndexText: string;
  compactSummaryRows: readonly PortfolioLabeledValue[];
  enabledFilterIds: readonly DocumentsExplorerFilterId[];
  filterOptions: readonly DocumentsExplorerFilterOption[];
  groups: readonly DocumentsExplorerGroup[];
  totalCount: number;
};

export type IntroVideoDefaultState = {
  eyebrow: string;
  title: string;
  summary: string;
  href: string | null;
  embedUrl: string | null;
  providerLabel: string | null;
  previewLabel: string;
  description: string | null;
  completenessLabel: string;
  quality: PortfolioWidgetQualitySummary;
};

export type IntroVideoDropdownState = {
  eyebrow: string;
  title: string;
  detailRows: readonly PortfolioLabeledValue[];
  prompt: string;
  quality: PortfolioWidgetQualitySummary;
};

export type IntroVideoDrilldownState = {
  eyebrow: string;
  title: string;
  summary: string;
  sections: readonly PortfolioDetailSection[];
  editingNotes: readonly string[];
  provenanceNotes: readonly string[];
  href: string | null;
  embedUrl: string | null;
  providerLabel: string | null;
  quality: PortfolioWidgetQualitySummary;
};

export type VentureWebsiteRenderEntry = PortfolioRenderWidget<
  VentureWebsiteDefaultState,
  VentureWebsiteDropdownState,
  VentureWebsiteDrilldownState
> & {
  id: "venture_website";
  slot: "main_left";
};

export type DocumentsRenderEntry = PortfolioRenderWidget<
  DocumentsDefaultState,
  DocumentsDropdownState,
  DocumentsDrilldownState
> & {
  id: "documents";
  slot: "main_right";
};

export type IntroVideoRenderEntry = PortfolioRenderWidget<
  IntroVideoDefaultState,
  IntroVideoDropdownState,
  IntroVideoDrilldownState
> & {
  id: "intro_video";
  slot: "main_right";
};
