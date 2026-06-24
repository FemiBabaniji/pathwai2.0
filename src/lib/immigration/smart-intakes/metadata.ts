import type { ImmigrationWorkspaceRequestStatus } from "@/lib/immigration/workspace/types";
import type {
  JsonRecord,
  SmartIntakeFormGenerationStatus,
  SmartIntakeMetadata,
  SmartIntakeStatus,
} from "./types";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : null;
}

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function readStringArray(value: unknown) {
  if (!Array.isArray(value)) {
    return [] as string[];
  }

  return value
    .map((entry) => readString(entry))
    .filter((entry): entry is string => Boolean(entry));
}

export function isSmartIntakeStatus(value: unknown): value is SmartIntakeStatus {
  return value === "draft"
    || value === "awaiting"
    || value === "progress"
    || value === "submitted"
    || value === "flagged"
    || value === "resolved";
}

function isSmartIntakeFormGenerationStatus(value: unknown): value is SmartIntakeFormGenerationStatus {
  return value === "not_generated"
    || value === "ready_to_generate"
    || value === "generating"
    || value === "ready"
    || value === "ready_with_warnings"
    || value === "failed"
    || value === "stale";
}

function inferLegacyFormGenerationStatus(value: unknown): SmartIntakeFormGenerationStatus | null {
  switch (readString(value)) {
    case "queued":
    case "processing":
      return "generating";
    case "completed":
      return "ready";
    case "completed_with_warnings":
      return "ready_with_warnings";
    case "failed":
      return "failed";
    default:
      return null;
  }
}

function inferLegacyCurrentGenerationRunId(args: {
  currentGenerationRunId: unknown;
  latestRenderRunId: unknown;
  latestRenderStatus: unknown;
}) {
  const latestRenderStatus = readString(args.latestRenderStatus);
  const currentGenerationRunId = readString(args.currentGenerationRunId);
  if (currentGenerationRunId) {
    if (!latestRenderStatus || latestRenderStatus === "queued" || latestRenderStatus === "processing") {
      return currentGenerationRunId;
    }

    return null;
  }

  if (latestRenderStatus !== "queued" && latestRenderStatus !== "processing") {
    return null;
  }

  return readString(args.latestRenderRunId);
}

export function readSmartIntakeMetadata(metadata: unknown): SmartIntakeMetadata | null {
  const root = readRecord(metadata);
  const smartIntake = readRecord(root?.smartIntake);
  if (!smartIntake || smartIntake.isSmartIntake !== true) {
    return null;
  }

  return {
    isSmartIntake: true,
    status: isSmartIntakeStatus(smartIntake.status) ? smartIntake.status : "awaiting",
    templateId: readString(smartIntake.templateId),
    templateSlug: readString(smartIntake.templateSlug),
    stageKey: readString(smartIntake.stageKey) as SmartIntakeMetadata["stageKey"],
    compilerVersion: readString(smartIntake.compilerVersion),
    fieldCatalogVersion: readString(smartIntake.fieldCatalogVersion),
    formTemplateVersionIds: readStringArray(smartIntake.formTemplateVersionIds),
    questionCount: readNumber(smartIntake.questionCount),
    latestSubmissionId: readString(smartIntake.latestSubmissionId),
    latestSubmissionLanguage: readString(smartIntake.latestSubmissionLanguage),
    latestSubmittedAt: readString(smartIntake.latestSubmittedAt),
    latestNormalizedAt: readString(smartIntake.latestNormalizedAt),
    translationStatus: readString(smartIntake.translationStatus) as SmartIntakeMetadata["translationStatus"],
    flaggedCount: readNumber(smartIntake.flaggedCount),
    approvedCount: readNumber(smartIntake.approvedCount),
    latestProfileVersionId: readString(smartIntake.latestProfileVersionId),
    formGenerationStatus: isSmartIntakeFormGenerationStatus(smartIntake.formGenerationStatus)
      ? smartIntake.formGenerationStatus
      : inferLegacyFormGenerationStatus(smartIntake.latestRenderStatus),
    currentGenerationRunId: inferLegacyCurrentGenerationRunId({
      currentGenerationRunId: smartIntake.currentGenerationRunId,
      latestRenderRunId: smartIntake.latestRenderRunId,
      latestRenderStatus: smartIntake.latestRenderStatus,
    }),
    latestGenerationRunId: readString(smartIntake.latestGenerationRunId) ?? readString(smartIntake.latestRenderRunId),
    latestGenerationWarningCount: readNumber(smartIntake.latestGenerationWarningCount),
    latestRenderRunId: readString(smartIntake.latestRenderRunId),
    latestRenderStatus: readString(smartIntake.latestRenderStatus),
    sentAt: readString(smartIntake.sentAt),
    resolvedAt: readString(smartIntake.resolvedAt),
    committedAt: readString(smartIntake.committedAt),
    lastResharedAt: readString(smartIntake.lastResharedAt),
    reviewThreadCount: readNumber(smartIntake.reviewThreadCount),
    lastActivityAt: readString(smartIntake.lastActivityAt),
    activeQuestionIds: readStringArray(smartIntake.activeQuestionIds),
  };
}

export function applySmartIntakeMetadataPatch(args: {
  metadata: unknown;
  patch: Partial<SmartIntakeMetadata>;
}) {
  const root = readRecord(args.metadata) ?? {};
  const current = readSmartIntakeMetadata(args.metadata);

  return {
    ...root,
    smartIntake: {
      ...(readRecord(root.smartIntake) ?? {}),
      ...(current ?? {}),
      isSmartIntake: true,
      ...args.patch,
    },
  };
}

export function deriveSmartIntakeStatus(args: {
  requestStatus: ImmigrationWorkspaceRequestStatus;
  metadata: unknown;
}) : SmartIntakeStatus {
  const smartIntake = readSmartIntakeMetadata(args.metadata);
  if (smartIntake && isSmartIntakeStatus(smartIntake.status)) {
    return smartIntake.status;
  }

  const flaggedCount = smartIntake?.flaggedCount ?? 0;
  if (flaggedCount > 0) {
    return "flagged";
  }

  switch (args.requestStatus) {
    case "draft":
      return "draft";
    case "requested":
    case "viewed":
      return "awaiting";
    case "in_progress":
      return "progress";
    case "submitted":
    case "processing":
    case "review_needed":
      return "submitted";
    case "done":
      return "resolved";
    default:
      return "awaiting";
  }
}

export function deriveSmartIntakeFormGenerationStatus(args: {
  metadata: unknown;
}) : SmartIntakeFormGenerationStatus {
  const smartIntake = readSmartIntakeMetadata(args.metadata);
  if (smartIntake?.formGenerationStatus) {
    return smartIntake.formGenerationStatus;
  }

  return inferLegacyFormGenerationStatus(smartIntake?.latestRenderStatus) ?? "not_generated";
}
