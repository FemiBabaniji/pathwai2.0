import { createHash } from "node:crypto";
import {
  isAcceleratorDocumentContextBudgetExceededError,
  processAcceleratorDocumentContext,
} from "@/lib/accelerator/document-context";
import type { AcceleratorDocumentPortalGroup } from "@/lib/accelerator/document-metadata";
import type { classifyFounderDocument } from "@/lib/accelerator/founder-document-classification";
import { generateThumbnail } from "@/lib/ingest/extract";
import type { PortalServiceRoleDb } from "@/lib/portal/service-role-boundary";
import {
  INLINE_FOUNDER_DOCUMENT_UPLOAD_BUDGET_MS,
  looksLikePdf,
  resolveInlineFounderPdfContextSource,
  shouldInlineFounderDocumentProcessing,
} from "@/lib/public-runtime/shared/inline-founder-document-processing";

export function readString(value: FormDataEntryValue | null) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function readBoolean(value: FormDataEntryValue | null, fallback: boolean) {
  if (typeof value !== "string") return fallback;
  const normalized = value.trim().toLowerCase();
  if (normalized === "true") return true;
  if (normalized === "false") return false;
  return fallback;
}

export function buildFounderDocumentRequestDescription(formData: FormData) {
  const requestTitle = readString(formData.get("requestTitle"));
  const blockLabel = readString(formData.get("blockLabel"));
  const blockHelpText = readString(formData.get("blockHelpText"));
  const requestPrompt = blockLabel ?? blockHelpText;

  if (requestTitle && requestPrompt) {
    return `${requestTitle}: ${requestPrompt}`;
  }

  return requestPrompt ?? requestTitle;
}

export function isRequestScopedFounderDocumentUpload(formData: FormData) {
  return Boolean(
    readString(formData.get("requestId"))
    || readString(formData.get("questionnaireId"))
    || readString(formData.get("requestTitle"))
    || readString(formData.get("blockId"))
    || readString(formData.get("blockLabel")),
  );
}

export function hashFounderDocumentFile(fileBuffer: ArrayBuffer | null) {
  if (!fileBuffer) {
    return null;
  }

  return createHash("sha256").update(Buffer.from(fileBuffer)).digest("hex");
}

export function readDocumentContextSourceKind(value: unknown) {
  return value === "pdf" || value === "html" || value === "text" || value === "unsupported"
    ? value
    : null;
}

export async function uploadFounderDocumentThumbnail(args: {
  db: PortalServiceRoleDb;
  storagePath: string;
  fileBuffer: ArrayBuffer | null;
  fileName: string;
  mimeType?: string | null;
}) {
  if (!args.fileBuffer || !looksLikePdf({ fileName: args.fileName, mimeType: args.mimeType })) {
    return null;
  }

  try {
    const thumbnail = await generateThumbnail(args.fileBuffer);
    if (!thumbnail) return null;

    const thumbnailPath = `${args.storagePath}.thumbnail.png`;
    const { error } = await args.db.storage
      .from("engagement-files")
      .upload(thumbnailPath, thumbnail, {
        contentType: "image/png",
        cacheControl: "3600",
        upsert: true,
      });

    if (error) {
      console.error("[founder-document-upload] thumbnail upload error:", error);
      return null;
    }

    return thumbnailPath;
  } catch (error) {
    console.error("[founder-document-upload] thumbnail generation error:", error);
    return null;
  }
}

export async function attemptInlineFounderDocumentProcessing(args: {
  db: PortalServiceRoleDb;
  tenantId: string;
  portalId: string;
  fileRef: string;
  fileName: string;
  contentType?: string | null;
  contentHash?: string | null;
  fileBuffer: ArrayBuffer | null;
  saveToDocuments: boolean;
  fileSize: number;
  documentClassification: ReturnType<typeof classifyFounderDocument>;
  portalGroup: AcceleratorDocumentPortalGroup | null;
  uploadedAt: string;
  actorType: string;
}) {
  if (!shouldInlineFounderDocumentProcessing({
    saveToDocuments: args.saveToDocuments,
    fileSize: args.fileSize,
    fileName: args.fileName,
    mimeType: args.contentType,
  })) {
    return null;
  }

  const inlineStartedAt = Date.now();
  const inlineSource = await resolveInlineFounderPdfContextSource({
    fileBuffer: args.fileBuffer,
    fileRef: args.fileRef,
    fileName: args.fileName,
    contentType: args.contentType ?? null,
  }).catch((error) => {
    console.error("[founder-document-upload] inline document probe failed:", error);
    return null;
  });

  if (!inlineSource || inlineSource.status !== "ready") {
    return null;
  }

  const remainingBudgetMs = INLINE_FOUNDER_DOCUMENT_UPLOAD_BUDGET_MS - (Date.now() - inlineStartedAt);
  if (remainingBudgetMs <= 0) {
    return null;
  }

  try {
    return await processAcceleratorDocumentContext({
      db: args.db,
      tenantId: args.tenantId,
      portalId: args.portalId,
      fileRef: args.fileRef,
      label: args.fileName,
      contentType: args.contentType ?? null,
      contentHash: args.contentHash ?? null,
      documentClassification: args.documentClassification,
      portalGroup: args.portalGroup,
      contentOrigin: "upload",
      uploadedAt: args.uploadedAt,
      actorType: args.actorType,
      resolvedSource: inlineSource.resolvedSource,
      maxDurationMs: remainingBudgetMs,
    });
  } catch (error) {
    if (!isAcceleratorDocumentContextBudgetExceededError(error)) {
      console.error("[founder-document-upload] inline document context processing failed:", error);
    }
    return null;
  }
}
