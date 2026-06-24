/**
 * Document generation primitives. PR 27.
 *
 * The provider abstraction lets us swap Puppeteer for an alternate engine
 * (pdf-lib, react-pdf, an external service) without touching any caller.
 */

export type DocumentFormat = "pdf";

export type DocumentGenerationProvider = "puppeteer" | "claude" | "manus";

export type DocumentSubject = {
  kind: string;
  id: string;
};

export type DocumentBundleFile = {
  path: string;
  contentType: string;
  bytes: Uint8Array;
  contentHash: string;
  byteSize: number;
};

export type DocumentBundle = {
  files: readonly DocumentBundleFile[];
};

export type DocumentEngineBrief = {
  provider: DocumentGenerationProvider;
  label: string;
};

export type DocumentTemplateContext = {
  tenantId: string;
  subject: DocumentSubject;
  templateId: string;
  templateVersion: string;
  provider: DocumentGenerationProvider;
};

export type DocumentTemplate<P> = {
  id: string;
  version: string;
  /** Returns HTML to be rendered to PDF. */
  render?: (payload: P) => string;
  bundle?: (
    payload: P,
    context: DocumentTemplateContext,
  ) => DocumentBundle | Promise<DocumentBundle>;
  defaultProvider?: DocumentGenerationProvider;
};

export type GenerateDocumentArgs<P> = {
  tenantId: string;
  template: DocumentTemplate<P>;
  payload: P;
  subject: DocumentSubject;
  triggeredBy?: string | null;
  provider?: DocumentGenerationProvider | null;
  metadata?: Record<string, unknown>;
};

export type GeneratedDocumentRecord = {
  id: string;
  tenantId: string;
  templateId: string;
  templateVersion: string;
  subjectKind: string;
  subjectId: string;
  storagePath: string;
  storageBucket: string;
  contentHash: string;
  byteSize: number;
  format: DocumentFormat;
  generatedAt: string;
  payloadSnapshot: Record<string, unknown>;
  metadata: Record<string, unknown>;
};

export type GenerationRunRecord = {
  id: string;
  tenantId: string;
  templateId: string;
  templateVersion: string;
  subjectKind: string;
  subjectId: string;
  status: "queued" | "in_progress" | "success" | "failed";
  documentId: string | null;
  triggeredAt: string;
  startedAt: string | null;
  completedAt: string | null;
  durationMs: number | null;
  errorMessage: string | null;
  provider: string;
};

export type DocumentBinary = {
  bytes: Uint8Array;
  contentHash: string;
  byteSize: number;
};

export type DocumentEngine = {
  brief?: DocumentEngineBrief;
  render?: (
    html: string,
    context: DocumentTemplateContext,
  ) => Promise<DocumentBinary>;
  bundle?: (
    bundle: DocumentBundle,
    context: DocumentTemplateContext,
  ) => Promise<DocumentBinary>;
};

/** Engine that turns HTML into a PDF binary. */
export type PdfEngine = Pick<DocumentEngine, "render">;

/** Storage layer for the generated PDF binary. */
export type DocumentStorage = {
  upload: (args: {
    tenantId: string;
    templateId: string;
    binary: DocumentBinary;
  }) => Promise<{ bucket: string; path: string }>;
  signedUrl: (args: { bucket: string; path: string; expiresInSeconds?: number }) => Promise<string>;
};
