import type { FounderDocumentClassification } from "@/lib/accelerator/founder-document-classification";
import type {
  DocumentsExplorerItem,
  DocumentsRenderEntry,
} from "@/lib/accelerator/portfolio/render-model";

export type InlineDocumentItem = DocumentsRenderEntry["defaultState"]["items"][number];

export function isDocumentLikeHref(href: string | null | undefined) {
  const lowered = (href ?? "").toLowerCase();
  return lowered.endsWith(".pdf")
    || lowered.endsWith(".doc")
    || lowered.endsWith(".docx")
    || lowered.endsWith(".ppt")
    || lowered.endsWith(".pptx")
    || lowered.endsWith(".xls")
    || lowered.endsWith(".xlsx");
}

export function buildUploadedDocumentItem(args: {
  fileRef: string;
  fileName: string;
  thumbnailUrl: string | null;
  contentType: string | null;
  savedBucket: "deck" | "documents";
  documentClassification: FounderDocumentClassification | null;
  documentClassificationLabel: string | null;
}) {
  return {
    label: args.fileName,
    description: args.documentClassificationLabel === "Pitch deck" ? "Founder upload" : "",
    href: args.fileRef,
    thumbnailUrl: args.thumbnailUrl,
    kind: args.savedBucket === "deck" ? "deck" : "document",
    contentOrigin: "upload",
    contentType: args.contentType,
    ...(args.documentClassification ? { documentClassification: args.documentClassification } : {}),
  } satisfies InlineDocumentItem;
}

export function mergeUploadedDocumentItem(
  items: ReadonlyArray<InlineDocumentItem>,
  uploadedItem: InlineDocumentItem,
) {
  const normalizedHref = (uploadedItem.href ?? "").toLowerCase();
  const normalizedLabel = uploadedItem.label.toLowerCase();
  const next = items.filter((item) => {
    if (normalizedHref.length > 0 && (item.href ?? "").toLowerCase() === normalizedHref) {
      return false;
    }

    if (item.label.toLowerCase() === normalizedLabel) {
      return false;
    }

    if (uploadedItem.kind === "deck" && item.kind === "deck") {
      return false;
    }

    return true;
  });

  return uploadedItem.kind === "deck" ? [uploadedItem, ...next] : [...next, uploadedItem];
}

export function removeDocumentItem(items: ReadonlyArray<InlineDocumentItem>, fileRef: string) {
  const normalizedFileRef = fileRef.toLowerCase();
  return items.filter((item) => (item.href ?? "").toLowerCase() !== normalizedFileRef);
}

export function buildDisplayName(item: DocumentsExplorerItem) {
  const href = item.href?.trim();
  if (href) {
    try {
      const fileName = decodeURIComponent(new URL(href).pathname.split("/").pop() ?? "");
      if (fileName) return fileName;
    } catch {
      const fileName = decodeURIComponent(href.split("/").pop() ?? "");
      if (fileName) return fileName;
    }
  }

  return item.label;
}

function readInlineDocumentExtension(item: InlineDocumentItem) {
  const match = (item.href ?? "").toLowerCase().match(/\.([a-z0-9]+)(?:$|[?#])/i);
  return match?.[1] ?? null;
}

function isSpreadsheetLikeItem(item: InlineDocumentItem) {
  const normalizedContentType = (item.contentType ?? "").toLowerCase();
  const normalizedHref = (item.href ?? "").toLowerCase();
  const extension = readInlineDocumentExtension(item);

  return extension === "xls"
    || extension === "xlsx"
    || extension === "csv"
    || extension === "tsv"
    || normalizedContentType.includes("spreadsheet")
    || normalizedContentType.includes("excel")
    || normalizedContentType.includes("sheet")
    || normalizedContentType.includes("csv")
    || normalizedHref.includes("docs.google.com/spreadsheets")
    || normalizedHref.includes("airtable.com");
}

export function resolveInlineDocumentTypeLabel(item: InlineDocumentItem) {
  const normalizedContentType = (item.contentType ?? "").toLowerCase();
  const extension = readInlineDocumentExtension(item);

  if (extension === "pdf" || normalizedContentType.includes("pdf")) {
    return "PDF";
  }

  if (extension === "docx" || normalizedContentType.includes("wordprocessingml")) {
    return "DOCX";
  }

  if (extension === "doc" || normalizedContentType.includes("msword")) {
    return "DOC";
  }

  if (extension === "pptx" || normalizedContentType.includes("presentationml")) {
    return "PPTX";
  }

  if (extension === "ppt" || normalizedContentType.includes("powerpoint") || normalizedContentType.includes("ms-powerpoint")) {
    return "PPT";
  }

  if (isSpreadsheetLikeItem(item)) {
    return "Sheet";
  }

  if (item.kind === "deck") {
    return "Deck";
  }

  if (item.kind === "link") {
    return "Link";
  }

  return "Document";
}

export function readCompactMeta(item: DocumentsExplorerItem) {
  if (item.previewKind === "deck" && item.filterIds.includes("pdfs")) {
    return "Deck / PDF";
  }

  if (item.previewKind === "link") {
    return "External link";
  }

  return item.typeLabel;
}
