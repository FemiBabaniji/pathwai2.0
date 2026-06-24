import { extractPdfText } from "@/lib/ingest/extract";

export const INLINE_FOUNDER_DOCUMENT_UPLOAD_MAX_BYTES = 1024 * 1024;
export const INLINE_FOUNDER_DOCUMENT_UPLOAD_MAX_PAGES = 30;
export const INLINE_FOUNDER_DOCUMENT_UPLOAD_BUDGET_MS = 7_000;

type InlineResolvedPdfContextSource = {
  fileRef: string;
  kind: "pdf";
  contentType: string | null;
  title: string | null;
  extractedText: string;
};

export type InlineFounderDocumentProbeResult =
  | {
      status: "ready";
      pageCount: number;
      resolvedSource: InlineResolvedPdfContextSource;
    }
  | {
      status: "timed_out" | "too_many_pages" | "empty" | "unavailable";
      pageCount: number | null;
      resolvedSource: null;
    };

function normalizeExtractedText(value: string) {
  return value
    .replace(/\r/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function withTimeout<T>(operation: Promise<T>, timeoutMs: number): Promise<T | null> {
  return new Promise((resolve, reject) => {
    const timeoutHandle = setTimeout(() => {
      resolve(null);
    }, timeoutMs);

    operation.then(
      (value) => {
        clearTimeout(timeoutHandle);
        resolve(value);
      },
      (error) => {
        clearTimeout(timeoutHandle);
        reject(error);
      },
    );
  });
}

export function looksLikePdf(args: {
  fileName: string;
  mimeType?: string | null;
}) {
  const normalizedMimeType = (args.mimeType ?? "").toLowerCase();
  const normalizedFileName = args.fileName.toLowerCase();
  return normalizedMimeType.includes("pdf") || normalizedFileName.endsWith(".pdf");
}

export function shouldInlineFounderDocumentProcessing(args: {
  saveToDocuments: boolean;
  fileSize: number;
  fileName: string;
  mimeType?: string | null;
}) {
  return args.saveToDocuments
    && Number.isFinite(args.fileSize)
    && args.fileSize > 0
    && args.fileSize < INLINE_FOUNDER_DOCUMENT_UPLOAD_MAX_BYTES
    && looksLikePdf({
      fileName: args.fileName,
      mimeType: args.mimeType,
    });
}

export async function resolveInlineFounderPdfContextSource(args: {
  fileBuffer: ArrayBuffer | null;
  fileRef: string;
  fileName: string;
  contentType?: string | null;
  maxPages?: number;
  timeoutMs?: number;
}) : Promise<InlineFounderDocumentProbeResult> {
  if (!args.fileBuffer) {
    return {
      status: "unavailable",
      pageCount: null,
      resolvedSource: null,
    };
  }

  const extraction = await withTimeout(
    extractPdfText(args.fileBuffer),
    args.timeoutMs ?? INLINE_FOUNDER_DOCUMENT_UPLOAD_BUDGET_MS,
  );

  if (!extraction) {
    return {
      status: "timed_out",
      pageCount: null,
      resolvedSource: null,
    };
  }

  if ((extraction.pageCount ?? 0) > (args.maxPages ?? INLINE_FOUNDER_DOCUMENT_UPLOAD_MAX_PAGES)) {
    return {
      status: "too_many_pages",
      pageCount: extraction.pageCount ?? null,
      resolvedSource: null,
    };
  }

  const extractedText = normalizeExtractedText(extraction.text).slice(0, 12_000);
  if (!extractedText) {
    return {
      status: "empty",
      pageCount: extraction.pageCount ?? null,
      resolvedSource: null,
    };
  }

  return {
    status: "ready",
    pageCount: extraction.pageCount ?? 1,
    resolvedSource: {
      fileRef: args.fileRef,
      kind: "pdf",
      contentType: args.contentType ?? null,
      title: args.fileName,
      extractedText,
    },
  };
}
