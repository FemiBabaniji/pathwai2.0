import type { AcceleratorDocumentContentOrigin } from "@/lib/accelerator/document-metadata";
import type { DocumentsRenderEntry } from "@/lib/accelerator/portfolio/render-model";

export type DocumentBlockItem = DocumentsRenderEntry["defaultState"]["items"][number];

export type EditableDocumentBlockInput = {
  id: string;
  label: string;
  description: string;
  href: string;
  kind: "deck" | "document" | "link";
  contentType?: string | null;
  contentOrigin?: AcceleratorDocumentContentOrigin | null;
};

export type UploadedDocumentAsset = {
  url: string;
  fileName: string;
  contentType: string;
};

export function readAcceptedDocumentFileTypes(args: {
  demoEnabled: boolean;
  canFounderUploads: boolean;
}) {
  if (args.demoEnabled) {
    return ".pdf,.doc,.docx,.ppt,.pptx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation";
  }

  if (args.canFounderUploads) {
    return ".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.csv,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv";
  }

  return ".pdf,application/pdf";
}

export function buildEditableDocumentInputs(items: ReadonlyArray<DocumentBlockItem>) {
  return items.map((item, index) => ({
    id: `${item.label}-${index}`,
    label: item.label,
    description: item.description ?? "",
    href: item.href ?? "",
    kind: item.kind === "deck" ? "deck" : item.kind === "link" ? "link" : "document",
    contentType: item.contentType ?? null,
    contentOrigin: item.contentOrigin ?? null,
  })) satisfies EditableDocumentBlockInput[];
}

export function mapEditableDocumentInputsToItems(items: ReadonlyArray<EditableDocumentBlockInput>) {
  return items.map((item) => ({
    label: item.label,
    description: item.description,
    href: item.href,
    kind: item.kind,
    contentOrigin: item.contentOrigin ?? null,
    contentType: item.contentType ?? null,
  })) satisfies DocumentBlockItem[];
}

export function buildReferenceLinkLabel(href: string) {
  try {
    const url = new URL(href);
    const host = url.hostname.replace(/^www\./i, "");
    const path = url.pathname.split("/").filter(Boolean)[0] ?? "";
    return path ? `${host} / ${decodeURIComponent(path)}` : host;
  } catch {
    return href.replace(/^https?:\/\//i, "").split("/")[0] || "Reference link";
  }
}

export function buildReferenceLinkInput(args: {
  href: string;
  existingCount: number;
}) {
  const normalizedHref = args.href.trim();
  return {
    id: `link-${Date.now()}-${args.existingCount}`,
    label: buildReferenceLinkLabel(normalizedHref),
    description: "",
    href: normalizedHref,
    kind: "link",
    contentOrigin: "external",
  } satisfies EditableDocumentBlockInput;
}

export function buildLocalPreviewItems(args: {
  files: readonly File[];
  existingCount: number;
  registerObjectUrl: (url: string) => void;
}) {
  return args.files
    .filter((file) => file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf"))
    .map((file, index) => {
      const objectUrl = URL.createObjectURL(file);
      args.registerObjectUrl(objectUrl);
      return {
        label: file.name.replace(/\.[^.]+$/, ""),
        description: "Local preview upload",
        href: objectUrl,
        kind: (args.existingCount === 0 && index === 0 ? "deck" : "document") as "deck" | "document",
        contentOrigin: "upload",
        contentType: file.type || "application/pdf",
      } satisfies DocumentBlockItem;
    });
}

export function appendUploadedAssetInputs(args: {
  currentInputs: ReadonlyArray<EditableDocumentBlockInput>;
  uploads: ReadonlyArray<UploadedDocumentAsset>;
}) {
  const hasDeck = args.currentInputs.some((item) => item.kind === "deck");
  return args.uploads.map((upload, index) => ({
    id: `${upload.fileName}-${Date.now()}-${index}`,
    label: upload.fileName.replace(/\.[^.]+$/, ""),
    description: "",
    href: upload.url,
    kind: (!hasDeck && args.currentInputs.length === 0 && index === 0 ? "deck" : "document") as "deck" | "document",
    contentOrigin: "upload" as const,
    contentType: upload.contentType,
  })) satisfies EditableDocumentBlockInput[];
}
