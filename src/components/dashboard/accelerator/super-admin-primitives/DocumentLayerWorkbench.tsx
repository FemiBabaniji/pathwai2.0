"use client";

import { useEffect, useState } from "react";
import type { MutableRefObject } from "react";
import { ArrowLeft, ChevronRight, FileText, Maximize2, Minimize2, Plus, Save, Split, Upload, X } from "lucide-react";
import { primitivesClassNames } from "@/components/dashboard/accelerator/super-admin-primitives/SuperAdminPrimitivesTokens";
import type {
  SuperAdminDocumentLayerRecord,
  SuperAdminDocumentSurfaceBinding,
} from "@/lib/accelerator/platform/super-admin-primitives";

export type UploadedDocument = {
  chunkCount?: number | null;
  contentHash?: string | null;
  contextId?: string | null;
  documentAssetId?: string | null;
  error?: string | null;
  extension: string;
  fileRef?: string | null;
  id: string;
  mimeType: string;
  name: string;
  previewUrl: string | null;
  sizeLabel: string;
  sourceEventId?: string | null;
  status?: "uploaded" | "uploading" | "queued" | "processing" | "ready" | "unsupported" | "error" | string;
  storagePath?: string | null;
  temporalWorkflowId?: string | null;
  temporalWorkflowRunId?: string | null;
};

type ExtractionElementDraft = {
  id: string;
  label: string;
  path: string;
};

export type DocumentLayerSchemaField = {
  id: string;
  label: string;
  path: string;
};

type DocumentLayerExtractionReviewField = {
  confidence?: number | null;
  error?: string | null;
  key: string;
  label: string;
  provenance?: {
    chunkId?: string | null;
    citations?: readonly Record<string, unknown>[];
    contentPreview?: string | null;
    page?: number | null;
  } & Record<string, unknown> | null;
  status: "pending" | "found" | "missing" | "low_confidence";
  value: string | null;
};

export type DocumentLayerFieldReviewInput = {
  key: string;
  value: string | null;
};

type DocumentLayerSurfaceSyncRun = {
  appliedAt?: string | null;
  status: string;
  surfaceBindingId: string;
  surfaceKey: string;
  surfaceKind: string;
  surfaceSyncRunId: string;
};

export type DocumentLayerExtractionRunState = {
  completedAt?: string | null;
  documentAssetId: string | null;
  error?: string | null;
  extractionRunId: string;
  failureClass?: string | null;
  fields?: readonly DocumentLayerExtractionReviewField[];
  idempotencyKey?: string | null;
  inputHash?: string | null;
  reviewRequiredAt?: string | null;
  reviewedAt?: string | null;
  reviewStatus?: string | null;
  schemaVersion?: number | null;
  sourceAssetRef?: string | null;
  status: string;
  surfaceSyncRuns?: readonly DocumentLayerSurfaceSyncRun[];
  updatedAt: string | null;
};

type DocumentLayerWorkbenchProps = {
  fileInputRef: MutableRefObject<HTMLInputElement | null>;
  onBackToMembers: () => void;
  onReview: (decision: "approved" | "rejected", fields?: readonly DocumentLayerFieldReviewInput[]) => void;
  onSave: (fields: readonly DocumentLayerSchemaField[]) => void;
  onSchemaChange: () => void;
  onSplit: (request: {
    document: UploadedDocument;
    fields: readonly DocumentLayerSchemaField[];
  }) => void;
  onUpload: (files: FileList | null) => void;
  extractionRun: DocumentLayerExtractionRunState | null;
  saved: boolean;
  schemaError?: string | null;
  selectedRecord: SuperAdminDocumentLayerRecord | null;
  reviewing?: boolean;
  splitting?: boolean;
  uploadedDocuments: readonly UploadedDocument[];
};

export function toUploadedDocuments(files: FileList) {
  return Array.from(files).map((file) => ({
    extension: inferDocumentExtension(file.name, file.type),
    id: `${file.name}-${file.lastModified}`,
    mimeType: file.type,
    name: file.name,
    previewUrl: createPreviewUrl(file),
    sizeLabel: formatFileSize(file.size),
  }));
}

export function DocumentLayerWorkbench({
  selectedRecord,
  ...props
}: DocumentLayerWorkbenchProps) {
  return <DocumentLayerWorkbenchSession key={selectedRecord?.recordId ?? "document-layer"} selectedRecord={selectedRecord} {...props} />;
}

function DocumentLayerWorkbenchSession({
  fileInputRef,
  onBackToMembers,
  onReview,
  onSave,
  onSchemaChange,
  onSplit,
  onUpload,
  extractionRun,
  saved,
  schemaError,
  selectedRecord,
  reviewing = false,
  splitting = false,
  uploadedDocuments,
}: DocumentLayerWorkbenchProps) {
  const [requestedElements, setRequestedElements] = useState<ExtractionElementDraft[]>(() => buildInitialElementDrafts(selectedRecord));
  const [activeDocumentId, setActiveDocumentId] = useState<string | null>(uploadedDocuments[0]?.id ?? null);
  const [schemaExpanded, setSchemaExpanded] = useState(false);
  const [sourceFocused, setSourceFocused] = useState(false);
  const selectedRecordId = selectedRecord?.recordId ?? null;
  const configuredElements = requestedElements.filter(isConfiguredElement);
  const schemaFields = configuredElements.map(toSchemaField);
  const activeDocument = uploadedDocuments.find((document) => document.id === activeDocumentId)
    ?? uploadedDocuments[0]
    ?? null;
  const canSplit = Boolean(saved && !splitting && activeDocument?.status === "ready" && activeDocument.documentAssetId && schemaFields.length > 0);
  const canSave = !saved && schemaFields.length > 0;

  function addElement() {
    setRequestedElements((current) => [...current, createAddedElementDraft(selectedRecordId, current.length + 1)]);
    onSchemaChange();
  }

  function updateElement(id: string, patch: Partial<Pick<ExtractionElementDraft, "label" | "path">>) {
    setRequestedElements((current) => current.map((element) => element.id === id ? { ...element, ...patch } : element));
    onSchemaChange();
  }

  function removeElement(id: string) {
    setRequestedElements((current) => current.length > 1 ? current.filter((element) => element.id !== id) : [createEmptyElementDraft(selectedRecordId, 1)]);
    onSchemaChange();
  }

  return (
    <div className={primitivesClassNames.documentWorkbench}>
      <input className="hidden" multiple onChange={(event) => onUpload(event.currentTarget.files)} ref={fileInputRef} type="file" />
      <WorkbenchCommandBar
        canSave={canSave}
        canSplit={canSplit}
        fileInputRef={fileInputRef}
        onBackToMembers={onBackToMembers}
        onSave={() => onSave(schemaFields)}
        onSplit={() => {
          if (!activeDocument) return;
          onSplit({ document: activeDocument, fields: schemaFields });
        }}
        saved={saved}
        splitting={splitting}
      />
      <div className={sourceFocused ? primitivesClassNames.documentCanvasSourceFocus : schemaExpanded ? primitivesClassNames.documentCanvasExpanded : primitivesClassNames.documentCanvas}>
        <SourcePane
          activeDocumentId={activeDocument?.id ?? null}
          fileInputRef={fileInputRef}
          onOpenDocumentSurface={() => setSourceFocused(true)}
          onSelectDocument={setActiveDocumentId}
          onToggleFocused={() => setSourceFocused((current) => !current)}
          onUpload={onUpload}
          sourceFocused={sourceFocused}
          selectedRecord={selectedRecord}
          uploadedDocuments={uploadedDocuments}
        />
        {sourceFocused ? null : (
          <ElementsPane
            onAddElement={addElement}
            onRemoveElement={removeElement}
            onReview={onReview}
            onReviewProvenance={() => setSourceFocused(true)}
            onToggleExpanded={() => setSchemaExpanded((current) => !current)}
            onUpdateElement={updateElement}
            requestedElements={requestedElements}
            schemaError={schemaError}
            selectedRecord={selectedRecord}
            schemaExpanded={schemaExpanded}
            extractionRun={extractionRun}
            reviewing={reviewing}
          />
        )}
      </div>
    </div>
  );
}

export function CompactDocumentQueue({
  onSelectRecord,
  records,
  selectedRecordId,
  uploadedDocuments = [],
}: {
  onSelectRecord: (recordId: string) => void;
  records: readonly SuperAdminDocumentLayerRecord[];
  selectedRecordId: string | null;
  uploadedDocuments?: readonly UploadedDocument[];
}) {
  const documents = uploadedDocuments.length > 0
    ? uploadedDocuments.map((document) => ({ id: document.id, label: document.name, meta: "uploaded" }))
    : records.map((record) => ({ id: record.recordId, label: record.displayName, meta: record.organizationName ?? record.objectClass ?? "record" }));
  return (
    <div className="grid gap-2 border-t coarray-ws-border px-5 py-4">
      {documents.slice(0, 5).map((document) => (
        <button
          className={document.id === selectedRecordId ? "grid min-w-0 grid-cols-[1fr_auto] items-center gap-3 rounded-[4px] coarray-ws-selected-bg px-3 py-2 text-left" : "grid min-w-0 grid-cols-[1fr_auto] items-center gap-3 rounded-[4px] px-3 py-2 text-left transition coarray-ws-hover-row"}
          key={document.id}
          onClick={() => onSelectRecord(document.id)}
          type="button"
        >
          <span className="min-w-0">
            <span className="block truncate coarray-type-control coarray-ws-text-ink">{document.label}</span>
            <span className="block truncate coarray-type-caption coarray-ws-text-faint">{document.meta}</span>
          </span>
          <ChevronRight size={14} className="coarray-ws-text-faint" />
        </button>
      ))}
    </div>
  );
}

function WorkbenchCommandBar({
  canSave,
  canSplit,
  fileInputRef,
  onBackToMembers,
  onSave,
  onSplit,
  saved,
  splitting,
}: {
  canSave: boolean;
  canSplit: boolean;
  fileInputRef: MutableRefObject<HTMLInputElement | null>;
  onBackToMembers: () => void;
  onSave: () => void;
  onSplit: () => void;
  saved: boolean;
  splitting: boolean;
}) {
  return (
    <div className={primitivesClassNames.documentCommandBar}>
      <div className="flex min-w-0 items-center gap-3">
        <button className="grid h-8 w-8 place-items-center rounded-[4px] coarray-ws-text-muted transition coarray-ws-hover-nav" onClick={onBackToMembers} type="button" aria-label="Back to members">
          <ArrowLeft size={16} />
        </button>
        <span className="grid h-8 w-8 place-items-center rounded-[4px] coarray-ws-bg-raised coarray-ws-text-muted">
          <FileText size={16} />
        </span>
        <div className="min-w-0">
          <div className="coarray-type-control coarray-ws-text-ink">Document surface</div>
          <div className="coarray-type-caption coarray-ws-text-faint">source / elements / surfaces</div>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button className={primitivesClassNames.documentCommandButton} onClick={() => fileInputRef.current?.click()} type="button">
          <Upload size={15} />
          Upload
        </button>
        <button className={primitivesClassNames.documentCommandButton} disabled={!canSave} onClick={onSave} type="button">
          <Save size={15} />
          {saved ? "Saved" : "Save"}
        </button>
        <button className={primitivesClassNames.documentCommandPrimary} disabled={!canSplit} onClick={onSplit} type="button">
          <Split size={15} />
          {splitting ? "Splitting" : "Split"}
        </button>
      </div>
    </div>
  );
}

function SourcePane({
  activeDocumentId,
  fileInputRef,
  onOpenDocumentSurface,
  onSelectDocument,
  onToggleFocused,
  onUpload,
  sourceFocused,
  selectedRecord,
  uploadedDocuments,
}: {
  activeDocumentId: string | null;
  fileInputRef: MutableRefObject<HTMLInputElement | null>;
  onOpenDocumentSurface: () => void;
  onSelectDocument: (documentId: string) => void;
  onToggleFocused: () => void;
  onUpload: (files: FileList | null) => void;
  sourceFocused: boolean;
  selectedRecord: SuperAdminDocumentLayerRecord | null;
  uploadedDocuments: readonly UploadedDocument[];
}) {
  const [dragActive, setDragActive] = useState(false);
  const [openDocumentId, setOpenDocumentId] = useState<string | null>(null);
  const activeDocument = uploadedDocuments.find((document) => document.id === activeDocumentId) ?? uploadedDocuments[0] ?? null;
  const openDocument = uploadedDocuments.find((document) => document.id === openDocumentId) ?? null;
  return (
    <section
      className={dragActive ? primitivesClassNames.documentSourcePaneActive : primitivesClassNames.documentSourcePane}
      aria-label="Document upload workspace"
      onDragLeave={() => setDragActive(false)}
      onDragOver={(event) => {
        event.preventDefault();
        setDragActive(true);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragActive(false);
        onUpload(event.dataTransfer.files);
      }}
    >
      <button
        aria-label={sourceFocused ? "Collapse document workspace" : "Expand document workspace"}
        aria-pressed={sourceFocused}
        className={primitivesClassNames.documentFocusButton}
        onClick={onToggleFocused}
        type="button"
      >
        {sourceFocused ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
        {sourceFocused ? "Collapse" : "Expand"}
      </button>
      <div
        className={dragActive ? primitivesClassNames.documentDropZoneActive : primitivesClassNames.documentDropZone}
        onClick={() => {
          fileInputRef.current?.click();
        }}
        onKeyDown={(event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          fileInputRef.current?.click();
        }}
        role="button"
        tabIndex={0}
      >
        {uploadedDocuments.length === 0 ? (
          <span className="grid max-w-[420px] justify-items-center gap-4">
            <span className="grid h-12 w-12 place-items-center rounded-[4px] coarray-ws-bg-raised coarray-ws-text-muted">
              <Upload size={22} />
            </span>
            <span className="coarray-type-section-title coarray-ws-text-ink">Drag documents here</span>
            <span className="coarray-type-note coarray-ws-text-muted">
              {selectedRecord ? `For ${selectedRecord.displayName}` : "Select a member, then add source documents."}
            </span>
            <span className="coarray-type-caption coarray-ws-text-faint">0 uploaded</span>
          </span>
        ) : null}
        {uploadedDocuments.length > 0 && !openDocument ? (
          <UploadedDocumentList
            activeDocumentId={activeDocument?.id ?? null}
            onOpenDocument={(documentId) => {
              setOpenDocumentId(documentId);
              onOpenDocumentSurface();
            }}
            onSelectDocument={onSelectDocument}
            uploadedDocuments={uploadedDocuments}
          />
        ) : null}
        {openDocument ? (
          <DocumentPreview
            document={openDocument}
            onClose={() => setOpenDocumentId(null)}
            sourceFocused={sourceFocused}
          />
        ) : null}
      </div>
    </section>
  );
}

function UploadedDocumentList({
  activeDocumentId,
  onOpenDocument,
  onSelectDocument,
  uploadedDocuments,
}: {
  activeDocumentId: string | null;
  onOpenDocument: (documentId: string) => void;
  onSelectDocument: (documentId: string) => void;
  uploadedDocuments: readonly UploadedDocument[];
}) {
  return (
    <div className={primitivesClassNames.documentFileTray}>
      {uploadedDocuments.slice(0, 4).map((document) => (
        <button
          className={document.id === activeDocumentId ? `${primitivesClassNames.documentFileCard} opacity-100` : `${primitivesClassNames.documentFileCard} opacity-72`}
          key={document.id}
          onClick={(event) => {
            event.stopPropagation();
            onSelectDocument(document.id);
            onOpenDocument(document.id);
          }}
          type="button"
        >
          <span className={primitivesClassNames.documentFileThumbnail}>{document.extension}</span>
            <span className={primitivesClassNames.documentFileBubble}>
              <span className="block truncate">{document.name}</span>
            <span className="block truncate text-[11px] leading-4 opacity-75">{documentStatusLabel(document)}</span>
          </span>
        </button>
      ))}
      {uploadedDocuments.length > 4 ? (
        <div className="justify-self-end rounded-full coarray-ws-bg-raised px-3 py-1 coarray-type-caption coarray-ws-text-muted coarray-ws-shadow-soft">
          +{uploadedDocuments.length - 4} more
        </div>
      ) : null}
    </div>
  );
}

function documentStatusLabel(document: UploadedDocument) {
  if (document.status === "uploading") return "Uploading";
  if (document.status === "queued") return "Temporal queued";
  if (document.status === "processing") return "Chunking";
  if (document.status === "uploaded") return "Awaiting Temporal";
  if (document.status === "ready") {
    return `${document.chunkCount ?? 0} chunks indexed`;
  }
  if (document.status === "unsupported") return "Unsupported";
  if (document.status === "error") return document.error ?? "Processing failed";
  return document.sizeLabel;
}

function DocumentPreview({
  document,
  onClose,
  sourceFocused,
}: {
  document: UploadedDocument;
  onClose: () => void;
  sourceFocused: boolean;
}) {
  return (
    <div
      aria-label={`Open document ${document.name}`}
      className={sourceFocused ? primitivesClassNames.documentPreviewFocused : primitivesClassNames.documentPreview}
      onClick={(event) => event.stopPropagation()}
    >
      <button
        className={primitivesClassNames.documentPreviewCloseButton}
        onClick={onClose}
        type="button"
      >
        <X size={14} />
        Back to files
      </button>
      <div className={primitivesClassNames.documentPreviewPage}>
        {document.previewUrl ? (
          <iframe className="h-full w-full border-0 bg-white" src={document.previewUrl} title={document.name} />
        ) : (
          <div className="grid h-full place-items-center p-8 text-center">
            <span className="coarray-type-control coarray-ws-text-muted">{document.name}</span>
          </div>
        )}
      </div>
    </div>
  );
}

function ElementsPane({
  onAddElement,
  onRemoveElement,
  onReview,
  onReviewProvenance,
  onToggleExpanded,
  onUpdateElement,
  requestedElements,
  schemaError,
  schemaExpanded,
  selectedRecord,
  extractionRun,
  reviewing,
}: {
  onAddElement: () => void;
  onRemoveElement: (id: string) => void;
  onReview: (decision: "approved" | "rejected") => void;
  onReviewProvenance: () => void;
  onToggleExpanded: () => void;
  onUpdateElement: (id: string, patch: Partial<Pick<ExtractionElementDraft, "label" | "path">>) => void;
  requestedElements: readonly ExtractionElementDraft[];
  schemaError?: string | null;
  schemaExpanded: boolean;
  selectedRecord: SuperAdminDocumentLayerRecord | null;
  extractionRun: DocumentLayerExtractionRunState | null;
  reviewing: boolean;
}) {
  const configuredElements = requestedElements.filter(isConfiguredElement);
  const reviewFields = extractionRun?.fields ?? configuredElements.map((element) => ({
    key: normalizeDraftPath(element),
    label: element.label.trim() || labelFromNamespace(normalizeDraftPath(element)),
    status: "pending" as const,
    value: null,
  }));
  const surfaces = deriveSurfacesFromBindings(selectedRecord);
  const reviewMode = Boolean(extractionRun);
  return (
    <section className={primitivesClassNames.documentExtractPane} aria-label="Extracted elements">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="coarray-type-control coarray-ws-text-ink">{reviewMode ? "Review extraction" : "Extract schema"}</h3>
          <div className="mt-1 coarray-type-caption coarray-ws-text-faint">
            {selectedRecord?.displayName ? `${selectedRecord.displayName} / ` : ""}{reviewMode ? runStatusLabel(extractionRun?.status) : "schema"}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="coarray-type-caption coarray-ws-text-faint">{reviewMode ? `${reviewFields.length} fields` : `${configuredElements.length} req`}</span>
          <button
            aria-label={schemaExpanded ? "Collapse extract schema" : "Expand extract schema"}
            aria-pressed={schemaExpanded}
            className="grid h-8 w-8 place-items-center rounded-[4px] coarray-ws-text-muted transition coarray-ws-hover-nav"
            onClick={onToggleExpanded}
            type="button"
          >
            {schemaExpanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
        </div>
      </div>
      {reviewMode ? (
        <ExtractionReviewList fields={reviewFields} onProvenanceSelect={onReviewProvenance} onReview={onReview} reviewing={reviewing} run={extractionRun} />
      ) : (
        <div className="grid gap-3">
          {requestedElements.map((element, index) => (
            <ElementRequestRow
              element={element}
              index={index + 1}
              key={element.id}
              onRemove={onRemoveElement}
              onUpdate={onUpdateElement}
            />
          ))}
        </div>
      )}
      {schemaError ? (
        <div className="rounded-[4px] border border-[var(--coarray-workspace-danger)] bg-[color-mix(in_srgb,var(--coarray-workspace-danger)_8%,transparent)] px-3 py-2 coarray-type-note coarray-ws-text-muted">
          {schemaError}
        </div>
      ) : null}
      {!reviewMode ? (
        <button className={primitivesClassNames.documentElementAddButton} onClick={onAddElement} type="button">
          <Plus size={14} />
          Add element
        </button>
      ) : null}
      {surfaces.length > 0 ? <SurfaceGrid extractionRun={extractionRun} surfaces={surfaces} /> : null}
    </section>
  );
}

function ExtractionReviewList({
  fields,
  onProvenanceSelect,
  onReview,
  reviewing,
  run,
}: {
  fields: readonly DocumentLayerExtractionReviewField[];
  onProvenanceSelect: () => void;
  onReview: (decision: "approved" | "rejected") => void;
  reviewing: boolean;
  run: DocumentLayerExtractionRunState | null;
}) {
  const canReview = run?.status === "review_required" || run?.status === "completed" || run?.status === "review";
  const fieldStateKey = fields.map((field) => `${field.key}:${field.value ?? ""}`).join("|");
  const [fieldValues, setFieldValues] = useState<Record<string, string>>(() => buildReviewValueState(fields));
  useEffect(() => {
    setFieldValues(buildReviewValueState(fields));
  }, [fieldStateKey, run?.extractionRunId]);
  const reviewedFields = fields.map((field) => ({
    key: field.key,
    value: fieldValues[field.key] ?? field.value ?? null,
  }));
  return (
    <div className="grid gap-3">
      <div className="rounded-[4px] border coarray-ws-border coarray-ws-bg-raised px-3 py-2 coarray-type-note coarray-ws-text-muted">
        {run?.error
          ? run.error
          : run?.status === "requested"
            ? "Extraction queued against indexed chunks."
            : run?.status === "review_required" || run?.status === "completed"
              ? "Extraction is ready for review. Connected surfaces stay blocked until approval."
              : `Extraction ${runStatusLabel(run?.status)}.`}
      </div>
      {canReview ? (
        <div className="grid grid-cols-2 gap-2">
          <button className={primitivesClassNames.documentCommandButton} disabled={reviewing} onClick={() => onReview("rejected", reviewedFields)} type="button">
            Reject
          </button>
          <button className={primitivesClassNames.documentCommandPrimary} disabled={reviewing} onClick={() => onReview("approved", reviewedFields)} type="button">
            {reviewing ? "Reviewing" : "Approve"}
          </button>
        </div>
      ) : null}
      {fields.map((field, index) => (
        <div className={primitivesClassNames.documentElementBuilderRow} key={`${field.key}-${index}`}>
          <div className="flex min-w-0 items-center justify-between gap-3">
            <span className="coarray-type-caption coarray-ws-text-faint">{String(index + 1).padStart(2, "0")}</span>
            <span className="coarray-type-caption coarray-ws-text-faint">{reviewFieldStatusLabel(field.status)}</span>
          </div>
          <div className="grid min-w-0 gap-1">
            <span className="coarray-type-caption coarray-ws-text-faint">element</span>
            <div className={primitivesClassNames.documentReviewValueCell}>
              {field.label}
            </div>
          </div>
          <div className="grid min-w-0 gap-1">
            <span className="coarray-type-caption coarray-ws-text-faint">value</span>
            <input
              aria-label={`Correct ${field.label}`}
              className={primitivesClassNames.documentElementBuilderField}
              onChange={(event) => setFieldValues((current) => ({
                ...current,
                [field.key]: event.currentTarget.value,
              }))}
              placeholder="Waiting for extraction"
              value={fieldValues[field.key] ?? ""}
            />
          </div>
          {provenanceLabel(field.provenance) ? (
            <button className={primitivesClassNames.documentReviewProvenanceButton} onClick={onProvenanceSelect} type="button">
              {provenanceLabel(field.provenance)}
            </button>
          ) : null}
        </div>
      ))}
    </div>
  );
}

function ElementRequestRow({
  element,
  index,
  onRemove,
  onUpdate,
}: {
  element: ExtractionElementDraft;
  index: number;
  onRemove: (id: string) => void;
  onUpdate: (id: string, patch: Partial<Pick<ExtractionElementDraft, "label" | "path">>) => void;
}) {
  return (
    <div className={primitivesClassNames.documentElementBuilderRow}>
      <div className="flex min-w-0 items-center justify-between gap-3">
        <span className="coarray-type-caption coarray-ws-text-faint">{String(index).padStart(2, "0")}</span>
        <button
          aria-label={`Remove ${element.label || "element"}`}
          className="grid h-7 w-7 place-items-center rounded-[4px] coarray-ws-text-faint transition coarray-ws-hover-nav"
          onClick={() => onRemove(element.id)}
          type="button"
        >
          <X size={13} />
        </button>
      </div>
      <label className="grid min-w-0 gap-1">
        <span className="coarray-type-caption coarray-ws-text-faint">element</span>
        <input
          aria-label={`Element ${index} name`}
          className={primitivesClassNames.documentElementBuilderField}
          onChange={(event) => onUpdate(element.id, { label: event.currentTarget.value })}
          placeholder="Element name"
          value={element.label}
        />
      </label>
      <label className="grid min-w-0 gap-1">
        <span className="coarray-type-caption coarray-ws-text-faint">output key</span>
        <input
          aria-label={`Element ${index} output key`}
          className={primitivesClassNames.documentElementBuilderField}
          onChange={(event) => onUpdate(element.id, { path: event.currentTarget.value })}
          placeholder="output.key"
          value={element.path}
        />
      </label>
    </div>
  );
}

function SurfaceGrid({
  extractionRun,
  surfaces,
}: {
  extractionRun: DocumentLayerExtractionRunState | null;
  surfaces: readonly SuperAdminDocumentSurfaceBinding[];
}) {
  const approved = extractionRun?.reviewStatus === "approved" || extractionRun?.status === "approved";
  const syncBySurface = new Map((extractionRun?.surfaceSyncRuns ?? []).map((sync) => [sync.surfaceBindingId, sync]));
  return (
    <div className={primitivesClassNames.documentSurfacesPane}>
      <div className="flex min-w-0 items-center justify-between gap-3">
        <span className="coarray-type-caption coarray-ws-text-faint">connected systems</span>
        <span className="coarray-type-caption coarray-ws-text-faint">approved outputs only</span>
      </div>
      <div className="grid min-w-0 gap-2">
        {surfaces.map((surface) => (
          <div className={primitivesClassNames.documentSurfaceStatusRow} key={surface.surfaceBindingId}>
            <span className="min-w-0">
              <span className="block truncate coarray-type-control coarray-ws-text-ink">{surface.displayName}</span>
              <span className="block truncate coarray-type-caption coarray-ws-text-faint">
                {surface.surfaceKind} / {surface.syncPolicy}
              </span>
            </span>
            <span className="coarray-type-caption coarray-ws-text-faint">
              {approved ? syncBySurface.get(surface.surfaceBindingId)?.status ?? surface.lastSyncStatus ?? "approved" : "blocked"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function buildReviewValueState(fields: readonly DocumentLayerExtractionReviewField[]) {
  return Object.fromEntries(fields.map((field) => [field.key, field.value ?? ""]));
}

function provenanceLabel(provenance: DocumentLayerExtractionReviewField["provenance"]) {
  if (!provenance) return null;
  const directChunkId = readString(provenance.chunkId);
  if (directChunkId) return `Source chunk ${directChunkId}${provenance.page ? ` / page ${provenance.page}` : ""}`;
  const citation = Array.isArray(provenance.citations) ? readRecord(provenance.citations[0]) : null;
  const citationChunkId = readString(citation?.chunkId);
  if (citationChunkId) return `Source chunk ${citationChunkId}`;
  return null;
}

function deriveSurfacesFromBindings(selectedRecord: SuperAdminDocumentLayerRecord | null) {
  const bindings = selectedRecord?.surfaceBindings ?? [];
  if (bindings.length > 0) return bindings.slice(0, 4);
  return [];
}

function labelFromNamespace(value: string) {
  return value.replace(/[_-]/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function runStatusLabel(status: string | null | undefined) {
  switch (status) {
    case "requested":
    case "queued":
      return "queued";
    case "running":
    case "processing":
      return "processing";
    case "review_required":
    case "review":
      return "ready for review";
    case "approved":
      return "approved";
    case "rejected":
      return "rejected";
    case "completed":
    case "complete":
      return "ready for review";
    case "failed":
    case "error":
      return "failed";
    default:
      return status ?? "pending";
  }
}

function reviewFieldStatusLabel(status: DocumentLayerExtractionReviewField["status"]) {
  switch (status) {
    case "found":
      return "found";
    case "low_confidence":
      return "low confidence";
    case "missing":
      return "missing";
    case "pending":
    default:
      return "pending";
  }
}

function buildInitialElementDrafts(selectedRecord: SuperAdminDocumentLayerRecord | null): ExtractionElementDraft[] {
  const savedFields = selectedRecord?.extractionSchema?.fields ?? [];
  if (savedFields.length > 0) {
    return savedFields.map((field, index) => ({
      id: field.id ?? `${selectedRecord?.recordId ?? "record"}-saved-${index}`,
      label: field.label,
      path: field.path,
    }));
  }
  const suggestions = selectedRecord?.suggestedFields ?? [];
  if (suggestions.length > 0) {
    return suggestions.slice(0, 4).map((field, index) => ({
      id: `${selectedRecord?.recordId ?? "record"}-${field.path || index}`,
      label: field.label,
      path: field.path,
    }));
  }
  return [createEmptyElementDraft(selectedRecord?.recordId ?? null, 1)];
}

function toSchemaField(element: ExtractionElementDraft): DocumentLayerSchemaField {
  return {
    id: element.id,
    label: element.label.trim() || labelFromNamespace(normalizeDraftPath(element)),
    path: normalizeDraftPath(element),
  };
}

function createEmptyElementDraft(recordId: string | null, index: number): ExtractionElementDraft {
  return {
    id: `${recordId ?? "record"}-custom-${index}`,
    label: "",
    path: "",
  };
}

function createAddedElementDraft(recordId: string | null, index: number): ExtractionElementDraft {
  return {
    id: `${recordId ?? "record"}-custom-${Date.now()}-${index}`,
    label: "",
    path: "",
  };
}

function isConfiguredElement(element: ExtractionElementDraft) {
  return Boolean(element.label.trim() || element.path.trim());
}

function normalizeDraftPath(element: ExtractionElementDraft) {
  return normalizeElementPath(element.path || element.label || "element");
}

function normalizeElementPath(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, ".").replace(/^\.+|\.+$/g, "") || "element";
}

function inferDocumentExtension(name: string, mimeType: string) {
  const extension = name.split(".").pop()?.trim();
  if (extension && extension.length <= 5) return extension.toUpperCase();
  if (mimeType.includes("pdf")) return "PDF";
  if (mimeType.includes("spreadsheet") || mimeType.includes("excel")) return "XLS";
  if (mimeType.includes("word")) return "DOC";
  return "DOC";
}

function createPreviewUrl(file: File) {
  if (typeof URL === "undefined" || typeof URL.createObjectURL !== "function") return null;
  return URL.createObjectURL(file);
}

function formatFileSize(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "uploaded";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
