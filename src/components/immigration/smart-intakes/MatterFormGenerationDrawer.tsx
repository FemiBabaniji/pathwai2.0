"use client";

import { Download, Eye, MessageSquareMore, RefreshCw, Search, Sparkles, X } from "lucide-react";
import { Fragment, useEffect, useState, type CSSProperties } from "react";
import {
  SmartIntakeActionButton,
  SmartIntakeSourceTag,
  SmartIntakeStatusBadge,
} from "@/components/immigration/smart-intakes/SmartIntakeSurfacePrimitives";
import { WorkspaceSegmentedControl } from "@/components/portal-system/WorkspaceSurfacePrimitives";
import type {
  SmartIntakeMatterFormFieldReadiness,
  SmartIntakeMatterFormGenerationDetail,
  SmartIntakeMatterGeneratedArtifactSummary,
  SmartIntakeMatterFormReadinessSummary,
} from "@/lib/immigration/smart-intakes/types";

export type MatterFormGenerationSetupError = {
  code: string | null;
  message: string;
  missingTables: readonly string[];
  status?: number | null;
};

export type MatterFormGenerationAction =
  | "generate"
  | "request_missing"
  | "save_operator_answers"
  | "process_documents";

export type MatterFormGenerationSubmitOptions = {
  canonicalPaths?: readonly string[];
};

export type MatterFormBrowserExtensionPairingState = {
  pairingCode: string;
  pairingPayload: string;
  pairingExpiresAt: string;
};

type MatterFormGenerationDrawerProps = {
  open: boolean;
  forms: readonly SmartIntakeMatterFormReadinessSummary[];
  selectedFormId: string | null;
  selectedDetail: SmartIntakeMatterFormGenerationDetail | null;
  feedback: string | null;
  busyKey: string | null;
  connectToServerBusyOutputId?: string | null;
  drafts: Readonly<Record<string, string>>;
  setupError?: MatterFormGenerationSetupError | null;
  selectedPersonLabel?: string | null;
  browserExtensionPairing?: MatterFormBrowserExtensionPairingState | null;
  browserExtensionPairingBusy?: boolean;
  allowInlineFormSelection?: boolean;
  buildPdfDownloadHref?: ((entry: SmartIntakeMatterGeneratedArtifactSummary) => string | null) | null;
  onClose: () => void;
  onSelectForm: (formTemplateVersionId: string) => void | Promise<void>;
  onSetDraftValue: (canonicalPath: string, value: string) => void;
  onResetDraftValue: (canonicalPath: string) => void;
  onSubmitAction: (action: MatterFormGenerationAction, options?: MatterFormGenerationSubmitOptions) => void | Promise<void>;
  onConnectToServer?: ((entry: SmartIntakeMatterGeneratedArtifactSummary) => void | Promise<void>) | null;
  onStartBrowserExtensionPairing?: (() => void | Promise<void>) | null;
  onRetry?: (() => void | Promise<void>) | null;
};

type EditorMode = "fill" | "request";
type ViewMode = "edit" | "preview";
type TableFilter = "all" | "ai_filled" | "operator" | "client" | "needs_input";
type DrawerPanel = "form" | "generated_documents";

type GeneratedDocumentTableRow = {
  entry: SmartIntakeMatterGeneratedArtifactSummary;
  renderRunId: string;
  status: SmartIntakeMatterGeneratedArtifactSummary["status"];
  statusLabel: string;
  warningCount: number;
  warningsLabel: string;
  generatedAtLabel: string;
  downloadHref: string;
  label: string;
  connected: boolean;
  connectedAtLabel: string | null;
  connectedByLabel: string | null;
};

function computeCoveragePercent(summary: SmartIntakeMatterFormReadinessSummary | null) {
  if (!summary) {
    return 0;
  }

  const total = Math.max(1, summary.resolvedCount + summary.missingCount + summary.conflictCount + summary.unmappedCount);
  return Math.round((summary.resolvedCount / total) * 100);
}

function inputTypeLabel(field: SmartIntakeMatterFormFieldReadiness) {
  switch (field.inputType) {
    case "boolean":
      return "Yes / No";
    case "date":
      return "Date";
    case "file":
      return "File upload";
    case "longtext":
      return "Long answer";
    case "multi_select":
      return "Multi-select";
    case "number":
      return "Number";
    case "repeating":
      return "Repeating";
    case "select":
      return "Select";
    case "structured":
      return "Structured";
    default:
      return "Short answer";
  }
}

function fieldRowState(field: SmartIntakeMatterFormFieldReadiness, queued: ReadonlySet<string>) {
  if (queued.has(field.canonicalPath)) {
    return "requested";
  }
  if (field.readinessState === "ready") {
    return "mapped";
  }
  if (field.readinessState === "needs_review") {
    return "flagged";
  }
  return "empty";
}

function tryParseJsonValue(value: string) {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  if (!(trimmed.startsWith("{") || trimmed.startsWith("["))) {
    return null;
  }
  try {
    return JSON.parse(trimmed) as unknown;
  } catch {
    return null;
  }
}

function formatAnswerDate(value: string) {
  const trimmed = value.trim();
  const matchedDate = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!matchedDate) {
    return trimmed;
  }

  const date = new Date(`${matchedDate[1]}-${matchedDate[2]}-${matchedDate[3]}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    return trimmed;
  }

  return new Intl.DateTimeFormat("en-CA", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function humanizeAnswerKey(key: string) {
  return key.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
}

function readObjectString(record: Record<string, unknown>, keys: readonly string[]) {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }
  return null;
}

function summarizeStructuredObject(record: Record<string, unknown>) {
  const primary = readObjectString(record, [
    "full_name",
    "name",
    "country",
    "destination",
    "city",
    "organization_name",
    "school_name",
    "job_title",
    "purpose",
    "reason",
    "request_type",
    "program",
    "category",
    "status",
    "current_status",
  ]);
  const secondary = readObjectString(record, [
    "details",
    "purpose",
    "reason",
    "relationship",
    "document_number",
    "certificate_number",
    "scores_summary",
    "visit_purpose",
  ]);
  const startDate = readObjectString(record, [
    "from_date",
    "start_date",
    "issue_date",
    "entry_date",
    "arrival_date",
    "status_from_date",
  ]);
  const endDate = readObjectString(record, [
    "to_date",
    "end_date",
    "expiry_date",
    "departure_date",
    "status_to_date",
  ]);

  const parts = compactStrings([
    primary,
    startDate || endDate
      ? compactStrings([
          startDate ? formatAnswerDate(startDate) : null,
          endDate ? formatAnswerDate(endDate) : null,
        ]).join(" - ")
      : null,
    secondary && secondary !== primary ? secondary : null,
  ]);

  if (parts.length > 0) {
    return parts.join(" · ");
  }

  const fallback = Object.entries(record)
    .flatMap(([key, value]) => {
      if (typeof value !== "string" || value.trim().length === 0) {
        return [];
      }
      return [`${humanizeAnswerKey(key)}: ${value.trim()}`];
    })
    .slice(0, 2);

  if (fallback.length > 0) {
    return fallback.join(" · ");
  }

  return null;
}

function summarizeAnswerValue(value: unknown): string | null {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) {
      return null;
    }
    const parsed = tryParseJsonValue(trimmed);
    if (parsed !== null) {
      return summarizeAnswerValue(parsed);
    }
    return trimmed;
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  if (Array.isArray(value)) {
    const items = value
      .map((entry) => summarizeAnswerValue(entry))
      .filter((entry): entry is string => Boolean(entry));

    if (items.length === 0) {
      return null;
    }

    const visible = items.slice(0, 2);
    const remainder = items.length - visible.length;
    return remainder > 0
      ? `${visible.join("; ")} + ${remainder} more`
      : visible.join("; ");
  }

  if (typeof value === "object") {
    return summarizeStructuredObject(value as Record<string, unknown>) ?? JSON.stringify(value);
  }

  return null;
}

function fieldDisplayValue(field: SmartIntakeMatterFormFieldReadiness, draftValue: string | undefined, queued: ReadonlySet<string>) {
  if (queued.has(field.canonicalPath)) {
    return {
      value: "Queued to request from client",
      className: "requested",
      title: "Queued to request from client",
    };
  }

  const draftResolved = draftValue !== undefined ? summarizeAnswerValue(draftValue) : null;
  const canonicalResolved = draftValue === undefined
    ? summarizeAnswerValue(field.rawValueJson) ?? summarizeAnswerValue(field.currentValue)
    : null;
  const resolvedValue = draftResolved ?? canonicalResolved;

  if (resolvedValue && resolvedValue.trim().length > 0) {
    return {
      value: resolvedValue,
      className: "",
      title: resolvedValue,
    };
  }

  if (field.hasConflict) {
    return {
      value: "Needs a source choice before generation.",
      className: "flagged",
      title: "Needs a source choice before generation.",
    };
  }

  return {
    value: "Empty — not yet collected",
    className: "empty",
    title: "Empty — not yet collected",
  };
}

function inputStyle(): CSSProperties {
  return {
    width: "100%",
    borderRadius: 8,
    border: "0.5px solid var(--color-bfn-line-2)",
    background: "var(--color-bfn-surface)",
    color: "var(--color-bfn-ink)",
    padding: "8px 12px",
    fontSize: 13,
    lineHeight: 1.5,
    boxShadow: "0 1px 0 rgba(27,27,24,0.02) inset",
  };
}

function fieldHasResolvedValue(field: SmartIntakeMatterFormFieldReadiness) {
  if (typeof field.currentValue === "string") {
    return field.currentValue.trim().length > 0;
  }
  if (field.rawValueJson === null || field.rawValueJson === undefined) {
    return false;
  }
  if (typeof field.rawValueJson === "string") {
    return field.rawValueJson.trim().length > 0;
  }
  if (Array.isArray(field.rawValueJson)) {
    return field.rawValueJson.length > 0;
  }
  if (typeof field.rawValueJson === "object") {
    return Object.keys(field.rawValueJson as Record<string, unknown>).length > 0;
  }
  return true;
}

function fieldMatchesTableFilter(field: SmartIntakeMatterFormFieldReadiness, filter: TableFilter) {
  switch (filter) {
    case "ai_filled":
      return field.sourceKind === "document_extraction" && fieldHasResolvedValue(field);
    case "operator":
      return field.sourceKind === "consultant_override" && fieldHasResolvedValue(field);
    case "client":
      return field.sourceKind === "questionnaire_submission" && fieldHasResolvedValue(field);
    case "needs_input":
      return field.readinessState !== "ready" || field.hasConflict || !fieldHasResolvedValue(field);
    default:
      return true;
  }
}

function fieldSourceDescriptor(field: SmartIntakeMatterFormFieldReadiness) {
  switch (field.sourceKind) {
    case "document_extraction":
      return {
        label: "AI extracted",
        tone: "accent" as const,
      };
    case "consultant_override":
      return {
        label: "Case team",
        tone: "neutral" as const,
      };
    case "questionnaire_submission":
      return {
        label: "Client confirmed",
        tone: "success" as const,
      };
    case "system_backfill":
      return {
        label: "Case file",
        tone: "neutral" as const,
      };
    default:
      return null;
  }
}

function compactStrings(values: ReadonlyArray<string | null | undefined | false>) {
  return values.filter((value): value is string => typeof value === "string" && value.trim().length > 0);
}

function formatGenerationTimestamp(value: string | null | undefined) {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat("en-CA", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function buildGeneratedDocumentRows(args: {
  formCode: string;
  generationHistory: readonly SmartIntakeMatterGeneratedArtifactSummary[];
  resolvePdfDownloadHref: (entry: SmartIntakeMatterGeneratedArtifactSummary) => string | null;
}) {
  return args.generationHistory
    .filter((entry) => entry.status === "ready" || entry.status === "ready_with_warnings")
    .map((entry) => {
      const downloadHref = args.resolvePdfDownloadHref(entry);
      if (!downloadHref) {
        return null;
      }

      return {
        entry,
        renderRunId: entry.renderRunId,
        status: entry.status,
        statusLabel: entry.status === "ready_with_warnings" ? "Ready with warnings" : "Ready",
        warningCount: entry.warningCount,
        warningsLabel: entry.warningCount > 0 ? `${entry.warningCount} warning${entry.warningCount === 1 ? "" : "s"}` : "No warnings",
        generatedAtLabel: formatGenerationTimestamp(entry.completedAt ?? entry.queuedAt) ?? "Unknown time",
        downloadHref,
        label: entry.pdfFileName ?? `${args.formCode.toLowerCase()}-filled.pdf`,
        connected: Boolean(entry.extensionConnection),
        connectedAtLabel: formatGenerationTimestamp(entry.extensionConnection?.connectedAt) ?? null,
        connectedByLabel: entry.extensionConnection?.connectedByLabel ?? null,
      } satisfies GeneratedDocumentTableRow;
    })
    .filter((item): item is GeneratedDocumentTableRow => Boolean(item));
}

function renderFieldEditor(props: {
  field: SmartIntakeMatterFormFieldReadiness;
  drafts: Readonly<Record<string, string>>;
  queuedCanonicalPaths: ReadonlySet<string>;
  editorMode: EditorMode;
  busyKey: string | null;
  onEditorModeChange: (mode: EditorMode) => void;
  onSetDraftValue: (canonicalPath: string, value: string) => void;
  onResetDraftValue: (canonicalPath: string) => void;
  onToggleQueuedRequest: (canonicalPath: string) => void;
  onSaveDrafts: () => void | Promise<void>;
}) {
  const draftValue = props.drafts[props.field.canonicalPath];
  const currentValue = draftValue ?? props.field.currentValue ?? "";
  const hasPendingEdit = draftValue !== undefined && currentValue !== (props.field.currentValue ?? "");
  const queued = props.queuedCanonicalPaths.has(props.field.canonicalPath);
  const requestable = props.field.readinessState === "missing" || props.field.hasConflict;

  return (
    <div className="qp-edit-row">
      <div className="qp-edit-inline">
        {props.field.blockingReasons.length > 0 ? (
          <div className="qp-flag-line">
            <div className="qp-flag-av">!</div>
            <div>
              <b>Needs review —</b> {props.field.blockingReasons[0]}
            </div>
          </div>
        ) : null}

        {props.field.helpText ? (
          <div className="qp-prompt">{props.field.helpText}</div>
        ) : null}

        <div style={{ marginBottom: 12 }}>
          <WorkspaceSegmentedControl
            value={props.editorMode}
            onChange={(value) => props.onEditorModeChange(value as EditorMode)}
            options={[
              { value: "fill", label: "Fill now" },
              { value: "request", label: "Request client" },
            ]}
          />
        </div>

        {props.editorMode === "fill" ? (
          <>
            {props.field.inputType === "longtext" ? (
              <textarea
                className="qp-edit-input"
                style={inputStyle()}
                placeholder="Type the answer here…"
                value={currentValue}
                rows={4}
                onChange={(event) => props.onSetDraftValue(props.field.canonicalPath, event.currentTarget.value)}
              />
            ) : (
              <input
                className="qp-edit-input"
                style={inputStyle()}
                placeholder="Type the answer here…"
                value={currentValue}
                onChange={(event) => props.onSetDraftValue(props.field.canonicalPath, event.currentTarget.value)}
              />
            )}
            <div className="qp-edit-actions">
              <span className="hint">
                {hasPendingEdit ? "Will save as consultant-confirmed bank value." : "Edit this answer or pick from existing values below."}
              </span>
              {hasPendingEdit ? (
                <button type="button" className="btn btn-ghost" onClick={() => props.onResetDraftValue(props.field.canonicalPath)}>
                  Reset
                </button>
              ) : null}
              <button
                type="button"
                className="btn btn-primary"
                disabled={!hasPendingEdit || Boolean(props.busyKey)}
                onClick={() => void props.onSaveDrafts()}
              >
                {props.busyKey === "save_operator_answers" ? "Saving..." : "Save to bank"}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="qp-request-line">
              <MessageSquareMore size={14} strokeWidth={1.8} />
              <span>
                {requestable
                  ? "Queue this question for the next Smart Intake follow-up. The client’s response will flow back into the canonical bank."
                  : "This field already has a resolved value, so it does not need to be requested from the client."}
              </span>
            </div>
            <div className="qp-edit-actions">
              <span className="hint">
                {queued ? "This field is queued for the outgoing follow-up." : "Request only the fields you actually want to send."}
              </span>
              <button
                type="button"
                className={queued ? "btn btn-ghost" : "btn btn-magic-fill"}
                disabled={!requestable}
                onClick={() => props.onToggleQueuedRequest(props.field.canonicalPath)}
              >
                {queued ? "Remove from request" : "Queue request"}
              </button>
            </div>
          </>
        )}

        {props.field.conflictOptions.length > 0 ? (
          <div style={{ marginTop: 12 }} className="grid gap-2">
            <div className="text-[11px] uppercase tracking-[0.04em]" style={{ color: "var(--color-bfn-ink-3)" }}>
              Choose from existing answers
            </div>
            <div className="flex flex-wrap gap-2">
              {props.field.conflictOptions.map((option) => (
                <button
                  key={`${props.field.canonicalPath}:${option.answerKey}`}
                  type="button"
                  onClick={() => props.onSetDraftValue(props.field.canonicalPath, option.inputValue ?? option.displayValue ?? "")}
                  className="rounded-full border px-3 py-2 text-left text-[12px]"
                  style={{
                    borderColor: "var(--color-bfn-line-2)",
                    background: "var(--color-bfn-surface)",
                    color: "var(--color-bfn-ink)",
                  }}
                >
                  {option.displayValue ?? option.inputValue ?? "Select value"}
                  <span style={{ color: "var(--color-bfn-ink-3)" }}>{` · ${option.sourceLabels.join(" · ")}`}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function renderFieldTable(props: {
  detail: SmartIntakeMatterFormGenerationDetail;
  drafts: Readonly<Record<string, string>>;
  queuedCanonicalPaths: ReadonlySet<string>;
  editingFieldPath: string | null;
  editorMode: EditorMode;
  tableFilter: TableFilter;
  busyKey: string | null;
  onToggleField: (canonicalPath: string, mode: EditorMode) => void;
  onEditorModeChange: (mode: EditorMode) => void;
  onTableFilterChange: (filter: TableFilter) => void;
  onSetDraftValue: (canonicalPath: string, value: string) => void;
  onResetDraftValue: (canonicalPath: string) => void;
  onToggleQueuedRequest: (canonicalPath: string) => void;
  onSaveDrafts: () => void | Promise<void>;
}) {
  const filteredFields = props.detail.allFields.filter((field) => fieldMatchesTableFilter(field, props.tableFilter));
  const aiFilledCount = props.detail.allFields.filter((field) => fieldMatchesTableFilter(field, "ai_filled")).length;
  const operatorCount = props.detail.allFields.filter((field) => fieldMatchesTableFilter(field, "operator")).length;
  const clientCount = props.detail.allFields.filter((field) => fieldMatchesTableFilter(field, "client")).length;
  const needsInputCount = props.detail.allFields.filter((field) => fieldMatchesTableFilter(field, "needs_input")).length;

  const rows = filteredFields.map((field) => {
    const state = fieldRowState(field, props.queuedCanonicalPaths);
    const isEditing = props.editingFieldPath === field.canonicalPath;
    const reqCls = field.required ? "req-required" : "req-optional";
    const reqLabel = field.required ? "Required" : "Optional";
    const sourceDescriptor = fieldSourceDescriptor(field);
    const displayValue = fieldDisplayValue(field, props.drafts[field.canonicalPath], props.queuedCanonicalPaths);

    return (
      <Fragment key={field.canonicalPath}>
        <div
          className={`qp-row ${state} ${isEditing ? "editing" : ""}`}
          role="row"
          onClick={() => props.onToggleField(field.canonicalPath, state === "mapped" ? "fill" : state === "requested" ? "request" : field.readinessState === "ready" ? "fill" : "request")}
        >
          <div className="qp-grid-cell col-question" role="cell">
            <div className="qp-question-row">
              <span className="qp-status-dot" />
              <div className="qp-question">{field.label}</div>
            </div>
            <div className="qp-q-meta">
              <span className={reqCls}>{reqLabel}</span>
              <span className="meta-sep">·</span>
              <span>{field.sourceLabel ?? "No bank value yet"}</span>
              {sourceDescriptor ? (
                <>
                  <span className="meta-sep">·</span>
                  <span>{sourceDescriptor.label}</span>
                </>
              ) : null}
              {field.sourceKind === "document_extraction" && field.extractedConfidence !== null ? (
                <>
                  <span className="meta-sep">·</span>
                  <span>{`${Math.round(field.extractedConfidence * 100)}% confidence`}</span>
                </>
              ) : null}
            </div>
          </div>
          <div className="qp-grid-cell col-answer" role="cell">
            <div className={`qp-answer ${displayValue.className}`} title={displayValue.title}>
              {displayValue.value}
            </div>
          </div>
          <div className="qp-grid-cell col-mapping" role="cell">
            <span className="qp-mapping-pill" title={field.canonicalPath}>
              {field.canonicalPath}
            </span>
          </div>
          <div className="qp-grid-cell col-type" role="cell">
            <span className="qp-type-label">{inputTypeLabel(field)}</span>
          </div>
        </div>
        {isEditing ? (
          renderFieldEditor({
            field,
            drafts: props.drafts,
            queuedCanonicalPaths: props.queuedCanonicalPaths,
            editorMode: props.editorMode,
            busyKey: props.busyKey,
            onEditorModeChange: props.onEditorModeChange,
            onSetDraftValue: props.onSetDraftValue,
            onResetDraftValue: props.onResetDraftValue,
            onToggleQueuedRequest: props.onToggleQueuedRequest,
            onSaveDrafts: props.onSaveDrafts,
          })
        ) : null}
      </Fragment>
    );
  });

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>
          Showing <b style={{ color: "var(--color-bfn-ink)" }}>{filteredFields.length}</b> of{" "}
          <b style={{ color: "var(--color-bfn-ink)" }}>{props.detail.allFields.length}</b> fields
        </div>
        <div className="min-w-[min(100%,520px)] max-w-full">
          <WorkspaceSegmentedControl
            value={props.tableFilter}
            onChange={(value) => props.onTableFilterChange(value as TableFilter)}
            options={[
              { value: "all", label: "All" },
              { value: "ai_filled", label: `AI filled${aiFilledCount > 0 ? ` (${aiFilledCount})` : ""}` },
              { value: "operator", label: `Case team${operatorCount > 0 ? ` (${operatorCount})` : ""}` },
              { value: "client", label: `Client${clientCount > 0 ? ` (${clientCount})` : ""}` },
              { value: "needs_input", label: `Needs input${needsInputCount > 0 ? ` (${needsInputCount})` : ""}` },
            ]}
          />
        </div>
      </div>

      {filteredFields.length === 0 ? (
        <div className="rounded-[12px] border px-4 py-8 text-center text-[12.5px]" style={{ borderColor: "var(--color-bfn-line)", background: "var(--color-bfn-surface)" }}>
          <div style={{ color: "var(--color-bfn-ink)" }}>No fields match this filter.</div>
          <div className="mt-1" style={{ color: "var(--color-bfn-ink-3)" }}>
            Switch back to <b style={{ color: "var(--color-bfn-ink)" }}>All</b> or process more documents to populate AI-derived answers.
          </div>
        </div>
      ) : (
        <div className="qp-table-wrap">
          <div className="qp-grid-table" role="table" aria-label="Form field mapping review">
            <div className="qp-grid-head" role="rowgroup">
              <div className="qp-grid-head-row" role="row">
                <div className="qp-grid-head-cell col-question" role="columnheader">Question</div>
                <div className="qp-grid-head-cell col-answer" role="columnheader">Answer</div>
                <div className="qp-grid-head-cell col-mapping" role="columnheader">Mapping</div>
                <div className="qp-grid-head-cell col-type" role="columnheader">Type</div>
              </div>
            </div>
            <div className="qp-grid-body" role="rowgroup">{rows}</div>
          </div>
        </div>
      )}
    </div>
  );
}

function renderPreview(props: {
  detail: SmartIntakeMatterFormGenerationDetail;
  selectedPersonLabel: string | null;
  drafts: Readonly<Record<string, string>>;
  queuedCanonicalPaths: ReadonlySet<string>;
}) {
  return (
    <div className="qp-preview-wrap">
      <div className="qp-preview-bar">
        <div className="qp-preview-bar-l">
          <Eye size={13} strokeWidth={1.7} style={{ color: "var(--color-bfn-ink-3)" }} />
          <span>
            Preview as it will appear · <b>{props.detail.summary.resolvedCount}/{props.detail.allFields.length}</b> fields populated
          </span>
        </div>
      </div>
      <div className="preview-frame">
        <div className="preview-eyebrow">{props.detail.summary.officialFormCode} · Matter bank generation</div>
        <h1 className="preview-title">{props.detail.summary.title}</h1>
        <p className="preview-desc">
          Review the selected family member’s canonical answers before generating the final form PDF.
        </p>
        <div className="preview-meta">
          <span>Version <b>{props.detail.summary.versionLabel}</b></span>
          {props.selectedPersonLabel ? (
            <>
              <span className="sep">·</span>
              <span>{props.selectedPersonLabel}</span>
            </>
          ) : null}
          <span className="sep">·</span>
          <span>{props.detail.sourceRequests.length} source request{props.detail.sourceRequests.length === 1 ? "" : "s"}</span>
        </div>

        {props.detail.allFields.map((field) => {
          const draftValue = props.drafts[field.canonicalPath];
          const displayValue = fieldDisplayValue(field, draftValue, props.queuedCanonicalPaths);
          return (
            <div key={field.canonicalPath} className="preview-q">
              <div className="preview-q-num">
                <span>{field.canonicalPath}</span>
              </div>
              <div className="preview-q-label">
                {field.label}
                {field.required ? <span className="preview-q-required">*</span> : null}
              </div>
              {field.helpText ? (
                <div className="preview-q-help">{field.helpText}</div>
              ) : null}
              <div className={`preview-q-value ${displayValue.className}`}>{displayValue.value}</div>
            </div>
          );
        })}

        <div className="preview-foot">
          <span>
            <b>{props.detail.summary.resolvedCount}</b> of <b>{props.detail.allFields.length}</b> fields complete · {computeCoveragePercent(props.detail.summary)}%
          </span>
          <span style={{ fontSize: 11 }}>Smart Intake matter bank</span>
        </div>
      </div>
    </div>
  );
}

function renderGeneratedDocumentsPanel(props: {
  officialFormCode: string;
  rows: readonly GeneratedDocumentTableRow[];
  activeGeneratedRuns: readonly SmartIntakeMatterGeneratedArtifactSummary[];
  failedGeneratedRuns: readonly SmartIntakeMatterGeneratedArtifactSummary[];
  connectToServerBusyOutputId?: string | null;
  browserExtensionPairing?: MatterFormBrowserExtensionPairingState | null;
  browserExtensionPairingBusy?: boolean;
  onConnectToServer?: ((entry: SmartIntakeMatterGeneratedArtifactSummary) => void | Promise<void>) | null;
  onStartBrowserExtensionPairing?: (() => void | Promise<void>) | null;
}) {
  const headerActions = (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {props.onStartBrowserExtensionPairing ? (
        <button
          type="button"
          className="btn inline-flex items-center gap-2"
          disabled={props.browserExtensionPairingBusy}
          onClick={() => void props.onStartBrowserExtensionPairing?.()}
        >
          {props.browserExtensionPairingBusy ? "Starting pairing..." : "Start pairing"}
        </button>
      ) : null}
      {props.activeGeneratedRuns.length > 0 ? (
        <SmartIntakeStatusBadge tone="warning" label={`${props.activeGeneratedRuns.length} generating`} />
      ) : null}
      {props.failedGeneratedRuns.length > 0 ? (
        <SmartIntakeStatusBadge tone="warning" label={`${props.failedGeneratedRuns.length} failed`} />
      ) : null}
    </div>
  );

  return (
    props.rows.length > 0 ? (
      <div className="grid gap-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="grid gap-2">
            <div className="matter-form-header-kicker">
              {props.officialFormCode}
              <span className="dot" />
              Matter bank generation
            </div>
            <h2 className="text-[22px] font-semibold tracking-[-0.024em]" style={{ color: "var(--color-bfn-ink)" }}>
              Generated documents
            </h2>
            <p className="max-w-[72ch] text-[13px] leading-[1.6]" style={{ color: "var(--color-bfn-ink-3)" }}>
              Download completed official IRCC packets produced from this matter-bank form run history.
            </p>
          </div>
          {headerActions}
        </div>

        {props.browserExtensionPairing ? (
          <div
            className="grid gap-3 rounded-[16px] border px-5 py-4"
            style={{ borderColor: "rgba(23, 32, 51, 0.14)", background: "rgba(23, 32, 51, 0.03)" }}
          >
            <div className="grid gap-1">
              <div className="text-[12px] font-semibold uppercase tracking-[0.08em]" style={{ color: "var(--color-bfn-ink-3)" }}>
                Browser extension pairing
              </div>
              <div className="text-[13px] leading-[1.6]" style={{ color: "var(--color-bfn-ink)" }}>
                This pairing code binds the extension to the currently open case. You will still choose the specific family member inside Chrome before filling any IRCC page.
              </div>
              <div className="text-[12px] leading-[1.6]" style={{ color: "var(--color-bfn-ink-3)" }}>
                Pairing code {props.browserExtensionPairing.pairingCode}
                {formatGenerationTimestamp(props.browserExtensionPairing.pairingExpiresAt)
                  ? ` · expires ${formatGenerationTimestamp(props.browserExtensionPairing.pairingExpiresAt)}`
                  : ""}
              </div>
            </div>

            <label className="grid gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em]" style={{ color: "var(--color-bfn-ink-3)" }}>
                Paste into extension
              </span>
              <textarea
                readOnly
                value={props.browserExtensionPairing.pairingPayload}
                rows={2}
                className="w-full rounded-[12px] border px-3 py-2 text-[12px]"
                style={{
                  borderColor: "rgba(23, 32, 51, 0.12)",
                  background: "rgba(255, 255, 255, 0.92)",
                  color: "var(--color-bfn-ink)",
                }}
              />
            </label>
          </div>
        ) : null}

        <div
          className="overflow-hidden rounded-[16px] border"
          style={{ borderColor: "var(--color-bfn-line)", background: "var(--color-bfn-surface)" }}
        >
          <table className="w-full border-collapse text-left">
            <thead style={{ background: "var(--color-bfn-surface-alt)" }}>
              <tr>
                <th className="px-5 py-3 text-[10.5px] font-semibold uppercase tracking-[0.08em]" style={{ color: "var(--color-bfn-ink-3)" }}>
                  Document
                </th>
                <th className="px-5 py-3 text-[10.5px] font-semibold uppercase tracking-[0.08em]" style={{ color: "var(--color-bfn-ink-3)" }}>
                  Generated
                </th>
                <th className="px-5 py-3 text-[10.5px] font-semibold uppercase tracking-[0.08em]" style={{ color: "var(--color-bfn-ink-3)" }}>
                  Status
                </th>
                <th className="px-5 py-3 text-[10.5px] font-semibold uppercase tracking-[0.08em]" style={{ color: "var(--color-bfn-ink-3)" }}>
                  Warnings
                </th>
                <th className="px-5 py-3 text-[10.5px] font-semibold uppercase tracking-[0.08em]" style={{ color: "var(--color-bfn-ink-3)" }}>
                  Connect to server
                </th>
                <th className="px-5 py-3 text-right text-[10.5px] font-semibold uppercase tracking-[0.08em]" style={{ color: "var(--color-bfn-ink-3)" }}>
                  Action
                </th>
              </tr>
            </thead>
            <tbody>
              {props.rows.map((row, index) => (
                <tr
                  key={row.renderRunId}
                  style={{
                    borderTop: index === 0 ? "none" : "0.5px solid var(--color-bfn-line)",
                    background: row.connected ? "rgba(77, 163, 114, 0.05)" : undefined,
                  }}
                >
                  <td className="px-5 py-4 align-top">
                    <div className="grid gap-1">
                      <div className="text-[13px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
                        {row.label}
                      </div>
                      <div className="font-mono text-[11px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                        Run {row.renderRunId.slice(0, 8)}
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 align-top text-[12.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                    {row.generatedAtLabel}
                  </td>
                  <td className="px-5 py-4 align-top">
                    <SmartIntakeStatusBadge
                      tone={row.status === "ready_with_warnings" ? "warning" : "success"}
                      label={row.statusLabel}
                    />
                  </td>
                  <td className="px-5 py-4 align-top text-[12.5px]" style={{ color: row.warningCount > 0 ? "#8A5A00" : "var(--color-bfn-ink-3)" }}>
                    {row.warningsLabel}
                  </td>
                  <td className="px-5 py-4 align-top">
                    {props.onConnectToServer ? (
                      <div className="grid justify-start gap-2">
                        <button
                          type="button"
                          className="btn inline-flex items-center gap-2"
                          disabled={row.connected || props.connectToServerBusyOutputId === row.entry.pdfOutputId || !row.entry.pdfOutputId}
                          onClick={() => void props.onConnectToServer?.(row.entry)}
                          aria-label={row.connected ? "Connected to server" : "Connect to server"}
                        >
                          {props.connectToServerBusyOutputId === row.entry.pdfOutputId
                            ? "Connecting..."
                            : row.connected
                              ? "Connected"
                              : "Connect"}
                        </button>
                        {row.connectedAtLabel ? (
                          <div className="text-[11px] leading-[1.5]" style={{ color: "var(--color-bfn-ink-3)" }}>
                            Linked {row.connectedAtLabel}{row.connectedByLabel ? ` · ${row.connectedByLabel}` : ""}
                          </div>
                        ) : null}
                      </div>
                    ) : (
                      <span className="text-[12px]" style={{ color: "var(--color-bfn-ink-4)" }}>
                        Unavailable
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-4 text-right align-top">
                    <a className="btn inline-flex items-center gap-2" href={row.downloadHref} download={row.label}>
                      <Download className="icon" />
                      Download PDF
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    ) : (
      <div className="grid gap-5">
        <div className="grid gap-2">
          <div className="matter-form-header-kicker">
            {props.officialFormCode}
            <span className="dot" />
            Matter bank generation
          </div>
          {headerActions}
        </div>
        <div className="rounded-[16px] border px-5 py-10 text-center" style={{ borderColor: "var(--color-bfn-line)", background: "var(--color-bfn-surface-alt)" }}>
          <div className="text-[14px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
            No generated PDFs yet
          </div>
          <div className="mt-2 text-[12.5px] leading-[1.55]" style={{ color: "var(--color-bfn-ink-3)" }}>
            Run generation on this form and the completed PDF will appear here automatically.
          </div>
        </div>
      </div>
    )
  );
}

function drawerSidebarRail(props: {
  allowInlineFormSelection: boolean;
  forms: readonly SmartIntakeMatterFormReadinessSummary[];
  selectedFormId: string | null;
  busyKey: string | null;
  onSelectForm: (formTemplateVersionId: string) => void | Promise<void>;
}) {
  return (
    <div className="grid content-start gap-3">
      {props.allowInlineFormSelection ? (
        <div className="grid gap-2">
          <div className="px-1 text-[10px] uppercase tracking-[0.08em]" style={{ color: "var(--color-bfn-ink-3)" }}>
            Forms
          </div>
          {props.forms.map((form) => {
            const active = form.formTemplateVersionId === props.selectedFormId;
            const busy = props.busyKey === `load:${form.formTemplateVersionId}`;
            return (
              <button
                key={form.formTemplateVersionId}
                type="button"
                onClick={() => void props.onSelectForm(form.formTemplateVersionId)}
                className="grid gap-1.5 rounded-[10px] border px-3 py-2.5 text-left transition"
                style={{
                  borderColor: active ? "var(--color-bfn-ink)" : "var(--color-bfn-line)",
                  background: active ? "var(--color-bfn-surface)" : "transparent",
                  opacity: busy ? 0.72 : 1,
                }}
              >
                <div className="flex items-center gap-2">
                  <SmartIntakeSourceTag label={form.officialFormCode.startsWith("IMM") || form.officialFormCode.startsWith("Schedule") ? "IRCC" : "MAPLE"} />
                  <span className="font-mono text-[10px] uppercase tracking-[0.02em]" style={{ color: "var(--color-bfn-ink-3)" }}>
                    {form.officialFormCode}
                  </span>
                </div>
                <div className="text-[13px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
                  {form.title}
                </div>
                <div className="text-[11.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                  {form.versionLabel}
                </div>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function drawerHeaderTabs(props: {
  activePanel: DrawerPanel;
  onSelectPanel: (panel: DrawerPanel) => void;
}) {
  return (
    <div className="drawer-header-tabs" role="tablist" aria-label="Document generation workspace">
      <button
        type="button"
        role="tab"
        aria-selected={props.activePanel === "form"}
        aria-label="Open form workspace"
        onClick={() => props.onSelectPanel("form")}
        className="drawer-header-tab"
        data-active={props.activePanel === "form" ? "true" : "false"}
      >
        Form
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={props.activePanel === "generated_documents"}
        aria-label="Open generated documents"
        onClick={() => props.onSelectPanel("generated_documents")}
        className="drawer-header-tab"
        data-active={props.activePanel === "generated_documents" ? "true" : "false"}
      >
        Generated documents
      </button>
    </div>
  );
}

export function MatterFormGenerationDrawer(props: MatterFormGenerationDrawerProps) {
  const setupError = props.setupError ?? null;
  const allowInlineFormSelection = props.allowInlineFormSelection ?? true;
  const [activePanel, setActivePanel] = useState<DrawerPanel>("form");
  const [viewMode, setViewMode] = useState<ViewMode>("edit");
  const [editingFieldPath, setEditingFieldPath] = useState<string | null>(null);
  const [editorMode, setEditorMode] = useState<EditorMode>("fill");
  const [tableFilter, setTableFilter] = useState<TableFilter>("all");
  const [queuedCanonicalPaths, setQueuedCanonicalPaths] = useState<Set<string>>(new Set());

  const resetDrawerState = () => {
    setActivePanel("form");
    setViewMode("edit");
    setEditingFieldPath(null);
    setEditorMode("fill");
    setTableFilter("all");
    setQueuedCanonicalPaths(new Set());
  };

  useEffect(() => {
    if (!props.open) {
      let cancelled = false;
      queueMicrotask(() => {
        if (!cancelled) {
          resetDrawerState();
        }
      });

      return () => {
        cancelled = true;
      };
    }
    return undefined;
  }, [props.open]);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) {
        resetDrawerState();
      }
    });

    return () => {
      cancelled = true;
    };
  }, [props.selectedFormId]);

  const selectedSummary = props.selectedDetail?.summary
    ?? props.forms.find((form) => form.formTemplateVersionId === props.selectedFormId)
    ?? null;
  const queuedCount = queuedCanonicalPaths.size;
  const requestableFields = props.selectedDetail?.allFields.filter((field) => field.readinessState === "missing" || field.hasConflict) ?? [];
  const canGenerate = Boolean(selectedSummary?.readyToGenerate);
  const detail = props.selectedDetail;

  function resolvePdfDownloadHref(entry: SmartIntakeMatterGeneratedArtifactSummary) {
    return props.buildPdfDownloadHref?.(entry) ?? entry.pdfSignedUrl;
  }

  const generatedDocumentRows = selectedSummary
    ? buildGeneratedDocumentRows({
        formCode: selectedSummary.officialFormCode,
        generationHistory: detail?.generationHistory ?? [],
        resolvePdfDownloadHref,
      })
    : [];
  const activeGeneratedRuns = detail?.generationHistory.filter((entry) => entry.status === "generating") ?? [];
  const failedGeneratedRuns = detail?.generationHistory.filter((entry) => entry.status === "failed" || entry.status === "stale") ?? [];
  const hasSelectedForm = Boolean(selectedSummary);
  const showSetupEmptyState = Boolean(setupError) && props.forms.length === 0 && !selectedSummary;

  if (!props.open) {
    return null;
  }

  async function handleSendQueuedRequests() {
    if (queuedCanonicalPaths.size === 0) {
      return;
    }
    await props.onSubmitAction("request_missing", {
      canonicalPaths: [...queuedCanonicalPaths],
    });
    setQueuedCanonicalPaths(new Set());
    setEditingFieldPath(null);
  }

  async function handleRequestAllMissing() {
    const nextSet = new Set(
      requestableFields
        .map((field) => field.canonicalPath),
    );
    setQueuedCanonicalPaths(nextSet);
  }

  return (
    <>
      <button
        type="button"
        aria-label="Close document generation drawer"
        onClick={props.onClose}
        className="fixed inset-0 z-40"
        style={{ background: "rgba(10,10,8,0.36)", backdropFilter: "blur(3px)" }}
      />
      <aside
        className="fixed inset-y-0 right-0 z-50 flex w-[min(1180px,96vw)] flex-col border-l"
        style={{
          background: "var(--color-bfn-bg)",
          borderColor: "var(--color-bfn-line-2)",
          boxShadow: "-24px 0 64px rgba(10,10,8,0.10)",
        }}
      >
        <div className="flex items-center justify-between border-b px-5 py-2.5" style={{ borderColor: "var(--color-bfn-line)" }}>
          <div className="flex min-w-0 items-center gap-3 text-[12.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
            <button
              type="button"
              onClick={props.onClose}
              className="grid h-7 w-7 place-items-center rounded-[6px] transition hover:bg-[var(--color-bfn-surface-hover)]"
              style={{ color: "var(--color-bfn-ink-3)" }}
            >
              <X size={15} strokeWidth={1.8} />
            </button>
            <div className="flex items-center gap-2">
              <button type="button" style={{ color: "var(--color-bfn-ink-3)" }} onClick={props.onClose}>
                Generate
              </button>
              {selectedSummary ? (
                <>
                  <span style={{ color: "var(--color-bfn-ink-4)" }}>/</span>
                  <span style={{ color: "var(--color-bfn-ink)", fontWeight: 500 }}>
                    {activePanel === "generated_documents" ? "Generated documents" : selectedSummary.officialFormCode}
                  </span>
                </>
              ) : null}
            </div>
          </div>
          <div className="flex flex-1 justify-center px-4">
            {drawerHeaderTabs({
              activePanel,
              onSelectPanel: setActivePanel,
            })}
          </div>
          <div className="flex items-center gap-2">
            <span
              className="inline-flex items-center rounded-[4px] border px-2 py-0.5 text-[10.5px]"
              style={{
                background: "var(--color-bfn-surface)",
                borderColor: "var(--color-bfn-line-2)",
                color: "var(--color-bfn-ink-3)",
              }}
            >
              esc
            </span>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
          {props.feedback ? (
            <div className="mb-4 rounded-[8px] border px-4 py-3 text-[12.5px]" style={{ borderColor: "var(--color-bfn-line)", background: "var(--color-bfn-surface)", color: "var(--color-bfn-ink)" }}>
              {props.feedback}
            </div>
          ) : null}

          {showSetupEmptyState && setupError ? (
            <div className="grid gap-5 rounded-[14px] border p-6" style={{ borderColor: "var(--color-bfn-line)", background: "var(--color-bfn-surface)" }}>
              <div className="grid gap-2">
                <div className="text-[11px] uppercase tracking-[0.04em]" style={{ color: "var(--color-bfn-ink-3)" }}>
                  Environment setup
                </div>
                <div className="text-[24px] font-semibold tracking-[-0.03em]" style={{ color: "var(--color-bfn-ink)" }}>
                  Finish the Smart Intake document stack
                </div>
                <div className="max-w-[72ch] text-[13px] leading-[1.7]" style={{ color: "var(--color-bfn-ink-3)" }}>
                  {setupError.code === "schema_missing"
                    ? "This matter-bank generation surface is ready, but the environment still needs the Smart Intake/XFA schema rollout or bank bootstrap before form readiness can load."
                    : setupError.message}
                </div>
              </div>
              {setupError.missingTables.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {setupError.missingTables.map((table) => (
                    <span
                      key={table}
                      className="rounded-full border px-3 py-2 text-[11px]"
                      style={{ borderColor: "var(--color-bfn-line)", background: "var(--color-bfn-surface-alt)", color: "var(--color-bfn-ink-2)" }}
                    >
                      public.{table}
                    </span>
                  ))}
                </div>
              ) : null}
              <div className="grid gap-2 rounded-[12px] border p-4" style={{ borderColor: "var(--color-bfn-line)", background: "var(--color-bfn-surface-alt)" }}>
                {[
                  "Apply migrations 145, 146, 149, 150, and 151 in this environment.",
                  "Refresh the PostgREST schema cache after the rollout.",
                  "Import the Smart Intake bank and XFA catalog data for the tenant.",
                ].map((step) => (
                  <div key={step} className="text-[12.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                    {step}
                  </div>
                ))}
              </div>
              {props.onRetry ? (
                <div>
                  <SmartIntakeActionButton
                    tone="primary"
                    disabled={props.busyKey === "load:forms"}
                    onClick={() => void props.onRetry?.()}
                  >
                    {props.busyKey === "load:forms" ? "Retrying..." : "Retry"}
                  </SmartIntakeActionButton>
                </div>
              ) : null}
            </div>
              ) : (
            <div className={`grid gap-6 ${allowInlineFormSelection ? "lg:grid-cols-[220px_minmax(0,1fr)]" : ""}`}>
              {allowInlineFormSelection ? drawerSidebarRail({
                  allowInlineFormSelection,
                  forms: props.forms,
                  selectedFormId: props.selectedFormId,
                  busyKey: props.busyKey,
                  onSelectForm: props.onSelectForm,
                }) : null}

              <div className="min-w-0">
                {setupError ? (
                  <div className="mb-4 rounded-[12px] border px-4 py-4" style={{ borderColor: "rgba(176,115,0,0.18)", background: "var(--color-bfn-warn-soft)" }}>
                    <div className="text-[13px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
                      {setupError.code === "schema_missing"
                        ? "Smart Intake/XFA setup is incomplete in this environment."
                        : setupError.status === 401 || setupError.status === 403
                          ? "Operator access is required to use document generation."
                          : "Document generation tools could not load."}
                    </div>
                    <div className="mt-1 text-[12.5px] leading-[1.55]" style={{ color: "var(--color-bfn-ink-3)" }}>
                      {setupError.message}
                    </div>
                  </div>
                ) : null}

                {hasSelectedForm && selectedSummary ? (
                  activePanel === "generated_documents" ? (
                    renderGeneratedDocumentsPanel({
                      officialFormCode: selectedSummary.officialFormCode,
                      rows: generatedDocumentRows,
                      activeGeneratedRuns,
                      failedGeneratedRuns,
                      connectToServerBusyOutputId: props.connectToServerBusyOutputId ?? null,
                      browserExtensionPairing: props.browserExtensionPairing ?? null,
                      browserExtensionPairingBusy: props.browserExtensionPairingBusy ?? false,
                      onConnectToServer: props.onConnectToServer ?? null,
                      onStartBrowserExtensionPairing: props.onStartBrowserExtensionPairing ?? null,
                    })
                  ) : (
                  <>
                    <div className="matter-form-header-card">
                      <div className="matter-form-header-row">
                        <div className="matter-form-header-main">
                          <div className="matter-form-header-kicker">
                            {selectedSummary.officialFormCode}
                            <span className="dot" />
                            Matter bank generation
                          </div>
                          <h2 className="matter-form-header-title">{selectedSummary.title}</h2>
                          <p className="matter-form-header-desc">
                            Review the Smart Intake-mapped client bank, fill the remaining gaps, request targeted follow-up where needed, then generate the final PDF.
                          </p>
                        </div>
                        <div className="matter-form-header-actions">
                          {requestableFields.length > 0 ? (
                            <button type="button" className="btn btn-request-all" onClick={() => void handleRequestAllMissing()}>
                              <MessageSquareMore className="icon" />
                              Request all
                            </button>
                          ) : null}
                          <button type="button" className="btn" onClick={() => setViewMode((current) => current === "edit" ? "preview" : "edit")}>
                            <Eye className="icon" />
                            {viewMode === "edit" ? "Preview" : "Back to edit"}
                          </button>
                          <button type="button" className="btn" disabled={Boolean(props.busyKey)} onClick={() => void props.onSubmitAction("process_documents")}>
                            <RefreshCw className="icon" />
                            {props.busyKey === "process_documents" ? "Processing..." : "Process documents"}
                          </button>
                          <button type="button" className="btn btn-primary" disabled={!canGenerate || Boolean(props.busyKey)} onClick={() => void props.onSubmitAction("generate")}>
                            <Sparkles className="icon" />
                            {props.busyKey === "generate" ? "Generating..." : "Generate PDF"}
                          </button>
                        </div>
                      </div>
                    </div>

                    {queuedCount > 0 ? (
                      <div className="qp-bulk">
                        <div className="qp-bulk-l">
                          <div className="qp-bulk-icon">
                            <MessageSquareMore size={11} strokeWidth={2} />
                          </div>
                          <div className="qp-bulk-text">
                            <b>{queuedCount} field{queuedCount === 1 ? "" : "s"}</b> queued to send as a Smart Intake follow-up
                          </div>
                        </div>
                        <div className="qp-bulk-actions">
                          <button
                            type="button"
                            className="qp-bulk-btn ghost"
                            onClick={() => setQueuedCanonicalPaths(new Set())}
                          >
                            Clear
                          </button>
                          <button
                            type="button"
                            className="qp-bulk-btn"
                            disabled={Boolean(props.busyKey)}
                            onClick={() => void handleSendQueuedRequests()}
                          >
                            {props.busyKey === "request_missing" ? "Sending..." : "Send intake"}
                          </button>
                        </div>
                      </div>
                    ) : null}

                    {selectedSummary.blockingReasons.length > 0 ? (
                      <div className="mb-4 grid gap-1">
                        {selectedSummary.blockingReasons.map((reason) => (
                          <div key={reason} className="text-[12.5px]" style={{ color: "#8A5A00" }}>
                            {reason}
                          </div>
                        ))}
                      </div>
                    ) : null}

                    {detail ? (
                      viewMode === "preview" ? (
                        renderPreview({
                          detail,
                          selectedPersonLabel: props.selectedPersonLabel ?? null,
                          drafts: props.drafts,
                          queuedCanonicalPaths,
                        })
                      ) : (
                        renderFieldTable({
                          detail,
                          drafts: props.drafts,
                          queuedCanonicalPaths,
                          editingFieldPath,
                          editorMode,
                          tableFilter,
                          busyKey: props.busyKey,
                          onToggleField: (canonicalPath, mode) => {
                            setEditingFieldPath((current) => current === canonicalPath ? null : canonicalPath);
                            setEditorMode(mode);
                          },
                          onEditorModeChange: setEditorMode,
                          onTableFilterChange: setTableFilter,
                          onSetDraftValue: props.onSetDraftValue,
                          onResetDraftValue: props.onResetDraftValue,
                          onToggleQueuedRequest: (canonicalPath) => {
                            setQueuedCanonicalPaths((current) => {
                              const next = new Set(current);
                              if (next.has(canonicalPath)) {
                                next.delete(canonicalPath);
                              } else {
                                next.add(canonicalPath);
                              }
                              return next;
                            });
                          },
                          onSaveDrafts: () => props.onSubmitAction("save_operator_answers"),
                        })
                      )
                    ) : (
                      <div className="rounded-[14px] border px-4 py-10 text-center text-[13px]" style={{ borderColor: "var(--color-bfn-line)", background: "var(--color-bfn-surface)" }}>
                        <Search size={16} strokeWidth={1.8} style={{ color: "var(--color-bfn-ink-3)", margin: "0 auto 10px" }} />
                        <div style={{ color: "var(--color-bfn-ink)" }}>Loading form detail…</div>
                      </div>
                    )}

                  </>
                  )
                ) : (
                  <div className="rounded-[14px] border p-6" style={{ borderColor: "var(--color-bfn-line)", background: "var(--color-bfn-surface)" }}>
                    <div className="text-[18px] font-medium tracking-[-0.02em]" style={{ color: "var(--color-bfn-ink)" }}>
                      Select a form
                    </div>
                    <div className="mt-2 max-w-[60ch] text-[13px] leading-[1.6]" style={{ color: "var(--color-bfn-ink-3)" }}>
                      Choose one of the Smart Intake-backed forms to inspect question mappings, confirm what the client bank already covers, and fill or request the rest.
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </aside>

      <style jsx global>{`
        .drawer-header-tabs {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          min-width: 0;
          padding: 3px;
          border-radius: 999px;
          border: 1px solid var(--color-bfn-line);
          background: var(--color-bfn-surface-alt);
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.55);
        }
        .drawer-header-tab {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 30px;
          border: none;
          background: transparent;
          border-radius: 999px;
          padding: 0 14px;
          color: var(--color-bfn-ink-3);
          font-size: 12.5px;
          font-weight: 500;
          letter-spacing: -0.01em;
          transition: color 120ms ease, background 120ms ease, box-shadow 120ms ease;
          white-space: nowrap;
        }
        .drawer-header-tab:hover {
          background: rgba(255,255,255,0.55);
          color: var(--color-bfn-ink);
        }
        .drawer-header-tab[data-active="true"] {
          background: var(--color-bfn-surface);
          color: var(--color-bfn-ink);
          font-weight: 600;
          box-shadow: 0 0 0 0.5px var(--color-bfn-line-2), 0 1px 2px rgba(27,27,24,0.06);
        }
        .drawer-header-tab::after {
          display: none;
        }
        .matter-form-header-card {
          display: grid;
          gap: 0;
          margin-bottom: 20px;
          padding: 0;
        }
        .matter-form-header-row {
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto;
          gap: 20px;
          align-items: start;
        }
        .matter-form-header-main {
          min-width: 0;
          display: grid;
          gap: 6px;
          padding-top: 2px;
        }
        .matter-form-header-kicker {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 10.5px;
          color: var(--color-bfn-ink-3);
          text-transform: uppercase;
          letter-spacing: 0.08em;
          font-weight: 600;
          min-height: 28px;
        }
        .matter-form-header-kicker .dot {
          width: 4px;
          height: 4px;
          border-radius: 999px;
          background: var(--color-bfn-ink-4);
        }
        .matter-form-header-title {
          margin: 0;
          color: var(--color-bfn-ink);
          font-size: 18px;
          font-weight: 600;
          letter-spacing: -0.03em;
          line-height: 1.15;
        }
        .matter-form-header-desc {
          margin: 0;
          color: var(--color-bfn-ink-2);
          font-size: 12.5px;
          line-height: 1.6;
          max-width: 58ch;
        }
        .matter-form-header-actions {
          display: flex;
          align-items: flex-start;
          justify-content: flex-end;
          gap: 8px;
          flex-wrap: wrap;
          padding-top: 2px;
        }
        .matter-form-header-actions .btn {
          height: 32px;
          padding: 0 14px;
          border-radius: 999px;
          background: var(--color-bfn-surface);
          border-color: var(--color-bfn-line);
          box-shadow: 0 1px 0 rgba(255,255,255,0.58) inset, 0 1px 2px rgba(27,27,24,0.05);
        }
        .matter-form-header-actions .btn-primary {
          border-color: var(--color-bfn-ink);
          box-shadow: 0 1px 0 rgba(255,255,255,0.08) inset, 0 8px 18px rgba(10,10,8,0.08);
        }
        .matter-form-header-actions .btn-request-all {
          border-color: rgba(91,63,204,0.16);
        }
        .matter-form-header-actions .btn:hover {
          background: var(--color-bfn-surface-alt);
        }
        .matter-form-header-actions .btn-primary:hover {
          background: var(--color-bfn-ink);
        }
        .btn {
          height: 30px;
          padding: 0 12px;
          font-size: 12.5px;
          font-weight: 500;
          color: var(--color-bfn-ink-2);
          background: var(--color-bfn-surface);
          border: 0.5px solid var(--color-bfn-line-2);
          border-radius: 6px;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          box-shadow: 0 1px 0 rgba(10,10,8,0.02);
        }
        .btn-primary {
          background: var(--color-bfn-ink);
          border-color: var(--color-bfn-ink);
          color: #fff;
        }
        .btn-primary:disabled { opacity: 0.5; }
        .btn-ghost {
          background: transparent;
          border-color: transparent;
          box-shadow: none;
        }
        .btn-request-all {
          color: #4A30B0;
          background: var(--color-bfn-surface);
          border-color: rgba(91,63,204,0.18);
        }
        .icon {
          width: 14px;
          height: 14px;
          stroke-width: 1.6;
        }
        .qp-bulk {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 10px 12px 10px 14px;
          background: #F2EEFC;
          border: 0.5px solid rgba(91,63,204,0.18);
          border-radius: 8px;
          margin-bottom: 16px;
          gap: 12px;
        }
        .qp-bulk-l { display: flex; align-items: center; gap: 10px; }
        .qp-bulk-icon {
          width: 24px;
          height: 24px;
          border-radius: 5px;
          background: #5B3FCC;
          color: #fff;
          display: grid;
          place-items: center;
        }
        .qp-bulk-text { font-size: 13px; color: #4A30B0; line-height: 1.3; }
        .qp-bulk-actions { display: flex; gap: 6px; flex-shrink: 0; }
        .qp-bulk-btn {
          padding: 5px 11px;
          background: #5B3FCC;
          color: #fff;
          border: none;
          border-radius: 5px;
          font-size: 12px;
          font-weight: 500;
        }
        .qp-bulk-btn.ghost {
          background: transparent;
          color: #4A30B0;
          border: 0.5px solid rgba(91,63,204,0.25);
        }
        .qp-table-wrap {
          background: var(--color-bfn-surface);
          border: 0.5px solid var(--color-bfn-line);
          border-radius: 8px;
          overflow: hidden;
          box-shadow: 0 1px 2px rgba(27,27,24,0.04);
        }
        .qp-grid-table {
          width: 100%;
        }
        .qp-grid-head-row,
        .qp-row {
          display: grid;
          grid-template-columns: minmax(0, 2.2fr) minmax(220px, 1.1fr) minmax(180px, 0.95fr) minmax(120px, 0.55fr);
        }
        .qp-grid-head-cell {
          background: #FAFAF8;
          padding: 12px 16px;
          text-align: left;
          font-size: 10.5px;
          font-weight: 500;
          color: var(--color-bfn-ink-3);
          text-transform: uppercase;
          letter-spacing: 0.08em;
          border-bottom: 0.5px solid var(--color-bfn-line);
        }
        .qp-row {
          border-bottom: 0.5px solid var(--color-bfn-line);
          cursor: pointer;
          transition: background 0.1s;
          position: relative;
        }
        .qp-row:hover, .qp-row.editing { background: var(--color-bfn-surface-alt); }
        .qp-row::before {
          content: "";
          position: absolute;
          left: 0;
          top: 0;
          bottom: 0;
          width: 2px;
          background: transparent;
        }
        .qp-row.flagged::before { background: var(--color-bfn-warn); }
        .qp-row.requested::before { background: #5B3FCC; }
        .qp-row.editing::before { background: var(--color-bfn-ink); }
        .qp-grid-cell {
          padding: 18px 16px;
          min-width: 0;
        }
        .qp-status-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: var(--color-bfn-ok);
          display: inline-block;
          flex-shrink: 0;
          margin-top: 6px;
        }
        .qp-row.empty .qp-status-dot { background: var(--color-bfn-ink-4); }
        .qp-row.flagged .qp-status-dot { background: var(--color-bfn-warn); }
        .qp-row.requested .qp-status-dot { background: #5B3FCC; }
        .qp-question-row {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          margin-bottom: 8px;
        }
        .qp-question {
          color: var(--color-bfn-ink);
          font-weight: 500;
          font-size: 13.5px;
          letter-spacing: -0.008em;
          line-height: 1.4;
        }
        .qp-grid-cell.col-answer,
        .qp-grid-cell.col-mapping,
        .qp-grid-cell.col-type {
          display: flex;
          align-items: flex-start;
        }
        .qp-q-meta {
          font-size: 11.5px;
          color: var(--color-bfn-ink-3);
          display: flex;
          align-items: center;
          gap: 6px;
          flex-wrap: wrap;
          line-height: 1.5;
        }
        .qp-q-meta .req-required { color: var(--color-bfn-ink-2); font-weight: 500; }
        .qp-q-meta .req-optional { color: var(--color-bfn-ink-4); }
        .qp-q-meta .meta-sep { color: var(--color-bfn-ink-4); }
        .qp-answer {
          color: var(--color-bfn-ink);
          font-size: 13px;
          line-height: 1.55;
          white-space: normal;
          word-break: break-word;
          display: -webkit-box;
          overflow: hidden;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 3;
        }
        .qp-answer.empty {
          color: var(--color-bfn-ink-4);
          font-style: italic;
        }
        .qp-answer.requested {
          color: #4A30B0;
          font-style: italic;
        }
        .qp-answer.flagged {
          color: var(--color-bfn-warn);
          font-style: italic;
        }
        .qp-mapping-pill {
          display: inline-flex;
          align-items: center;
          max-width: 100%;
          overflow: hidden;
          padding: 5px 10px;
          border-radius: 999px;
          background: rgba(91,63,204,0.06);
          border: 0.5px solid rgba(91,63,204,0.14);
          color: #5B3FCC;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;
          font-size: 11px;
          line-height: 1.2;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .qp-type-label {
          display: inline-block;
          color: var(--color-bfn-ink-3);
          font-size: 12px;
          font-weight: 500;
          line-height: 1.4;
        }
        .qp-edit-row {
          background: var(--color-bfn-surface-alt);
          border-bottom: 0.5px solid var(--color-bfn-line);
        }
        .qp-edit-inline {
          padding: 14px 16px 16px 32px;
        }
        .qp-flag-line {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          margin-bottom: 12px;
          font-size: 12px;
          color: var(--color-bfn-warn);
          line-height: 1.5;
        }
        .qp-flag-av {
          width: 16px;
          height: 16px;
          border-radius: 50%;
          background: var(--color-bfn-warn);
          color: #fff;
          display: grid;
          place-items: center;
          font-size: 8.5px;
          font-weight: 600;
          flex-shrink: 0;
          margin-top: 2px;
        }
        .qp-prompt {
          font-size: 12.5px;
          color: var(--color-bfn-ink-2);
          margin-bottom: 10px;
          line-height: 1.5;
        }
        .qp-edit-input {
          width: 100%;
          max-width: 540px;
          margin-bottom: 12px;
        }
        .qp-request-line {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          margin-bottom: 12px;
          font-size: 12.5px;
          color: var(--color-bfn-ink-2);
          line-height: 1.5;
        }
        .qp-edit-actions {
          display: flex;
          gap: 6px;
          align-items: center;
          flex-wrap: wrap;
        }
        .qp-edit-actions .hint {
          font-size: 11px;
          color: var(--color-bfn-ink-3);
          margin-right: auto;
        }
        .btn-magic-fill {
          background: #5B3FCC;
          border: 0.5px solid #5B3FCC;
          color: #fff;
          border-radius: 6px;
          padding: 0 11px;
          height: 28px;
          font-size: 12px;
        }
        .qp-preview-wrap { padding: 0 0 16px; }
        .qp-preview-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 14px;
          padding: 10px 14px;
          background: var(--color-bfn-surface);
          border: 0.5px solid var(--color-bfn-line);
          border-radius: 8px;
          box-shadow: 0 1px 2px rgba(27,27,24,0.04);
        }
        .qp-preview-bar-l {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 12.5px;
          color: var(--color-bfn-ink-3);
        }
        .preview-frame {
          max-width: 720px;
          margin: 0 auto;
          background: var(--color-bfn-surface);
          border: 0.5px solid var(--color-bfn-line-2);
          border-radius: 12px;
          padding: 36px 40px;
          box-shadow: 0 2px 4px rgba(10,10,8,0.04), 0 12px 32px rgba(10,10,8,0.06);
        }
        .preview-eyebrow {
          font-size: 10.5px;
          color: var(--color-bfn-ink-3);
          letter-spacing: 0.06em;
          text-transform: uppercase;
          font-weight: 500;
          margin-bottom: 8px;
        }
        .preview-title {
          font-size: 26px;
          font-weight: 600;
          margin: 0 0 10px;
          line-height: 1.25;
          letter-spacing: -0.018em;
          color: var(--color-bfn-ink);
        }
        .preview-desc {
          font-size: 14px;
          color: var(--color-bfn-ink-2);
          line-height: 1.6;
          margin: 0 0 20px;
        }
        .preview-meta {
          display: flex;
          align-items: center;
          gap: 10px;
          padding-bottom: 20px;
          margin-bottom: 22px;
          border-bottom: 0.5px solid var(--color-bfn-line);
          font-size: 12px;
          color: var(--color-bfn-ink-3);
          flex-wrap: wrap;
        }
        .preview-meta b { color: var(--color-bfn-ink-2); font-weight: 500; }
        .preview-meta .sep { color: var(--color-bfn-ink-4); }
        .official-preview-page-frame {
          display: grid;
          gap: 10px;
          padding: 14px;
          border-radius: 16px;
          border: 1px solid rgba(17,17,17,0.08);
          background: rgba(255,255,255,0.76);
          box-shadow: 0 10px 26px rgba(17,17,17,0.06);
        }
        .official-preview-page-meta {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          font-size: 11px;
          color: var(--color-bfn-ink-3);
          text-transform: uppercase;
          letter-spacing: 0.06em;
        }
        .official-preview-page-image {
          display: block;
          width: 100%;
          height: auto;
          border-radius: 12px;
          background: #fff;
          box-shadow: 0 18px 40px rgba(17,17,17,0.1);
        }
        .official-preview-page-unavailable {
          border-radius: 12px;
          border: 1px dashed rgba(17,17,17,0.16);
          background: rgba(255,255,255,0.7);
          padding: 32px 18px;
          text-align: center;
          color: var(--color-bfn-ink-3);
          font-size: 13px;
          line-height: 1.6;
        }
        .preview-q { margin-bottom: 22px; }
        .preview-q-num {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 11px;
          color: var(--color-bfn-ink-3);
          margin-bottom: 6px;
          font-variant-numeric: tabular-nums;
        }
        .preview-q-label {
          font-size: 14.5px;
          font-weight: 500;
          color: var(--color-bfn-ink);
          margin: 0 0 4px;
          line-height: 1.4;
        }
        .preview-q-required { color: var(--color-bfn-warn); margin-left: 2px; }
        .preview-q-help {
          font-size: 12.5px;
          color: var(--color-bfn-ink-3);
          margin: 0 0 10px;
          line-height: 1.5;
        }
        .preview-q-value {
          font-size: 14px;
          color: var(--color-bfn-ink);
          padding: 8px 12px;
          background: var(--color-bfn-surface-alt);
          border: 0.5px solid var(--color-bfn-line);
          border-radius: 6px;
          line-height: 1.5;
        }
        .preview-q-value.empty {
          color: var(--color-bfn-ink-4);
          font-style: italic;
          border-style: dashed;
        }
        .preview-q-value.requested {
          background: #F2EEFC;
          border-color: rgba(91,63,204,0.18);
          color: #4A30B0;
          font-style: italic;
        }
        .preview-q-value.flagged {
          background: var(--color-bfn-warn-soft);
          border-color: rgba(176,115,0,0.18);
          color: var(--color-bfn-warn);
          font-style: italic;
        }
        .preview-foot {
          margin-top: 28px;
          padding-top: 18px;
          border-top: 0.5px solid var(--color-bfn-line);
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: 12px;
          color: var(--color-bfn-ink-3);
          flex-wrap: wrap;
          gap: 8px;
        }
        @media (max-width: 960px) {
          .matter-form-header-row {
            grid-template-columns: 1fr;
          }
          .matter-form-header-actions {
            justify-content: flex-start;
          }
          .qp-grid-head-row,
          .qp-row {
            grid-template-columns: minmax(0, 1.6fr) minmax(180px, 1fr) minmax(160px, 0.85fr) minmax(96px, 0.45fr);
          }
        }
        @media (max-width: 640px) {
          .matter-form-header-card {
            margin-bottom: 16px;
          }
          .matter-form-header-title {
            font-size: 16px;
          }
          .matter-form-header-actions {
            gap: 6px;
          }
          .qp-grid-head-row {
            display: none;
          }
          .qp-row {
            grid-template-columns: 1fr;
          }
          .qp-grid-cell {
            padding: 14px 16px;
          }
          .qp-grid-cell.col-answer,
          .qp-grid-cell.col-mapping,
          .qp-grid-cell.col-type {
            padding-top: 0;
          }
        }
      `}</style>
    </>
  );
}
