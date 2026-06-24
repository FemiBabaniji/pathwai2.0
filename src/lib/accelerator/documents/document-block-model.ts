import type {
  AcceleratorDocumentContentOrigin,
  AcceleratorDocumentPortalGroup,
} from "@/lib/accelerator/document-metadata";
import type { FounderDocumentClassification } from "@/lib/accelerator/founder-document-classification";
import type {
  DocumentsExplorerItem,
  DocumentsExplorerPreviewKind,
} from "@/lib/accelerator/portfolio/render-model";

export type DocumentBlockKind = "deck" | "document" | "link";

export type DocumentChunkingMode =
  | "pdf_pages"
  | "document_sections"
  | "spreadsheet_ranges"
  | "linked_capture"
  | "binary_attachment";

export type DocumentBlockSource = {
  id: string;
  label: string;
  description: string | null;
  href: string | null;
  kind: DocumentBlockKind;
  previewKind: DocumentsExplorerPreviewKind | null;
  extension: string | null;
  typeLabel: string | null;
  contentType: string | null;
  contentOrigin: AcceleratorDocumentContentOrigin | null;
  portalGroup: AcceleratorDocumentPortalGroup | null;
  documentClassification: FounderDocumentClassification | null;
};

export type DocumentBlockRecord = {
  id: string;
  title: string;
  caption: string | null;
  href: string | null;
  kind: DocumentBlockKind;
  previewKind: DocumentsExplorerPreviewKind | null;
  extension: string | null;
  typeLabel: string;
  contentType: string | null;
  contentOrigin: AcceleratorDocumentContentOrigin | null;
  contentOriginLabel: string;
  portalGroup: AcceleratorDocumentPortalGroup | null;
  portalGroupLabel: string | null;
  documentClassification: FounderDocumentClassification | null;
  chips: string[];
  ingestion: {
    mode: DocumentChunkingMode;
    label: string;
    summary: string;
  };
};

export function readDocumentBlockOriginLabel(
  origin: AcceleratorDocumentContentOrigin | null | undefined,
) {
  if (origin === "upload") return "Uploaded";
  if (origin === "external") return "Referenced";
  return "Attached";
}

export function readDocumentBlockPortalGroupLabel(
  group: AcceleratorDocumentPortalGroup | null | undefined,
) {
  switch (group) {
    case "pitch_investor":
      return "Pitch & investor";
    case "pilot_results":
      return "Pilot results";
    case "reference":
      return "Reference";
    default:
      return null;
  }
}

function readDocumentBlockExtension(source: DocumentBlockSource) {
  return source.extension?.toLowerCase()
    ?? (source.href ?? "").toLowerCase().match(/\.([a-z0-9]+)(?:$|[?#])/i)?.[1]
    ?? null;
}

export function buildDocumentBlockSourceFromExplorerItem(
  item: DocumentsExplorerItem,
): DocumentBlockSource {
  return {
    id: item.id,
    label: item.label,
    description: item.description ?? null,
    href: item.href ?? null,
    kind: item.kind,
    previewKind: item.previewKind,
    extension: item.extension ?? null,
    typeLabel: item.typeLabel ?? null,
    contentType: item.contentType ?? null,
    contentOrigin: item.contentOrigin ?? (item.kind === "link" ? "external" : null),
    portalGroup: item.portalGroup ?? null,
    documentClassification: item.documentClassification ?? null,
  };
}

export function resolveDocumentChunkingPlan(source: DocumentBlockSource) {
  const extension = readDocumentBlockExtension(source);
  const contentType = (source.contentType ?? "").toLowerCase();

  if (source.kind === "link" || source.previewKind === "link") {
    return {
      mode: "linked_capture" as const,
      label: "Linked capture",
      summary: "Capture the destination as a reference block with source-aware metadata and URL-level context.",
    };
  }

  if (source.previewKind === "pdf" || extension === "pdf" || contentType.includes("pdf")) {
    return {
      mode: "pdf_pages" as const,
      label: "Page-aware chunks",
      summary: "Chunk by page and reading order so packet metadata can anchor citations to specific document slices.",
    };
  }

  if (
    extension === "xls"
    || extension === "xlsx"
    || extension === "csv"
    || contentType.includes("sheet")
    || contentType.includes("excel")
  ) {
    return {
      mode: "spreadsheet_ranges" as const,
      label: "Range-aware chunks",
      summary: "Chunk by sheet or range so structured rows stay queryable without losing the parent document block.",
    };
  }

  if (
    extension === "doc"
    || extension === "docx"
    || extension === "ppt"
    || extension === "pptx"
    || source.previewKind === "doc"
  ) {
    return {
      mode: "document_sections" as const,
      label: "Section-aware chunks",
      summary: "Chunk by slide, heading, or section so narrative documents retain authored sequence and local context.",
    };
  }

  return {
    mode: "binary_attachment" as const,
    label: "Attachment chunks",
    summary: "Store the block with lightweight metadata now and defer richer chunking until a parser is available.",
  };
}

export function buildDocumentBlockRecord(source: DocumentBlockSource): DocumentBlockRecord {
  const contentOriginLabel = readDocumentBlockOriginLabel(source.contentOrigin);
  const portalGroupLabel = readDocumentBlockPortalGroupLabel(source.portalGroup);
  const typeLabel = source.typeLabel ?? "Document";

  return {
    id: source.id,
    title: source.label,
    caption: source.description,
    href: source.href,
    kind: source.kind,
    previewKind: source.previewKind,
    extension: source.extension,
    typeLabel,
    contentType: source.contentType,
    contentOrigin: source.contentOrigin,
    contentOriginLabel,
    portalGroup: source.portalGroup,
    portalGroupLabel,
    documentClassification: source.documentClassification,
    chips: [typeLabel, contentOriginLabel, portalGroupLabel].filter((value): value is string => Boolean(value)),
    ingestion: resolveDocumentChunkingPlan(source),
  };
}

export function buildDocumentBlockRecordFromExplorerItem(item: DocumentsExplorerItem) {
  return buildDocumentBlockRecord(buildDocumentBlockSourceFromExplorerItem(item));
}
