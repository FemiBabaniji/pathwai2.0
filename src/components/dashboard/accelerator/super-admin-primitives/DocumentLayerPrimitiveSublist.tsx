"use client";

import { useRef, useState } from "react";
import { ChevronRight, FileText, UsersRound } from "lucide-react";
import {
  CompactDocumentQueue,
  DocumentLayerWorkbench,
  toUploadedDocuments,
  type DocumentLayerExtractionRunState,
  type DocumentLayerSchemaField,
  type UploadedDocument,
} from "@/components/dashboard/accelerator/super-admin-primitives/DocumentLayerWorkbench";
import { primitivesClassNames } from "@/components/dashboard/accelerator/super-admin-primitives/SuperAdminPrimitivesTokens";
import type {
  SuperAdminDocumentLayerData,
  SuperAdminDocumentLayerRecord,
} from "@/lib/accelerator/platform/super-admin-primitives";

type FocusedDocumentView = "members" | "surface";
type DocumentLayerSession = {
  extractionRun: DocumentLayerExtractionRunState | null;
  reviewing: boolean;
  saved: boolean;
  schemaError: string | null;
  splitting: boolean;
  uploadedDocuments: UploadedDocument[];
};

const EMPTY_SESSION: DocumentLayerSession = {
  extractionRun: null,
  reviewing: false,
  saved: false,
  schemaError: null,
  splitting: false,
  uploadedDocuments: [],
};

export function DocumentLayerPrimitiveSublist({
  data,
  defaultExpanded = false,
}: {
  data: SuperAdminDocumentLayerData;
  defaultExpanded?: boolean;
}) {
  const initialRecordId = data.records[0]?.recordId ?? null;
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [focusedView, setFocusedView] = useState<FocusedDocumentView>("members");
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [sessions, setSessions] = useState<Record<string, DocumentLayerSession>>({});
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const selectedRecord = findSelectedRecord(data.records, selectedRecordId);
  const activeRecordId = selectedRecord?.recordId ?? initialRecordId;
  const activeSession = activeRecordId ? sessions[activeRecordId] ?? buildSessionFromRecord(selectedRecord) : EMPTY_SESSION;

  function uploadDocuments(files: FileList | null) {
    if (!files || files.length === 0) return;
    const targetRecordId = activeRecordId ?? initialRecordId;
    if (!targetRecordId) return;
    const fileArray = Array.from(files);
    const optimisticDocuments = toUploadedDocuments(files).map((document) => ({
      ...document,
      status: "uploading",
    }));
    setSessions((current) => {
      const currentSession = current[targetRecordId] ?? buildSessionFromRecord(findSelectedRecord(data.records, targetRecordId));
      return {
        ...current,
        [targetRecordId]: {
          ...currentSession,
          saved: false,
          schemaError: null,
          splitting: false,
          uploadedDocuments: [...optimisticDocuments, ...currentSession.uploadedDocuments],
        },
      };
    });
    if (!selectedRecordId) setSelectedRecordId(targetRecordId);
    void Promise.all(fileArray.map((file, index) => uploadDocumentToDocumentLayer({
      data,
      file,
      optimisticDocumentId: optimisticDocuments[index]?.id ?? `${file.name}-${file.lastModified}`,
      recordId: targetRecordId,
      updateDocument: (documentId, patch) => {
        setSessions((current) => {
          const currentSession = current[targetRecordId] ?? buildSessionFromRecord(findSelectedRecord(data.records, targetRecordId));
          return {
            ...current,
            [targetRecordId]: {
              ...currentSession,
              uploadedDocuments: currentSession.uploadedDocuments.map((document) => (
                document.id === documentId ? { ...document, ...patch } : document
              )),
            },
          };
        });
      },
    })));
  }

  function updateActiveSession(patch: Partial<DocumentLayerSession>) {
    if (!activeRecordId) return;
    updateSessionForRecord(activeRecordId, patch);
  }

  function updateSessionForRecord(recordId: string, patch: Partial<DocumentLayerSession>) {
    setSessions((current) => {
      const currentSession = current[recordId] ?? buildSessionFromRecord(findSelectedRecord(data.records, recordId));
      return {
        ...current,
        [recordId]: {
          ...currentSession,
          ...patch,
        },
      };
    });
  }

  function markSchemaDirty() {
    updateActiveSession({ extractionRun: null, saved: false, schemaError: null });
  }

  async function saveExtractionSchema(fields: readonly DocumentLayerSchemaField[]) {
    if (!activeRecordId) return;
    updateActiveSession({ schemaError: null });
    try {
      const response = await fetch("/api/admin/accelerator/primitives/document-layer/schema", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantSlug: data.tenantSlug,
          recordId: activeRecordId,
          fields,
        }),
      });
      const payload = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) throw new Error(payload?.error ?? "Failed to save extraction schema.");
      updateActiveSession({ saved: true, schemaError: null });
    } catch (error) {
      updateActiveSession({
        saved: false,
        schemaError: error instanceof Error ? error.message : "Failed to save extraction schema.",
      });
    }
  }

  async function splitSelectedDocument(request: {
    document: UploadedDocument;
    fields: readonly DocumentLayerSchemaField[];
  }) {
    if (!activeRecordId || !request.document.documentAssetId) return;
    const targetRecordId = activeRecordId;
    updateActiveSession({ schemaError: null, splitting: true });
    try {
      const response = await fetch("/api/admin/accelerator/primitives/document-layer/split", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantSlug: data.tenantSlug,
          recordId: activeRecordId,
          documentAssetId: request.document.documentAssetId,
          fields: request.fields,
        }),
      });
      const payload = await response.json().catch(() => null) as {
        error?: string;
        run?: DocumentLayerExtractionRunState;
      } | null;
      if (!response.ok || !payload?.run) throw new Error(payload?.error ?? "Failed to start extraction run.");
      updateActiveSession({
        extractionRun: payload.run,
        saved: true,
        schemaError: null,
        splitting: false,
      });
      void pollExtractionRunStatus({
        data,
        recordId: targetRecordId,
        runId: payload.run.extractionRunId,
        updateRun: (run) => updateSessionForRecord(targetRecordId, { extractionRun: run }),
      });
    } catch (error) {
      updateActiveSession({
        schemaError: error instanceof Error ? error.message : "Failed to start extraction run.",
        splitting: false,
      });
    }
  }

  async function reviewExtractionRun(decision: "approved" | "rejected") {
    if (!activeRecordId || !activeSession.extractionRun?.extractionRunId) return;
    updateActiveSession({ reviewing: true, schemaError: null });
    try {
      const response = await fetch("/api/admin/accelerator/primitives/document-layer/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantSlug: data.tenantSlug,
          recordId: activeRecordId,
          extractionRunId: activeSession.extractionRun.extractionRunId,
          decision,
        }),
      });
      const payload = await response.json().catch(() => null) as {
        error?: string;
        run?: DocumentLayerExtractionRunState;
      } | null;
      if (!response.ok || !payload?.run) throw new Error(payload?.error ?? "Failed to save review decision.");
      updateActiveSession({
        extractionRun: payload.run,
        reviewing: false,
        schemaError: null,
      });
    } catch (error) {
      updateActiveSession({
        reviewing: false,
        schemaError: error instanceof Error ? error.message : "Failed to save review decision.",
      });
    }
  }

  if (defaultExpanded) {
    if (focusedView === "members") {
      return (
        <DocumentLayerMemberList
          records={data.records}
          onOpenSurface={(recordId) => {
            setSelectedRecordId(recordId);
            setFocusedView("surface");
          }}
        />
      );
    }
    return (
      <DocumentLayerWorkbench
        extractionRun={activeSession.extractionRun}
        fileInputRef={fileInputRef}
        onBackToMembers={() => setFocusedView("members")}
        onReview={(decision) => void reviewExtractionRun(decision)}
        onSave={(fields) => void saveExtractionSchema(fields)}
        onSchemaChange={markSchemaDirty}
        onSplit={(request) => void splitSelectedDocument(request)}
        onUpload={uploadDocuments}
        saved={activeSession.saved}
        schemaError={activeSession.schemaError}
        selectedRecord={selectedRecord}
        reviewing={activeSession.reviewing}
        splitting={activeSession.splitting}
        uploadedDocuments={activeSession.uploadedDocuments}
      />
    );
  }

  return (
    <CompactDocumentLayer
      expanded={expanded}
      records={data.records}
      selectedRecord={selectedRecord}
      setExpanded={setExpanded}
      setSelectedRecordId={setSelectedRecordId}
    />
  );
}

function buildSessionFromRecord(record: SuperAdminDocumentLayerRecord | null): DocumentLayerSession {
  if (!record) return EMPTY_SESSION;
  const latestRun = record.extractionRuns[0] ?? null;
  return {
    extractionRun: latestRun ? {
      completedAt: latestRun.completedAt,
      documentAssetId: latestRun.documentAssetId,
      error: latestRun.error,
      extractionRunId: latestRun.extractionRunId,
      failureClass: latestRun.failureClass,
      fields: latestRun.fields,
      idempotencyKey: latestRun.idempotencyKey,
      inputHash: latestRun.inputHash,
      reviewRequiredAt: latestRun.reviewRequiredAt,
      reviewedAt: latestRun.reviewedAt,
      reviewStatus: latestRun.reviewStatus,
      schemaVersion: latestRun.schemaVersion,
      sourceAssetRef: latestRun.sourceAssetRef,
      status: latestRun.status,
      updatedAt: latestRun.updatedAt,
    } : null,
    reviewing: false,
    saved: Boolean(record.extractionSchema),
    schemaError: null,
    splitting: false,
    uploadedDocuments: record.documents.map((document) => ({
      chunkCount: document.chunkCount,
      contentHash: document.contentHash,
      contextId: document.contextId,
      documentAssetId: document.documentAssetId,
      extension: inferExtension(document.fileName, document.mimeType ?? ""),
      fileRef: document.fileRef,
      id: document.documentAssetId,
      mimeType: document.mimeType ?? "",
      name: document.fileName,
      previewUrl: document.fileRef ?? document.processingFileRef,
      sizeLabel: formatSizeLabel(document.size),
      sourceEventId: document.sourceEventId,
      status: document.status,
      storagePath: document.storagePath,
      temporalWorkflowId: document.temporalWorkflowId,
      temporalWorkflowRunId: document.temporalWorkflowRunId,
    })),
  };
}

async function uploadDocumentToDocumentLayer(args: {
  data: SuperAdminDocumentLayerData;
  file: File;
  optimisticDocumentId: string;
  recordId: string;
  updateDocument: (documentId: string, patch: Partial<UploadedDocument>) => void;
}) {
  const formData = new FormData();
  formData.set("tenantSlug", args.data.tenantSlug ?? "");
  formData.set("recordId", args.recordId);
  formData.set("file", args.file);
  try {
    const response = await fetch("/api/admin/accelerator/primitives/document-layer/upload", {
      method: "POST",
      body: formData,
    });
    const payload = await response.json().catch(() => null) as { document?: Record<string, unknown>; error?: string } | null;
    if (!response.ok || !payload?.document) {
      throw new Error(payload?.error ?? "Document upload failed.");
    }
    const document = payload.document;
    const durableDocumentId = readString(document.documentAssetId);
    const patch = buildUploadedDocumentPatch(document, {
      fallbackFile: args.file,
      fallbackId: args.optimisticDocumentId,
    });
    args.updateDocument(args.optimisticDocumentId, patch);
    if (durableDocumentId && !isTerminalDocumentStatus(readString(document.status))) {
      void pollDocumentStatus({
        data: args.data,
        documentId: durableDocumentId,
        recordId: args.recordId,
        updateDocument: args.updateDocument,
      });
    }
  } catch (error) {
    args.updateDocument(args.optimisticDocumentId, {
      error: error instanceof Error ? error.message : "Document ingestion failed.",
      status: "error",
    });
  }
}

async function pollDocumentStatus(args: {
  data: SuperAdminDocumentLayerData;
  documentId: string;
  recordId: string;
  updateDocument: (documentId: string, patch: Partial<UploadedDocument>) => void;
}) {
  for (let attempt = 0; attempt < 24; attempt += 1) {
    await wait(2500);
    const params = new URLSearchParams({
      documentAssetId: args.documentId,
      recordId: args.recordId,
    });
    if (args.data.tenantSlug) params.set("tenantSlug", args.data.tenantSlug);
    const response = await fetch(`/api/admin/accelerator/primitives/document-layer/documents?${params.toString()}`);
    const payload = await response.json().catch(() => null) as { document?: Record<string, unknown> } | null;
    const document = payload?.document;
    if (!response.ok || !document) continue;
    args.updateDocument(args.documentId, buildUploadedDocumentPatch(document, {
      fallbackId: args.documentId,
    }));
    if (isTerminalDocumentStatus(readString(document.status))) return;
  }
}

async function pollExtractionRunStatus(args: {
  data: SuperAdminDocumentLayerData;
  recordId: string;
  runId: string;
  updateRun: (run: DocumentLayerExtractionRunState) => void;
}) {
  for (let attempt = 0; attempt < 36; attempt += 1) {
    await wait(2500);
    const params = new URLSearchParams({ recordId: args.recordId });
    if (args.data.tenantSlug) params.set("tenantSlug", args.data.tenantSlug);
    const response = await fetch(`/api/admin/accelerator/primitives/document-layer/integration-context?${params.toString()}`);
    const payload = await response.json().catch(() => null) as { context?: Record<string, unknown> } | null;
    const context = payload?.context;
    const run = Array.isArray(context?.extractionRuns)
      ? context.extractionRuns.map(toDocumentLayerExtractionRun).find((candidate) => candidate?.extractionRunId === args.runId) ?? null
      : null;
    if (!response.ok || !run) continue;
    args.updateRun(run);
    if (isTerminalExtractionRunStatus(run.status)) return;
  }
}

function buildUploadedDocumentPatch(
  document: Record<string, unknown>,
  fallback: {
    fallbackFile?: File;
    fallbackId: string;
  },
): Partial<UploadedDocument> {
  const fileName = readString(document.fileName) ?? fallback.fallbackFile?.name ?? "Untitled document";
  const mimeType = readString(document.mimeType) ?? fallback.fallbackFile?.type ?? "";
  return {
    chunkCount: readNumber(document.chunkCount),
    contentHash: readString(document.contentHash),
    contextId: readString(document.contextId),
    documentAssetId: readString(document.documentAssetId),
    error: readString(document.lastError),
    extension: inferExtension(fileName, mimeType),
    fileRef: readString(document.fileRef),
    id: readString(document.documentAssetId) ?? fallback.fallbackId,
    mimeType,
    name: fileName,
    previewUrl: readString(document.fileRef) ?? readString(document.processingFileRef),
    sizeLabel: formatSizeLabel(readNumber(document.size) ?? fallback.fallbackFile?.size ?? null),
    sourceEventId: readString(document.sourceEventId),
    status: readString(document.status) ?? "uploaded",
    storagePath: readString(document.storagePath),
    temporalWorkflowId: readString(document.temporalWorkflowId),
    temporalWorkflowRunId: readString(document.temporalWorkflowRunId),
  };
}

function isTerminalDocumentStatus(status: string | null) {
  return status === "ready" || status === "error" || status === "unsupported";
}

function isTerminalExtractionRunStatus(status: string | null) {
  return status === "review_required" || status === "completed" || status === "complete" || status === "approved" || status === "rejected" || status === "error" || status === "failed" || status === "stale";
}

function toDocumentLayerExtractionRun(value: unknown): DocumentLayerExtractionRunState | null {
  const record = readRecord(value);
  const extractionRunId = readString(record?.extractionRunId);
  if (!record || !extractionRunId) return null;
  return {
    documentAssetId: readString(record.documentAssetId),
    error: readString(record.error),
    extractionRunId,
    failureClass: readString(record.failureClass),
    fields: normalizeReviewFields(record.fields),
    idempotencyKey: readString(record.idempotencyKey),
    inputHash: readString(record.inputHash),
    completedAt: readString(record.completedAt),
    reviewRequiredAt: readString(record.reviewRequiredAt),
    reviewedAt: readString(record.reviewedAt),
    reviewStatus: readString(record.reviewStatus),
    schemaVersion: readNumber(record.schemaVersion),
    sourceAssetRef: readString(record.sourceAssetRef),
    status: readString(record.status) ?? "requested",
    updatedAt: readString(record.updatedAt),
  };
}

function normalizeReviewFields(value: unknown): DocumentLayerExtractionRunState["fields"] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const record = readRecord(item);
    const key = readString(record?.key);
    const label = readString(record?.label);
    if (!record || !key || !label) return [];
    const status = readString(record.status);
    return [{
      confidence: readNumber(record.confidence),
      error: readString(record.error),
      key,
      label,
      provenance: readRecord(record.provenance),
      status: status === "found" || status === "missing" || status === "low_confidence" ? status : "pending",
      value: readString(record.value),
    }];
  });
}

function wait(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function inferExtension(name: string, mimeType: string) {
  const extension = name.split(".").pop()?.trim();
  if (extension && extension.length <= 5) return extension.toUpperCase();
  if (mimeType.includes("pdf")) return "PDF";
  return "DOC";
}

function formatSizeLabel(size: number | null) {
  if (!size || !Number.isFinite(size)) return "uploaded";
  if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024))} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function DocumentLayerMemberList({
  onOpenSurface,
  records,
}: {
  onOpenSurface: (recordId: string) => void;
  records: readonly SuperAdminDocumentLayerRecord[];
}) {
  return (
    <section className="grid gap-5">
      <div className={primitivesClassNames.documentCommandBar}>
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-8 w-8 place-items-center rounded-[4px] coarray-ws-bg-raised coarray-ws-text-muted">
            <UsersRound size={16} />
          </span>
          <div className="min-w-0">
            <div className="coarray-type-control coarray-ws-text-ink">Members</div>
            <div className="coarray-type-caption coarray-ws-text-faint">select a record to open its document surface</div>
          </div>
        </div>
      </div>
      <div className="overflow-hidden rounded-[8px] border coarray-ws-border coarray-ws-surface">
        {records.map((record) => (
          <button
            className="grid w-full min-w-0 gap-3 border-b coarray-ws-border px-6 py-5 text-left transition last:border-b-0 coarray-ws-hover-row md:grid-cols-[minmax(0,1fr)_120px_auto] md:items-center"
            key={record.recordId}
            onClick={() => onOpenSurface(record.recordId)}
            type="button"
          >
            <span className="min-w-0">
              <span className="block truncate coarray-type-section-title coarray-ws-text-ink">{record.displayName}</span>
              <span className="mt-1 block truncate coarray-type-note coarray-ws-text-muted">{record.organizationName ?? record.memberId ?? record.objectClass ?? record.recordId}</span>
            </span>
            <span className="coarray-type-caption coarray-ws-text-faint">{record.fieldCount} elements</span>
            <span className="inline-flex items-center gap-2 coarray-type-control coarray-ws-text-ink">
              Documents
              <ChevronRight size={14} />
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

function CompactDocumentLayer({
  expanded,
  records,
  selectedRecord,
  setExpanded,
  setSelectedRecordId,
}: {
  expanded: boolean;
  records: readonly SuperAdminDocumentLayerRecord[];
  selectedRecord: SuperAdminDocumentLayerRecord | null;
  setExpanded: (value: boolean | ((current: boolean) => boolean)) => void;
  setSelectedRecordId: (recordId: string) => void;
}) {
  return (
    <div className={primitivesClassNames.moduleGroup}>
      <div className={primitivesClassNames.moduleGroupHeader}>
        <span>Document layer</span>
        <span>{records.length} records</span>
      </div>
      <div className={expanded ? primitivesClassNames.primitiveSublistItemExpanded : primitivesClassNames.primitiveSublistItem}>
        <button aria-expanded={expanded} className={primitivesClassNames.primitiveSublistButton} onClick={() => setExpanded((current) => !current)} type="button">
          <div className="min-w-0">
            <div className={primitivesClassNames.primitiveSublistSummary}>
              <ChevronRight className={expanded ? "shrink-0 rotate-90 coarray-ws-text-muted transition" : "shrink-0 coarray-ws-text-muted transition"} size={15} />
              <FileText className="shrink-0 coarray-ws-text-muted" size={14} />
              <span className="coarray-type-control truncate font-medium coarray-ws-text-ink">Document layer</span>
            </div>
            <p className={primitivesClassNames.primitiveSublistDescription}>
              Upload source documents, split elements, and connect them to surfaces.
            </p>
          </div>
          <div className={primitivesClassNames.primitiveSublistMeta}>
            <div className="coarray-type-mono coarray-ws-text-ink">ingest</div>
            <div className="coarray-type-caption coarray-ws-text-faint">{records.length} records</div>
          </div>
        </button>
        <div className={expanded ? "grid grid-rows-[1fr] transition-[grid-template-rows] duration-200 ease-out" : "grid grid-rows-[0fr] transition-[grid-template-rows] duration-200 ease-out"}>
          <div className="overflow-hidden">
            <CompactDocumentQueue records={records} selectedRecordId={selectedRecord?.recordId ?? null} onSelectRecord={setSelectedRecordId} />
          </div>
        </div>
      </div>
    </div>
  );
}

function findSelectedRecord(
  records: readonly SuperAdminDocumentLayerRecord[],
  selectedRecordId: string | null,
) {
  return records.find((record) => record.recordId === selectedRecordId) ?? records[0] ?? null;
}
