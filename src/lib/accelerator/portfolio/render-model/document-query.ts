import type { BfnPortfolioViewModel } from "@/components/accelerator/shell/bfn-view-model";
import type { PortfolioLabeledValue } from "@/lib/accelerator/portfolio/schema";
import type {
  AcceleratorDocumentFilterCapabilityId,
  AcceleratorDocumentFilterDefinition,
  AcceleratorDocumentsFilterSystem,
} from "@/lib/accelerator/productization/document-filter-types";
import { getDefaultAcceleratorDocumentFilterDefinition } from "@/lib/accelerator/productization/document-filter-types";
import { normalizeAcceleratorDocumentFilterCapabilityIds } from "@/lib/accelerator/productization/document-filter-system";
import { buildAcceleratorDocumentsFilterSystemAiIndex } from "@/lib/accelerator/productization/document-filter-ai-index";
import {
  resolveAcceleratorDocumentPortalGroup,
} from "@/lib/accelerator/document-metadata";
import { getFounderDocumentClassificationLabel } from "@/lib/accelerator/founder-document-classification";
import type {
  DocumentsExplorerFilterId,
  DocumentsExplorerFilterOption,
  DocumentsExplorerGroup,
  DocumentsExplorerGroupId,
  DocumentsExplorerItem,
  DocumentsExplorerModel,
  DocumentsExplorerPreviewKind,
} from "./types";

export const DOCUMENT_EXPLORER_GROUPS = [
  { id: "pitch_investor", label: "Pitch & investor" },
  { id: "pilot_results", label: "Pilot results" },
  { id: "reference", label: "Reference" },
] as const satisfies ReadonlyArray<{
  id: DocumentsExplorerGroupId;
  label: string;
}>;

export const DOCUMENT_EXPLORER_FILTERS = normalizeAcceleratorDocumentFilterCapabilityIds([
  "all",
  "decks",
  "pdfs",
  "docs",
  "links",
]).map((id) => getDefaultAcceleratorDocumentFilterDefinition(id)).filter(Boolean) as readonly AcceleratorDocumentFilterDefinition[];

export function readDocumentExtension(value: string | null | undefined) {
  const match = (value ?? "").toLowerCase().match(/\.([a-z0-9]+)(?:$|[?#])/i);
  return match?.[1] ?? null;
}

export function resolveDocumentPreviewKind(args: {
  extension: string | null;
  item: BfnPortfolioViewModel["assets"]["documents"][number];
}) : DocumentsExplorerPreviewKind {
  const normalizedContentType = (args.item.contentType ?? "").toLowerCase();

  if (args.item.kind === "deck" || args.item.documentClassification === "pitch_deck") {
    return "deck";
  }

  if (args.extension === "pdf" || normalizedContentType.includes("pdf")) {
    return "pdf";
  }

  if (args.extension === "doc"
    || args.extension === "docx"
    || args.extension === "ppt"
    || args.extension === "pptx"
    || args.extension === "xls"
    || args.extension === "xlsx"
    || args.extension === "csv"
    || normalizedContentType.includes("word")
    || normalizedContentType.includes("presentation")
    || normalizedContentType.includes("powerpoint")
    || normalizedContentType.includes("sheet")
    || normalizedContentType.includes("excel")) {
    return "doc";
  }

  if (args.item.kind === "link") {
    return "link";
  }

  return "doc";
}

export function resolveDocumentTypeLabel(args: {
  extension: string | null;
  item: BfnPortfolioViewModel["assets"]["documents"][number];
  previewKind: DocumentsExplorerPreviewKind;
}) {
  const normalizedContentType = (args.item.contentType ?? "").toLowerCase();

  if (args.item.documentClassification) {
    return getFounderDocumentClassificationLabel(args.item.documentClassification);
  }

  if (args.item.kind === "deck") {
    return "Pitch deck";
  }

  if (args.previewKind === "link") {
    return "Link";
  }

  if (args.extension === "pdf" || normalizedContentType.includes("pdf")) {
    return "PDF";
  }

  if (args.extension === "ppt" || args.extension === "pptx" || normalizedContentType.includes("presentation") || normalizedContentType.includes("powerpoint")) {
    return "Presentation";
  }

  if (args.extension === "xls" || args.extension === "xlsx" || args.extension === "csv" || normalizedContentType.includes("sheet") || normalizedContentType.includes("excel")) {
    return "Sheet";
  }

  if (args.extension === "doc" || args.extension === "docx" || args.extension === "txt" || normalizedContentType.includes("word") || normalizedContentType.includes("text")) {
    return "Document";
  }

  return "Document";
}

export function resolveDocumentFilterIds(args: {
  extension: string | null;
  item: BfnPortfolioViewModel["assets"]["documents"][number];
  previewKind: DocumentsExplorerPreviewKind;
}) {
  const filterIds = new Set<AcceleratorDocumentFilterCapabilityId>(["all"]);

  if (args.item.kind === "deck" || args.item.documentClassification === "pitch_deck") {
    filterIds.add("decks");
  }

  if (args.previewKind === "link") {
    filterIds.add("links");
  } else if (args.previewKind === "pdf" || args.item.kind === "deck") {
    filterIds.add("pdfs");
  } else {
    filterIds.add("docs");
  }

  return Array.from(filterIds);
}

export function buildDocumentsExplorerFilterSystem(args?: {
  enabledFilterIds?: ReadonlyArray<string>;
  filterSystem?: AcceleratorDocumentsFilterSystem | null;
}) : AcceleratorDocumentsFilterSystem {
  if (args?.filterSystem?.filters?.length) {
    return args.filterSystem;
  }

  const enabledFilterIds = normalizeAcceleratorDocumentFilterCapabilityIds(
    args?.enabledFilterIds ?? DOCUMENT_EXPLORER_FILTERS.map((filter) => filter.id),
  );

  return {
    filters: enabledFilterIds
      .map((id) => getDefaultAcceleratorDocumentFilterDefinition(id))
      .filter((filter): filter is AcceleratorDocumentFilterDefinition => filter !== null),
  };
}

export function matchesDocumentsExplorerFilter(
  item: DocumentsExplorerItem,
  filter: Pick<
    DocumentsExplorerFilterOption,
    | "id"
    | "matchAll"
    | "matchAnyOfCapabilityIds"
    | "previewKinds"
    | "documentClassifications"
    | "portalGroups"
    | "contentOrigins"
    | "extensions"
    | "kinds"
  >,
) {
  if (filter.matchAll || filter.id === "all") {
    return true;
  }

  if (
    filter.matchAnyOfCapabilityIds?.length
    && !filter.matchAnyOfCapabilityIds.some((capabilityId) => item.filterIds.includes(capabilityId))
  ) {
    return false;
  }

  if (
    filter.previewKinds?.length
    && !filter.previewKinds.includes(item.previewKind)
  ) {
    return false;
  }

  if (
    filter.documentClassifications?.length
    && (!item.documentClassification || !filter.documentClassifications.includes(item.documentClassification))
  ) {
    return false;
  }

  if (
    filter.portalGroups?.length
    && !filter.portalGroups.includes(item.groupId)
  ) {
    return false;
  }

  if (
    filter.contentOrigins?.length
    && (!item.contentOrigin || !filter.contentOrigins.includes(item.contentOrigin))
  ) {
    return false;
  }

  if (
    filter.extensions?.length
    && (!item.extension || !filter.extensions.includes(item.extension.toLowerCase()))
  ) {
    return false;
  }

  if (
    filter.kinds?.length
    && !filter.kinds.includes(item.kind)
  ) {
    return false;
  }

  return Boolean(
    filter.matchAnyOfCapabilityIds?.length
    || filter.previewKinds?.length
    || filter.documentClassifications?.length
    || filter.portalGroups?.length
    || filter.contentOrigins?.length
    || filter.extensions?.length
    || filter.kinds?.length,
  );
}

export function resolveDocumentGroupId(item: BfnPortfolioViewModel["assets"]["documents"][number]) : DocumentsExplorerGroupId {
  return resolveAcceleratorDocumentPortalGroup({
    label: item.label,
    description: item.description,
    href: item.href,
    kind: item.kind,
    documentClassification: item.documentClassification ?? null,
    portalGroup: item.portalGroup ?? null,
  });
}

export function buildDocumentsExplorerModelFromItems(
  items: ReadonlyArray<BfnPortfolioViewModel["assets"]["documents"][number]>,
  args?: {
    enabledFilterIds?: ReadonlyArray<string>;
    filterSystem?: AcceleratorDocumentsFilterSystem | null;
  },
) : DocumentsExplorerModel {
  const explorerItems = items.map((item, index) => {
    const extension = readDocumentExtension(item.href);
    const previewKind = resolveDocumentPreviewKind({ extension, item });
    const typeLabel = resolveDocumentTypeLabel({ extension, item, previewKind });
    const filterIds = resolveDocumentFilterIds({ extension, item, previewKind });

    return {
      ...item,
      id: `${item.label}:${item.href ?? "none"}:${index}`,
      extension,
      filterIds,
      groupId: resolveDocumentGroupId(item),
      previewKind,
      searchText: [
        item.label,
        item.description ?? "",
        item.href ?? "",
        typeLabel,
      ].join(" ").toLowerCase(),
      typeLabel,
    } satisfies DocumentsExplorerItem;
  });

  const filterSystem = buildDocumentsExplorerFilterSystem(args);
  const enabledFilterIds = filterSystem.filters.map((filter) => filter.id);

  const groups = DOCUMENT_EXPLORER_GROUPS
    .map((group) => {
      const groupItems = explorerItems.filter((item) => item.groupId === group.id);
      return {
        id: group.id,
        label: group.label,
        count: groupItems.length,
        items: groupItems,
      } satisfies DocumentsExplorerGroup;
    })
    .filter((group) => group.count > 0);

  const filterOptions = filterSystem.filters.map((filter) => ({
    ...filter,
    count: filter.matchAll || filter.id === "all"
      ? explorerItems.length
      : explorerItems.filter((item) => matchesDocumentsExplorerFilter(item, filter)).length,
  })) satisfies DocumentsExplorerFilterOption[];

  return {
    aiIndexText: buildAcceleratorDocumentsFilterSystemAiIndex(filterSystem),
    compactSummaryRows: groups.map((group) => ({
      label: group.label,
      value: `${group.count} ${group.count === 1 ? "file" : "files"}`,
    })),
    enabledFilterIds,
    filterOptions,
    groups,
    totalCount: explorerItems.length,
  };
}
