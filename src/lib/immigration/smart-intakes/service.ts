import type { SupabaseClient } from "@supabase/supabase-js";
import { deleteEngagementFile, downloadEngagementFile, engagementFileExists, getEngagementFileUrl, uploadEngagementFile } from "@/lib/engagement/storage";
import type { PortalServiceRoleDb } from "@/lib/public-runtime/shared/boundary";
import {
  ensureImmigrationWorkspaceSeedForPortal,
  loadImmigrationWorkspacePublicSnapshot,
} from "@/lib/immigration/workspace/service";
import type {
  ImmigrationWorkspaceQuestion,
  ImmigrationWorkspaceQuestionnaireTemplate,
  ImmigrationWorkspaceRequestStatus,
  ImmigrationWorkspaceStageKey,
} from "@/lib/immigration/workspace/types";
import { createImmigrationOperatorWorkspaceRequest } from "@/lib/immigration/workspace/write-service";
import {
  resolveImmigrationCanonicalAnswerState,
  scopeImmigrationCanonicalAnswerState,
  loadImmigrationCanonicalAnswerState,
  saveImmigrationConsultantCanonicalAnswers,
  syncImmigrationQuestionnaireCanonicalAnswers,
} from "./canonical-answer-service";
import {
  enqueueImmigrationSmartIntakeRenderJob,
} from "@/lib/queue/wrappers";
import { recordSmartIntakeAuditEvent } from "./audit";
import { loadSmartIntakeFormTemplateVersionsWithBank } from "./bank-service";
import { compileSmartIntakeQuestionnaire } from "./compiler";
import {
  applySmartIntakeMetadataPatch,
  deriveSmartIntakeFormGenerationStatus,
  deriveSmartIntakeStatus,
  readSmartIntakeMetadata,
} from "./metadata";
import { buildSmartIntakeRenderPreview } from "./render";
import { throwSmartIntakeSchemaAwareError } from "./schema-setup";
import { generateSmartIntakePdfArtifacts } from "./xfa-adapter";
import type {
  SmartIntakeBankFormFieldMappingResolved,
  SmartIntakeBankFormRequirementResolved,
  SmartIntakeCanonicalAnswerRecord,
  SmartIntakeCanonicalAnswerState,
  SmartIntakeCanonicalAnswerSourceKind,
  SmartIntakeFormGenerationStatus,
  SmartIntakeFormXfaPath,
  SmartIntakeFormTemplateVersion,
  SmartIntakeGenerationWarning,
  SmartIntakeMatterGeneratedArtifactExtensionConnection,
  SmartIntakeMatterGeneratedArtifactSummary,
  SmartIntakeMatterFormConflictOption,
  SmartIntakeMatterFormFieldReadiness,
  SmartIntakeMatterFormGenerationDetail,
  SmartIntakeMatterFormReadinessSummary,
  SmartIntakeMatterFormSourceRequest,
  SmartIntakeRequestSummary,
  SmartIntakeReviewThreadSummary,
  SmartIntakeSupplementalQuestion,
  JsonRecord,
} from "./types";

type QueueCapableDb = Pick<SupabaseClient, "from" | "rpc" | "storage">;

type MatterSession = {
  portalId: string;
  matterId: string;
  tenantId: string;
  ownerUserId: string | null;
};

type SmartIntakeRequestRow = {
  id: string;
  matter_id: string;
  request_group_id?: string | null;
  person_id?: string | null;
  stage_key: ImmigrationWorkspaceStageKey;
  title: string;
  description?: string | null;
  priority: string;
  blocking: boolean;
  status: ImmigrationWorkspaceRequestStatus;
  due_at?: string | null;
  metadata?: JsonRecord | null;
  questionnaire_template_json?: unknown;
};

type SmartIntakeSubmissionRow = {
  id: string;
  request_id: string;
  matter_id: string;
  tenant_id: string;
  status: string;
  answers_json?: JsonRecord | null;
  normalized_answers_json?: JsonRecord | null;
  submission_language?: string | null;
  translation_status?: string | null;
  translation_provider?: string | null;
  normalization_version?: string | null;
  normalized_at?: string | null;
  submitted_at?: string | null;
  metadata?: JsonRecord | null;
};

type SmartIntakeThreadRow = {
  id: string;
  request_id: string;
  submission_id: string;
  question_id: string;
  canonical_path?: string | null;
  thread_status: string;
  resolution_note?: string | null;
  flagged_at?: string | null;
  resolved_at?: string | null;
  reshare_count?: number | null;
};

type FormRenderRunHistoryRow = {
  id: string;
  request_id?: string | null;
  request_group_id?: string | null;
  profile_version_id?: string | null;
  run_kind?: string | null;
  status: string;
  form_template_version_ids?: unknown;
  warning_count?: number | null;
  queued_at?: string | null;
  completed_at?: string | null;
};

type FormRenderOutputHistoryRow = {
  id: string;
  render_run_id: string;
  form_template_version_id?: string | null;
  output_type: string;
  label: string;
  storage_path?: string | null;
  file_name?: string | null;
  content_type?: string | null;
  content_sha256?: string | null;
  output_json?: JsonRecord | null;
};

type MatterBankSeedMatterRow = {
  client_name?: string | null;
  metadata?: JsonRecord | null;
};

type MatterBankSeedPersonRow = {
  id: string;
  role_key?: string | null;
  display_name?: string | null;
  email?: string | null;
  citizenship?: string | null;
  residence_country?: string | null;
  date_of_birth?: string | null;
  relationship_label?: string | null;
  is_primary_contact?: boolean | null;
  accompanying?: boolean | null;
  metadata?: JsonRecord | null;
};

const NORMALIZATION_VERSION = "2026-05-07.v1";
const SMART_INTAKE_RENDER_ROOM_KEY = "smart-intakes";
const SMART_INTAKE_SUPPORTED_PORTAL_LANGUAGES = new Set(["en", "fr"]);
const MATTER_BANK_LEGACY_PATH_FALLBACKS: Record<string, readonly string[]> = {
  "client.current_address": ["client.address", "client.address_current"],
  "client.family_name": ["client.full_name"],
  "client.given_names": ["client.full_name"],
  "client.phone_primary": ["client.phone"],
  "spouse.current_address": ["spouse.address", "spouse.address_current"],
  "spouse.family_name": ["spouse.full_name"],
  "spouse.given_names": ["spouse.full_name"],
  "spouse.phone_primary": ["spouse.phone"],
  "child.current_address": ["child.address", "child.address_current"],
  "child.family_name": ["child.full_name"],
  "child.given_names": ["child.full_name"],
};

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

function compareIsoDatesDesc(left: string | null | undefined, right: string | null | undefined) {
  const leftTime = left ? Date.parse(left) : Number.NEGATIVE_INFINITY;
  const rightTime = right ? Date.parse(right) : Number.NEGATIVE_INFINITY;
  return rightTime - leftTime;
}

function sanitizeFileName(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9.-]+/g, "_").replace(/^_+|_+$/g, "") || "smart-intake";
}

function readJsonRecordArray(value: unknown) {
  return Array.isArray(value)
    ? value.map((entry) => readRecord(entry)).filter((entry): entry is JsonRecord => Boolean(entry))
    : [];
}

function normalizeSmartIntakeRequirementSnapshot(value: unknown): SmartIntakeBankFormRequirementResolved | null {
  const record = readRecord(value);
  const id = readString(record?.id);
  const formTemplateVersionId = readString(record?.formTemplateVersionId);
  const questionId = readString(record?.questionId);
  const questionVersionId = readString(record?.questionVersionId);
  const canonicalIdentifier = readString(record?.canonicalIdentifier);
  const prompt = readString(record?.prompt);
  const inputType = readString(record?.inputType);

  if (!id || !formTemplateVersionId || !questionId || !questionVersionId || !canonicalIdentifier || !prompt || !inputType) {
    return null;
  }

  return {
    id,
    formTemplateVersionId,
    questionId,
    questionVersionId,
    canonicalIdentifier,
    prompt,
    helpText: readString(record?.helpText),
    inputType: inputType as SmartIntakeBankFormRequirementResolved["inputType"],
    validationJson: readRecord(record?.validationJson) ?? {},
    options: Array.isArray(record?.options) ? record.options as SmartIntakeBankFormRequirementResolved["options"] : [],
    visibilityRuleJson: readRecord(record?.visibilityRuleJson) ?? {},
    requirementRuleJson: readRecord(record?.requirementRuleJson) ?? {},
    sortOrder: readNumber(record?.sortOrder) ?? 0,
    metadata: readRecord(record?.metadata) ?? {},
  };
}

function normalizeSmartIntakeMappingSnapshot(value: unknown): SmartIntakeBankFormFieldMappingResolved | null {
  const record = readRecord(value);
  const id = readString(record?.id);
  const formTemplateVersionId = readString(record?.formTemplateVersionId);
  const questionId = readString(record?.questionId);
  const canonicalIdentifier = readString(record?.canonicalIdentifier);
  if (!id || !formTemplateVersionId || !questionId || !canonicalIdentifier) {
    return null;
  }

  return {
    id,
    formTemplateVersionId,
    questionId,
    canonicalIdentifier,
    formatterKey: readString(record?.formatterKey),
    mappingJson: readRecord(record?.mappingJson) ?? {},
    metadata: readRecord(record?.metadata) ?? {},
  };
}

function normalizeSmartIntakeXfaPathSnapshot(value: unknown): SmartIntakeFormXfaPath | null {
  const record = readRecord(value);
  const id = readString(record?.id);
  const formTemplateVersionId = readString(record?.formTemplateVersionId);
  const xfaPathTemplate = readString(record?.xfaPathTemplate);
  const fieldType = readString(record?.fieldType);
  const repeatMode = readString(record?.repeatMode);
  const verificationStatus = readString(record?.verificationStatus);
  if (!id || !formTemplateVersionId || !xfaPathTemplate || !fieldType || !repeatMode || !verificationStatus) {
    return null;
  }

  return {
    id,
    formTemplateVersionId,
    xfaPathTemplate,
    xfaDatasetPath: readString(record?.xfaDatasetPath),
    fieldType,
    repeatMode,
    isRequired: record?.isRequired === true,
    irccValidationJson: readRecord(record?.irccValidationJson) ?? {},
    verificationStatus,
  };
}

function normalizeSmartIntakeFormVersionSnapshot(value: unknown): SmartIntakeFormTemplateVersion | null {
  const record = readRecord(value);
  const id = readString(record?.id);
  const formTemplateId = readString(record?.formTemplateId);
  const slug = readString(record?.slug);
  const title = readString(record?.title);
  const officialFormCode = readString(record?.officialFormCode);
  const versionLabel = readString(record?.versionLabel);
  const locale = readString(record?.locale);
  const activationStatus = readString(record?.activationStatus);
  if (!id || !formTemplateId || !slug || !title || !officialFormCode || !versionLabel || !locale || !activationStatus) {
    return null;
  }

  return {
    id,
    formTemplateId,
    slug,
    title,
    officialFormCode,
    jurisdiction: readString(record?.jurisdiction),
    description: readString(record?.description),
    scopeLabel: readString(record?.scopeLabel),
    metadata: readRecord(record?.metadata) ?? {},
    versionLabel,
    locale,
    activationStatus,
    assetStoragePath: readString(record?.assetStoragePath),
    assetFileName: readString(record?.assetFileName),
    assetChecksum: readString(record?.assetChecksum),
    fieldMappingJson: readRecord(record?.fieldMappingJson) ?? {},
    formatterBindingsJson: readRecord(record?.formatterBindingsJson) ?? {},
    ruleJson: readRecord(record?.ruleJson) ?? {},
    samplePayloadJson: readRecord(record?.samplePayloadJson) ?? {},
    bankRequirements: readJsonRecordArray(record?.bankRequirements)
      .map((entry) => normalizeSmartIntakeRequirementSnapshot(entry))
      .filter((entry): entry is SmartIntakeBankFormRequirementResolved => Boolean(entry)),
    bankFieldMappings: readJsonRecordArray(record?.bankFieldMappings)
      .map((entry) => normalizeSmartIntakeMappingSnapshot(entry))
      .filter((entry): entry is SmartIntakeBankFormFieldMappingResolved => Boolean(entry)),
    xfaPaths: readJsonRecordArray(record?.xfaPaths)
      .map((entry) => normalizeSmartIntakeXfaPathSnapshot(entry))
      .filter((entry): entry is SmartIntakeFormXfaPath => Boolean(entry)),
  };
}

function readQueuedFormVersionSnapshots(value: unknown) {
  const manifest = readRecord(value);
  return readJsonRecordArray(manifest?.formVersionSnapshots)
    .map((entry) => normalizeSmartIntakeFormVersionSnapshot(entry))
    .filter((entry): entry is SmartIntakeFormTemplateVersion => Boolean(entry));
}

function buildSmartIntakeRenderArtifactStoragePath(args: {
  engagementId: string;
  renderRunId: string;
  outputType: string;
  fileName: string;
}) {
  return [
    "engagements",
    args.engagementId,
    SMART_INTAKE_RENDER_ROOM_KEY,
    "render-runs",
    args.renderRunId,
    `${sanitizeFileName(args.outputType)}-${args.fileName.replace(/[^a-zA-Z0-9.-]/g, "_")}`,
  ].join("/");
}

const LEGACY_PREVIEW_PDF_OUTPUT_TYPE = "field_write_preview";
const PREVIEW_PAGE_IMAGE_OUTPUT_TYPE = "preview_page_image";
const OFFICIAL_PDF_PAGE_IMAGE_PREVIEW_KIND = "official_pdf_page_image";
const BROWSER_SAFE_PREVIEW_PDF_KIND = "browser_safe_standard_pdf";

function isLegacyPreviewPdfOutput(output: Pick<FormRenderOutputHistoryRow, "output_type" | "content_type" | "output_json">) {
  if (output.output_type !== LEGACY_PREVIEW_PDF_OUTPUT_TYPE) {
    return false;
  }

  const contentType = readString(output.content_type);
  const previewKind = readString(readRecord(output.output_json)?.previewKind);
  return contentType === "application/pdf" && previewKind === BROWSER_SAFE_PREVIEW_PDF_KIND;
}

function isPreviewPdfOutputRow(output: Pick<FormRenderOutputHistoryRow, "output_type" | "content_type" | "output_json">) {
  return output.output_type === "pdf_preview" || isLegacyPreviewPdfOutput(output);
}

function isPreviewPageImageOutputRow(output: Pick<FormRenderOutputHistoryRow, "output_type" | "content_type" | "output_json">) {
  if (output.output_type === PREVIEW_PAGE_IMAGE_OUTPUT_TYPE) {
    return true;
  }

  if (output.output_type !== LEGACY_PREVIEW_PDF_OUTPUT_TYPE) {
    return false;
  }

  const contentType = readString(output.content_type);
  const previewKind = readString(readRecord(output.output_json)?.previewKind);
  return Boolean(contentType?.startsWith("image/")) && previewKind === OFFICIAL_PDF_PAGE_IMAGE_PREVIEW_KIND;
}

function readPreviewPageNumber(output: Pick<FormRenderOutputHistoryRow, "output_json" | "file_name">) {
  const pageNumber = readNumber(readRecord(output.output_json)?.pageNumber);
  if (pageNumber && pageNumber > 0) {
    return pageNumber;
  }

  const fileName = readString(output.file_name);
  const match = fileName?.match(/page-(\d+)\.(?:png|jpg|jpeg)$/i);
  return match ? Number.parseInt(match[1] ?? "", 10) : Number.NaN;
}

function readGeneratedArtifactExtensionConnection(output: Pick<FormRenderOutputHistoryRow, "output_json">) {
  const connection = readRecord(readRecord(output.output_json)?.extensionConnection);
  if (!connection) {
    return null;
  }

  const connectedAt = readString(connection.connectedAt);
  const target = readString(connection.target);
  if (!connectedAt || target !== "browser_extension") {
    return null;
  }

  return {
    target: "browser_extension",
    connectedAt,
    connectedByUserId: readString(connection.connectedByUserId),
    connectedByLabel: readString(connection.connectedByLabel),
  } satisfies SmartIntakeMatterGeneratedArtifactExtensionConnection;
}

type MatterBrowserExtensionConnection = {
  outputId: string;
  formTemplateVersionId: string | null;
  connectedAt: string;
  connectedByUserId: string | null;
  connectedByLabel: string | null;
};

function readMatterBrowserExtensionConnection(value: unknown): MatterBrowserExtensionConnection | null {
  const connection = readRecord(
    readRecord(value)?.browserExtensionConnectedOutput ?? readRecord(value)?.browserExtensionConnection,
  );
  if (!connection) {
    return null;
  }

  const outputId = readString(connection.outputId);
  const connectedAt = readString(connection.connectedAt);
  if (!outputId || !connectedAt) {
    return null;
  }

  return {
    outputId,
    formTemplateVersionId: readString(connection.formTemplateVersionId),
    connectedAt,
    connectedByUserId: readString(connection.connectedByUserId),
    connectedByLabel: readString(connection.connectedByLabel),
  };
}

function buildExtensionConnectionFromMatterConnection(
  connection: MatterBrowserExtensionConnection,
): SmartIntakeMatterGeneratedArtifactExtensionConnection {
  return {
    target: "browser_extension",
    connectedAt: connection.connectedAt,
    connectedByUserId: connection.connectedByUserId,
    connectedByLabel: connection.connectedByLabel,
  };
}

async function loadMatterBrowserExtensionConnection(args: {
  db: QueueCapableDb;
  matterId: string;
  tenantId?: string | null;
}) {
  let query = args.db
    .from("immigration_matters")
    .select("metadata")
    .eq("id", args.matterId);

  if (args.tenantId) {
    query = query.eq("tenant_id", args.tenantId);
  }

  const result = await query.maybeSingle();
  if (result.error) {
    throw new Error(result.error.message || "Failed to load immigration matter connection metadata.");
  }

  return readMatterBrowserExtensionConnection(result.data?.metadata);
}

function shouldFallbackToLegacyPreviewPdfOutputType(error: unknown) {
  const message = error instanceof Error
    ? error.message
    : typeof error === "string"
      ? error
      : readString((error as { message?: unknown } | null | undefined)?.message);

  return typeof message === "string"
    && message.includes("immigration_form_render_outputs_output_type_check");
}

async function loadRenderRunOutputs(args: {
  db: QueueCapableDb;
  renderRunId: string;
}) {
  const result = await args.db
    .from("immigration_form_render_outputs")
    .select("id, render_run_id, form_template_version_id, output_type, label, storage_path, file_name, content_type, content_sha256, output_json")
    .eq("render_run_id", args.renderRunId)
    .order("created_at", { ascending: true });

  if (result.error) {
    throwSmartIntakeSchemaAwareError({
      error: result.error,
      fallbackMessage: "Failed to load Smart Intake render outputs.",
      table: "immigration_form_render_outputs",
    });
  }

  return ((result.data ?? []) as FormRenderOutputHistoryRow[]);
}

export async function loadImmigrationMatterGeneratedPdfArtifact(args: {
  db: PortalServiceRoleDb;
  portalId: string;
  tenantId: string;
  formTemplateVersionId: string;
  outputId: string;
}) {
  return loadImmigrationMatterGeneratedArtifact({
    ...args,
    expectedOutputType: "pdf",
  });
}

export async function loadImmigrationMatterGeneratedPreviewArtifact(args: {
  db: PortalServiceRoleDb;
  portalId: string;
  tenantId: string;
  formTemplateVersionId: string;
  outputId: string;
}) {
  return loadImmigrationMatterGeneratedArtifact({
    ...args,
    expectedOutputType: "pdf_preview",
  });
}

export async function connectImmigrationMatterGeneratedPdfToExtensionServer(args: {
  db: PortalServiceRoleDb;
  portalId: string;
  tenantId: string;
  formTemplateVersionId: string;
  outputId: string;
  actorUserId: string;
  actorLabel?: string | null;
}) {
  const session = await resolveMatterSession(args);
  const outputResult = await args.db
    .from("immigration_form_render_outputs")
    .select("id, render_run_id, form_template_version_id, output_type, file_name, output_json")
    .eq("matter_id", session.matterId)
    .eq("tenant_id", args.tenantId)
    .eq("output_type", "pdf");

  if (outputResult.error) {
    throwSmartIntakeSchemaAwareError({
      error: outputResult.error,
      fallbackMessage: "Failed to load generated PDFs for the browser extension server link.",
      table: "immigration_form_render_outputs",
    });
  }

  const outputs = (outputResult.data ?? []) as FormRenderOutputHistoryRow[];
  const selectedOutput = outputs.find((output) => (
    String(output.id) === args.outputId
      && readString(output.form_template_version_id) === args.formTemplateVersionId
  )) ?? null;
  if (!selectedOutput) {
    return null;
  }

  const connectedAt = new Date().toISOString();
  const nextConnection = {
    target: "browser_extension",
    connectedAt,
    connectedByUserId: args.actorUserId,
    connectedByLabel: args.actorLabel ?? null,
  } satisfies SmartIntakeMatterGeneratedArtifactExtensionConnection;
  const matterResult = await args.db
    .from("immigration_matters")
    .select("metadata")
    .eq("id", session.matterId)
    .eq("tenant_id", args.tenantId)
    .maybeSingle();

  if (matterResult.error) {
    throw new Error(matterResult.error.message || "Failed to load immigration matter connection state.");
  }

  const currentMetadata = readRecord(matterResult.data?.metadata) ?? {};
  const nextMetadata = {
    ...currentMetadata,
    browserExtensionConnectedOutput: {
      outputId: String(selectedOutput.id),
      formTemplateVersionId: args.formTemplateVersionId,
      connectedAt,
      connectedByUserId: args.actorUserId,
      connectedByLabel: args.actorLabel ?? null,
    },
  } satisfies JsonRecord;

  if (JSON.stringify(nextMetadata) !== JSON.stringify(currentMetadata)) {
    const updateResult = await args.db
      .from("immigration_matters")
      .update({
        metadata: nextMetadata,
      })
      .eq("id", session.matterId)
      .eq("tenant_id", args.tenantId);

    if (updateResult.error) {
      throw new Error(updateResult.error.message || "Failed to save the browser extension server link.");
    }
  }

  const renderRunId = readString(selectedOutput.render_run_id);
  let requestId: string | null = null;
  let requestGroupId: string | null = null;
  if (renderRunId) {
    const runResult = await args.db
      .from("immigration_form_render_runs")
      .select("request_id, request_group_id")
      .eq("id", renderRunId)
      .eq("matter_id", session.matterId)
      .maybeSingle();

    if (runResult.error) {
      throwSmartIntakeSchemaAwareError({
        error: runResult.error,
        fallbackMessage: "Failed to load the generated PDF run for the browser extension server link.",
        table: "immigration_form_render_runs",
      });
    }

    requestId = readString(runResult.data?.request_id);
    requestGroupId = readString(runResult.data?.request_group_id);
  }

  await recordSmartIntakeAuditEvent({
    db: args.db,
    tenantId: session.tenantId,
    matterId: session.matterId,
    requestId,
    requestGroupId,
    renderRunId,
    artifactOutputId: String(selectedOutput.id),
    eventKind: "smart_intake_generated_pdf_connected_to_extension_server",
    actorId: args.actorUserId,
    actorType: "user",
    summary: `Connected ${readString(selectedOutput.file_name) ?? "generated PDF"} to the browser extension server feed.`,
    payload: {
      formTemplateVersionId: args.formTemplateVersionId,
      outputId: String(selectedOutput.id),
      connection: nextConnection,
    },
  });

  return {
    outputId: String(selectedOutput.id),
    renderRunId,
    fileName: readString(selectedOutput.file_name) ?? `${sanitizeFileName(args.formTemplateVersionId)}.pdf`,
    extensionConnection: nextConnection,
  };
}

async function loadImmigrationMatterGeneratedArtifact(args: {
  db: PortalServiceRoleDb;
  portalId: string;
  tenantId: string;
  formTemplateVersionId: string;
  outputId: string;
  expectedOutputType: "pdf" | "pdf_preview";
}) {
  const session = await resolveMatterSession(args);
  const outputResult = await args.db
    .from("immigration_form_render_outputs")
    .select("id, render_run_id, form_template_version_id, output_type, file_name, storage_path, content_type, output_json")
    .eq("id", args.outputId)
    .eq("matter_id", session.matterId)
    .eq("tenant_id", args.tenantId)
    .eq("form_template_version_id", args.formTemplateVersionId)
    .maybeSingle();

  if (outputResult.error) {
    throwSmartIntakeSchemaAwareError({
      error: outputResult.error,
      fallbackMessage: "Failed to load the generated PDF artifact.",
      table: "immigration_form_render_outputs",
    });
  }

  const output = (outputResult.data ?? null) as FormRenderOutputHistoryRow | null;
  if (!output) {
    return null;
  }

  const outputTypeMatches = args.expectedOutputType === "pdf_preview"
    ? isPreviewPdfOutputRow(output)
    : output.output_type === args.expectedOutputType;

  if (!outputTypeMatches) {
    return null;
  }

  const renderRunId = readString(output.render_run_id);
  if (!renderRunId) {
    return null;
  }

  const runResult = await args.db
    .from("immigration_form_render_runs")
    .select("id, status, form_template_version_ids")
    .eq("id", renderRunId)
    .eq("matter_id", session.matterId)
    .maybeSingle();

  if (runResult.error) {
    throwSmartIntakeSchemaAwareError({
      error: runResult.error,
      fallbackMessage: "Failed to load the generated PDF run.",
      table: "immigration_form_render_runs",
    });
  }

  const runStatus = readString(runResult.data?.status);
  if (!isCompletedRenderRunStatus(runStatus)) {
    return null;
  }

  const runFormTemplateVersionIds = readStringArray(runResult.data?.form_template_version_ids);
  if (runFormTemplateVersionIds.length > 0 && !runFormTemplateVersionIds.includes(args.formTemplateVersionId)) {
    return null;
  }

  const storagePath = readString(output.storage_path);
  if (!storagePath) {
    return null;
  }

  const downloaded = await downloadEngagementFile(args.db as SupabaseClient, storagePath);

  return {
    outputId: String(output.id),
    renderRunId,
    storagePath,
    fileName: readString(output.file_name) ?? `${sanitizeFileName(args.formTemplateVersionId)}.pdf`,
    contentType: readString(output.content_type) ?? downloaded.contentType ?? "application/pdf",
    bytes: downloaded.bytes,
  };
}

function isCompletedRenderRunStatus(status: string | null | undefined) {
  return status === "completed" || status === "completed_with_warnings";
}

async function renderRunOutputsAreAvailable(args: {
  db: QueueCapableDb;
  outputs: readonly FormRenderOutputHistoryRow[];
}) {
  if (args.outputs.length === 0) {
    return false;
  }

  const checks = await Promise.all(args.outputs.map(async (output) => {
    const storagePath = readString(output.storage_path);
    if (!storagePath) {
      return false;
    }

    try {
      return await engagementFileExists(args.db as SupabaseClient, storagePath);
    } catch {
      return false;
    }
  }));

  return checks.every(Boolean);
}

async function cleanupRenderRunOutputs(args: {
  db: QueueCapableDb;
  renderRunId: string;
}) {
  const existingOutputs = await loadRenderRunOutputs(args);
  for (const output of existingOutputs) {
    const storagePath = readString(output.storage_path);
    if (!storagePath) {
      continue;
    }

    try {
      await deleteEngagementFile(args.db as SupabaseClient, storagePath);
    } catch {
      // Best effort: stale storage objects should not block a retry.
    }
  }

  if (existingOutputs.length > 0) {
    const { error } = await args.db
      .from("immigration_form_render_outputs")
      .delete()
      .eq("render_run_id", args.renderRunId);

    if (error) {
      throwSmartIntakeSchemaAwareError({
        error,
        fallbackMessage: "Failed to clear previous Smart Intake render outputs.",
        table: "immigration_form_render_outputs",
      });
    }
  }

  return existingOutputs;
}

function asQuestionArray(value: unknown) {
  return Array.isArray(value)
    ? value.map((entry) => readRecord(entry)).filter((entry): entry is JsonRecord => Boolean(entry))
    : [];
}

function normalizeQuestionnaireTemplateRecord(value: unknown): ImmigrationWorkspaceQuestionnaireTemplate | null {
  const record = readRecord(value);
  const id = readString(record?.id);
  const title = readString(record?.title);
  if (!record || !id || !title) {
    return null;
  }

  const questions: ImmigrationWorkspaceQuestion[] = asQuestionArray(record.questions).map((questionRecord, index) => {
    const type = readString(questionRecord.type);
    const label = readString(questionRecord.label);

    const options = Array.isArray(questionRecord.options)
      ? questionRecord.options
          .map((option) => readRecord(option))
          .filter((option): option is JsonRecord => Boolean(option))
          .map((option, optionIndex) => ({
            id: readString(option.id) ?? `option_${index + 1}_${optionIndex + 1}`,
            label: readString(option.label) ?? `Option ${optionIndex + 1}`,
          }))
      : [];

    return {
      id: readString(questionRecord.id) ?? `question_${index + 1}`,
      label: label ?? `Question ${index + 1}`,
      type: type === "textarea" || type === "date" || type === "single_select" ? type : "text",
      required: questionRecord.required !== false,
      helpText: readString(questionRecord.helpText),
      options,
      canonicalPath: readString(questionRecord.canonicalPath) ?? readString(readRecord(questionRecord.metadata)?.canonicalPath),
      metadata: readRecord(questionRecord.metadata) ?? null,
    };
  });

  return {
    id,
    title,
    description: readString(record.description),
    questions,
  };
}

function normalizeQuestionValue(value: unknown): unknown {
  if (typeof value === "string") {
    return value.trim();
  }
  if (Array.isArray(value)) {
    return value.map((entry) => normalizeQuestionValue(entry));
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as JsonRecord).map(([key, child]) => [key, normalizeQuestionValue(child)]),
    );
  }
  return value;
}

function countAnsweredValues(answers: Record<string, unknown>) {
  return Object.values(answers).filter((value) => {
    if (typeof value === "string") {
      return value.trim().length > 0;
    }
    if (Array.isArray(value)) {
      return value.length > 0;
    }
    return value !== null && value !== undefined;
  }).length;
}

function extractQuestionCanonicalPaths(template: unknown) {
  const normalized = normalizeQuestionnaireTemplateRecord(template);
  const questionPathById = new Map<string, string>();
  normalized?.questions.forEach((question) => {
    const canonicalPath = readString(question.canonicalPath) ?? readString(question.metadata?.canonicalPath);
    if (canonicalPath) {
      questionPathById.set(question.id, canonicalPath);
    }
  });
  return questionPathById;
}

function setNestedValue(target: JsonRecord, path: string, value: unknown) {
  const segments = path.split(".").filter(Boolean);
  if (!segments.length) {
    return;
  }

  let cursor: JsonRecord = target;
  segments.forEach((segment, index) => {
    if (index === segments.length - 1) {
      cursor[segment] = value;
      return;
    }

    const existing = readRecord(cursor[segment]) ?? {};
    cursor[segment] = existing;
    cursor = existing;
  });
}

function mergeJsonRecords(base: JsonRecord, patch: JsonRecord): JsonRecord {
  const merged: JsonRecord = { ...base };

  Object.entries(patch).forEach(([key, patchValue]) => {
    const baseValue = merged[key];
    if (
      patchValue
      && typeof patchValue === "object"
      && !Array.isArray(patchValue)
      && baseValue
      && typeof baseValue === "object"
      && !Array.isArray(baseValue)
    ) {
      merged[key] = mergeJsonRecords(baseValue as JsonRecord, patchValue as JsonRecord);
      return;
    }

    merged[key] = patchValue;
  });

  return merged;
}

function hasMeaningfulCanonicalAnswerValue(value: unknown): boolean {
  if (value === null || value === undefined) {
    return false;
  }
  if (typeof value === "string") {
    return value.trim().length > 0;
  }
  if (Array.isArray(value)) {
    return value.length > 0 && value.some((entry) => hasMeaningfulCanonicalAnswerValue(entry));
  }
  if (typeof value === "object") {
    return Object.values(value as JsonRecord).some((entry) => hasMeaningfulCanonicalAnswerValue(entry));
  }
  return true;
}

function splitMatterBankDisplayName(displayName: string | null) {
  const parts = (displayName ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return {
      familyName: null,
      givenNames: null,
    };
  }

  if (parts.length === 1) {
    return {
      familyName: parts[0] ?? null,
      givenNames: null,
    };
  }

  return {
    familyName: parts[parts.length - 1] ?? null,
    givenNames: parts.slice(0, -1).join(" ") || null,
  };
}

function buildMatterBankSyntheticRecord(args: {
  canonicalPath: string;
  answer: unknown;
  personId?: string | null;
  sourceKind?: SmartIntakeCanonicalAnswerSourceKind;
  sourceLabel: string;
  questionId?: string | null;
}) : SmartIntakeCanonicalAnswerRecord | null {
  if (!hasMeaningfulCanonicalAnswerValue(args.answer)) {
    return null;
  }

  const now = "2026-05-08T00:00:00.000Z";
  return {
    id: `synthetic:${args.personId ?? "__matter__"}:${args.canonicalPath}`,
    personId: readString(args.personId),
    requestId: null,
    sourceSubmissionId: null,
    sourceDocumentId: null,
    sourceKey: `synthetic:${args.personId ?? "__matter__"}:${args.canonicalPath}`,
    sourceKind: args.sourceKind ?? "system_backfill",
    questionId: readString(args.questionId),
    canonicalPath: args.canonicalPath,
    answer: args.answer,
    confirmationState: "confirmed_by_rcic",
    extractedConfidence: null,
    metadata: {
      sourceSurface: "matter_bank_seed",
      sourceLabel: args.sourceLabel,
      synthetic: true,
    },
    createdAt: now,
    updatedAt: now,
  };
}

function selectMatterBankSeedPerson(
  people: readonly MatterBankSeedPersonRow[],
  namespace: string,
) {
  switch (namespace) {
    case "client":
      return people.find((person) => person.role_key === "principal_applicant" || person.is_primary_contact) ?? people[0] ?? null;
    case "spouse":
      return people.find((person) => person.role_key === "spouse") ?? null;
    case "child":
      return people.find((person) => person.role_key === "child" || person.role_key === "dependent") ?? null;
    case "sponsor":
      return people.find((person) => person.role_key === "sponsor") ?? null;
    default:
      return null;
  }
}

function readMatterBankSeedMetadataValue(record: JsonRecord | null, keys: readonly string[]) {
  const seedRecord = readRecord(record?.canonicalSeed) ?? record ?? {};
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(seedRecord, key)) {
      const value = (seedRecord as JsonRecord)[key];
      if (hasMeaningfulCanonicalAnswerValue(value)) {
        return value;
      }
    }
  }
  return null;
}

function buildMatterBankSeedMetadataKeys(value: string) {
  const camelCase = value.replace(/_([a-z0-9])/g, (_, character: string) => character.toUpperCase());
  return [...new Set([value, camelCase])];
}

function buildMatterBankSeedValue(args: {
  canonicalPath: string;
  matter: MatterBankSeedMatterRow | null;
  people: readonly MatterBankSeedPersonRow[];
}) {
  const [namespace, ...suffixParts] = args.canonicalPath.split(".");
  const suffix = suffixParts.join(".");
  const person = selectMatterBankSeedPerson(args.people, namespace ?? "client");
  const personMetadata = readRecord(person?.metadata);
  const matterMetadata = readRecord(args.matter?.metadata);
  const spouse = selectMatterBankSeedPerson(args.people, "spouse");
  const childCount = args.people.filter((candidate) => candidate.role_key === "child" || candidate.role_key === "dependent").length;
  const splitName = splitMatterBankDisplayName(readString(person?.display_name));
  const metadataKeys = buildMatterBankSeedMetadataKeys(suffix);
  const explicitValue = (() => {
    switch (suffix) {
      case "full_name":
        return readString(person?.display_name);
      case "family_name":
        return splitName.familyName;
      case "given_names":
        return splitName.givenNames;
      case "dob":
        return readString(person?.date_of_birth)
          ?? readString(readMatterBankSeedMetadataValue(personMetadata, ["dob", "dateOfBirth"]));
      case "uci":
        return readString(readMatterBankSeedMetadataValue(personMetadata, ["uci"]));
      case "passport_number":
        return readString(readMatterBankSeedMetadataValue(personMetadata, ["passportNumber", "passport_number"]));
      case "passport_expiry":
        return readString(readMatterBankSeedMetadataValue(personMetadata, ["passportExpiry", "passport_expiry"]));
      case "sex":
        return readString(readMatterBankSeedMetadataValue(personMetadata, ["sex"]));
      case "country_of_birth":
        return readString(readMatterBankSeedMetadataValue(personMetadata, ["countryOfBirth", "country_of_birth"]));
      case "city_of_birth":
        return readString(readMatterBankSeedMetadataValue(personMetadata, ["cityOfBirth", "city_of_birth"]));
      case "country_of_citizenship":
        return readString(person?.citizenship)
          ?? readString(readMatterBankSeedMetadataValue(personMetadata, ["countryOfCitizenship", "country_of_citizenship"]));
      case "current_address":
        return readMatterBankSeedMetadataValue(personMetadata, ["currentAddress", "current_address", "address"]);
      case "email":
        return readString(person?.email)
          ?? readString(readMatterBankSeedMetadataValue(personMetadata, ["email"]));
      case "phone_primary":
      case "phone":
        return readString(readMatterBankSeedMetadataValue(personMetadata, ["phonePrimary", "phone_primary", "phone"]));
      case "marital_status":
        return readString(readMatterBankSeedMetadataValue(personMetadata, ["maritalStatus", "marital_status"]))
          ?? (namespace === "client" ? (spouse ? "Married" : "Single") : null);
      case "travel_history_10y":
        return readMatterBankSeedMetadataValue(personMetadata, ["travelHistory10y", "travel_history_10y"]);
      case "application_fee_paid":
        return readMatterBankSeedMetadataValue(personMetadata, ["applicationFeePaid", "application_fee_paid"])
          ?? readMatterBankSeedMetadataValue(matterMetadata, ["applicationFeePaid", "application_fee_paid"]);
      case "children_count":
      case "count":
        return namespace === "children" ? childCount : null;
      case "children_list":
      case "list":
        if (namespace !== "children") {
          return null;
        }
        return args.people
          .filter((candidate) => candidate.role_key === "child" || candidate.role_key === "dependent")
          .map((candidate) => readString(candidate.display_name))
          .filter((entry): entry is string => Boolean(entry))
          .join(", ");
      case "accompanying":
        return person?.accompanying === null || person?.accompanying === undefined
          ? null
          : (person.accompanying ? "Yes" : "No");
      case "family_size_for_pof":
        return 1 + (spouse ? 1 : 0) + childCount;
      default:
        return null;
    }
  })();

  if (hasMeaningfulCanonicalAnswerValue(explicitValue)) {
    return explicitValue;
  }

  if (namespace === "matter") {
    return readMatterBankSeedMetadataValue(matterMetadata, metadataKeys);
  }

  return readMatterBankSeedMetadataValue(personMetadata, metadataKeys)
    ?? (namespace === "client" ? readMatterBankSeedMetadataValue(matterMetadata, metadataKeys) : null);
}

function buildMatterBankLegacyFallbackRecord(args: {
  canonicalPath: string;
  state: SmartIntakeCanonicalAnswerState;
}) : SmartIntakeCanonicalAnswerRecord | null {
  const fallbackPaths = MATTER_BANK_LEGACY_PATH_FALLBACKS[args.canonicalPath] ?? [];
  for (const fallbackPath of fallbackPaths) {
    const resolved = args.state.resolved.find((entry) => entry.canonicalPath === fallbackPath);
    const representative = resolved?.supportingAnswers[0] ?? null;
    if (!resolved || !representative || !hasMeaningfulCanonicalAnswerValue(resolved.answer)) {
      continue;
    }

    if (fallbackPath.endsWith(".full_name") && typeof resolved.answer === "string") {
      const splitName = splitMatterBankDisplayName(resolved.answer);
      const answer = args.canonicalPath.endsWith(".family_name")
        ? splitName.familyName
        : args.canonicalPath.endsWith(".given_names")
          ? splitName.givenNames
          : null;
      return buildMatterBankSyntheticRecord({
        canonicalPath: args.canonicalPath,
        answer,
        personId: representative.personId,
        sourceKind: "system_backfill",
        questionId: representative.questionId,
        sourceLabel: `Derived from legacy ${fallbackPath}`,
      });
    }

    return buildMatterBankSyntheticRecord({
      canonicalPath: args.canonicalPath,
      answer: resolved.answer,
      personId: representative.personId,
      sourceKind: "system_backfill",
      questionId: representative.questionId,
      sourceLabel: `Derived from legacy ${fallbackPath}`,
    });
  }

  return null;
}

export function buildMatterBankSeedCanonicalAnswerRecords(args: {
  canonicalPaths: readonly string[];
  state: SmartIntakeCanonicalAnswerState;
  matter: MatterBankSeedMatterRow | null;
  people: readonly MatterBankSeedPersonRow[];
}) : readonly SmartIntakeCanonicalAnswerRecord[] {
  const existingPaths = new Set(args.state.records.map((record) => record.canonicalPath));
  const syntheticRecords: SmartIntakeCanonicalAnswerRecord[] = [];

  [...new Set(args.canonicalPaths)]
    .filter((canonicalPath) => readString(canonicalPath))
    .forEach((canonicalPath) => {
      if (existingPaths.has(canonicalPath)) {
        return;
      }

      const legacyFallbackRecord = buildMatterBankLegacyFallbackRecord({
        canonicalPath,
        state: args.state,
      });
      if (legacyFallbackRecord) {
        syntheticRecords.push(legacyFallbackRecord);
        existingPaths.add(canonicalPath);
        return;
      }

      const seedValue = buildMatterBankSeedValue({
        canonicalPath,
        matter: args.matter,
        people: args.people,
      });
      if (!hasMeaningfulCanonicalAnswerValue(seedValue)) {
        return;
      }

      const [namespace] = canonicalPath.split(".");
      const person = selectMatterBankSeedPerson(args.people, namespace ?? "client");
      const syntheticRecord = buildMatterBankSyntheticRecord({
        canonicalPath,
        answer: seedValue,
        personId: person?.id ?? null,
        sourceKind: "system_backfill",
        sourceLabel: "Portal seed",
      });
      if (!syntheticRecord) {
        return;
      }

      syntheticRecords.push(syntheticRecord);
      existingPaths.add(canonicalPath);
    });

  return syntheticRecords;
}

function formatMatterFormFieldValue(args: {
  rawValue: unknown;
  inputType: string;
  options: readonly { id: string; label: string }[];
}) {
  if (args.rawValue === null || args.rawValue === undefined) {
    return {
      inputValue: null,
      displayValue: null,
    };
  }

  if (args.inputType === "date" && typeof args.rawValue === "string") {
    const trimmed = args.rawValue.trim();
    const matchedDate = trimmed.match(/^(\d{4}-\d{2}-\d{2})/);
    return {
      inputValue: matchedDate?.[1] ?? (trimmed || null),
      displayValue: matchedDate?.[1] ?? (trimmed || null),
    };
  }

  if ((args.inputType === "select" || args.inputType === "single_select") && typeof args.rawValue === "string") {
    const trimmed = args.rawValue.trim();
    const normalized = trimmed.toLowerCase();
    const matched = args.options.find((option) => (
      option.id.trim().toLowerCase() === normalized
      || option.label.trim().toLowerCase() === normalized
    )) ?? null;
    return matched
      ? {
          inputValue: matched.id,
          displayValue: matched.label,
        }
      : {
          inputValue: trimmed || null,
          displayValue: trimmed || null,
        };
  }

  if (typeof args.rawValue === "string") {
    const trimmed = args.rawValue.trim();
    return {
      inputValue: trimmed || null,
      displayValue: trimmed || null,
    };
  }

  if (typeof args.rawValue === "number" || typeof args.rawValue === "boolean") {
    return {
      inputValue: String(args.rawValue),
      displayValue: String(args.rawValue),
    };
  }

  if (Array.isArray(args.rawValue)) {
    const displayValue = args.rawValue
      .map((entry) => {
        if (typeof entry === "string") {
          return entry.trim();
        }
        return JSON.stringify(entry);
      })
      .filter(Boolean)
      .join(", ");
    return {
      inputValue: displayValue || null,
      displayValue: displayValue || null,
    };
  }

  const serialized = JSON.stringify(args.rawValue);
  return {
    inputValue: serialized && serialized !== "{}" ? serialized : null,
    displayValue: serialized && serialized !== "{}" ? serialized : null,
  };
}

function buildMatterFormSourceLabel(record: {
  metadata: JsonRecord;
  sourceKind: SmartIntakeCanonicalAnswerSourceKind;
}) {
  return readString(record.metadata.sourceLabel)
    ?? readString(record.metadata.documentLabel)
    ?? readString(record.metadata.sourceDocumentName)
    ?? (record.sourceKind === "questionnaire_submission"
      ? "previous questionnaire"
      : record.sourceKind === "consultant_override"
        ? "case team override"
        : record.sourceKind === "system_backfill"
          ? "case file"
          : "uploaded document");
}

function buildStableJsonValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((entry) => buildStableJsonValue(entry));
  }
  if (value && typeof value === "object") {
    return Object.keys(value as JsonRecord)
      .sort((left, right) => left.localeCompare(right))
      .reduce<JsonRecord>((record, key) => {
        record[key] = buildStableJsonValue((value as JsonRecord)[key]);
        return record;
      }, {});
  }
  return value;
}

function stringifyStableJson(value: unknown) {
  return JSON.stringify(buildStableJsonValue(value));
}

function buildMatterFormConflictOptions(args: {
  inputType: string;
  options: readonly { id: string; label: string }[];
  supportingAnswers: Awaited<ReturnType<typeof loadImmigrationCanonicalAnswerState>>["resolved"][number]["supportingAnswers"];
}) {
  const groups = new Map<string, Array<(typeof args.supportingAnswers)[number]>>();

  args.supportingAnswers.forEach((record) => {
    const key = stringifyStableJson(record.answer);
    const bucket = groups.get(key) ?? [];
    bucket.push(record);
    groups.set(key, bucket);
  });

  return [...groups.entries()].map(([answerKey, records]) => {
    const representative = records[0];
    const value = formatMatterFormFieldValue({
      rawValue: representative?.answer,
      inputType: args.inputType,
      options: args.options,
    });
    const sourceLabels = [...new Set(
      records
        .map((record) => buildMatterFormSourceLabel(record))
        .filter((label): label is string => Boolean(label)),
    )];

    return {
      answerKey,
      inputValue: value.inputValue,
      displayValue: value.displayValue,
      sourceLabel: sourceLabels[0] ?? null,
      sourceLabels,
      sourceKind: representative?.sourceKind ?? "document_extraction",
      confirmationState: representative?.confirmationState ?? "unconfirmed",
      sourceSubmissionId: representative?.sourceSubmissionId ?? null,
      sourceDocumentId: representative?.sourceDocumentId ?? null,
      extractedConfidence: representative?.extractedConfidence ?? null,
      sourceCount: records.length,
    } satisfies SmartIntakeMatterFormConflictOption;
  });
}

function buildMatterBankProfileJson(
  resolvedAnswers: readonly Awaited<ReturnType<typeof loadImmigrationCanonicalAnswerState>>["resolved"][number][],
) {
  const profileJson: JsonRecord = {};
  resolvedAnswers.forEach((answer) => {
    if (!hasMeaningfulCanonicalAnswerValue(answer.answer)) {
      return;
    }
    setNestedValue(profileJson, answer.canonicalPath, answer.answer);
  });
  return profileJson;
}

function resolveCanonicalPathPersonId(args: {
  canonicalPath: string;
  people: readonly MatterBankSeedPersonRow[];
}) {
  const namespace = args.canonicalPath.split(".")[0] ?? "client";
  return selectMatterBankSeedPerson(args.people, namespace)?.id ?? null;
}

type MatterBankCanonicalAnswerScope = {
  mode: "matter" | "person" | "mixed" | "family";
  personId: string | null;
  personIds: readonly string[];
};

type MatterBankAnswerScopeStrategy = "selected_person" | "matter_family";

type MatterBankCanonicalAnswerState = Awaited<ReturnType<typeof loadImmigrationCanonicalAnswerState>>;
type MatterBankResolvedCanonicalAnswer = MatterBankCanonicalAnswerState["resolved"][number];

export function resolveMatterBankCanonicalAnswerScope(args: {
  sourceRequests: readonly Pick<SmartIntakeMatterFormSourceRequest, "personId">[];
  selectedPersonId?: string | null;
  answerScopeStrategy?: MatterBankAnswerScopeStrategy | null;
}): MatterBankCanonicalAnswerScope {
  const strategy = args.answerScopeStrategy === "matter_family"
    ? "matter_family"
    : "selected_person";
  const selectedPersonId = readString(args.selectedPersonId);
  const personIds = [...new Set(
    [
      ...args.sourceRequests
        .map((request) => readString(request.personId))
        .filter((personId): personId is string => Boolean(personId)),
      ...(selectedPersonId ? [selectedPersonId] : []),
    ],
  )];

  if (strategy === "matter_family") {
    return {
      mode: "family",
      personId: null,
      personIds,
    };
  }

  if (selectedPersonId) {
    return {
      mode: "person",
      personId: selectedPersonId,
      personIds: [selectedPersonId],
    };
  }

  if (personIds.length === 1) {
    return {
      mode: "person",
      personId: personIds[0] ?? null,
      personIds,
    };
  }

  if (personIds.length === 0) {
    return {
      mode: "matter",
      personId: null,
      personIds,
    };
  }

  return {
    mode: "mixed",
    personId: null,
    personIds,
  };
}

export function buildMatterBankScopedCanonicalAnswerSelection(args: {
  canonicalAnswerState: MatterBankCanonicalAnswerState;
  sourceRequests: readonly Pick<SmartIntakeMatterFormSourceRequest, "personId">[];
  selectedPersonId?: string | null;
  answerScopeStrategy?: MatterBankAnswerScopeStrategy | null;
}) {
  const answerScope = resolveMatterBankCanonicalAnswerScope({
    sourceRequests: args.sourceRequests,
    selectedPersonId: args.selectedPersonId,
    answerScopeStrategy: args.answerScopeStrategy,
  });
  const scopedState = answerScope.mode === "family"
    ? args.canonicalAnswerState
    : scopeImmigrationCanonicalAnswerState({
        state: args.canonicalAnswerState,
        personId: answerScope.mode === "person" ? answerScope.personId : null,
      });

  return {
    answerScope,
    scopedState,
    resolvedByPath: new Map<string, MatterBankResolvedCanonicalAnswer>(
      scopedState.resolved.map((answer: MatterBankResolvedCanonicalAnswer) => [answer.canonicalPath, answer]),
    ),
  };
}

function readMatterBankAnswerScopeStrategy(version: SmartIntakeFormTemplateVersion): MatterBankAnswerScopeStrategy {
  return readString(version.ruleJson.answerScopeStrategy) === "matter_family"
    ? "matter_family"
    : "selected_person";
}

function resolveMappingBindingRecords(target: unknown) {
  const record = readRecord(target) ?? {};
  const bindings = Array.isArray(record.bindings)
    ? record.bindings
        .map((entry) => readRecord(entry))
        .filter((entry): entry is JsonRecord => Boolean(entry))
    : [];

  return bindings.length > 0 ? bindings : [record];
}

function mappingBindingHasXfaTarget(record: JsonRecord) {
  return Boolean(readString(record.xfaPathTemplate) ?? readString(record.xfa_path_template));
}

function mappingBindingHasLegacyTarget(record: JsonRecord | null) {
  if (!record) {
    return false;
  }

  if (typeof record.targets === "string") {
    return readString(record.targets) !== null;
  }

  if (Array.isArray(record.targets)) {
    return record.targets.some((entry) => readString(entry) !== null);
  }

  return false;
}

function fieldUsesTravelDidNotTravelBinding(args: {
  version: SmartIntakeFormTemplateVersion;
  canonicalPath: string;
}) {
  const mappingEntry = args.version.bankFieldMappings?.find((entry) => entry.canonicalIdentifier === args.canonicalPath);
  const rawTarget = mappingEntry?.mappingJson
    ?? (readRecord(args.version.fieldMappingJson) ?? {})[args.canonicalPath];
  return resolveMappingBindingRecords(rawTarget).some((record) => {
    const formatter = readString(record.transformKey)
      ?? readString(record.transform_key)
      ?? mappingEntry?.formatterKey;
    return formatter === "travel_history_did_not_travel";
  });
}

function fieldHasResolvedMatterBankValue(args: {
  version: SmartIntakeFormTemplateVersion;
  canonicalPath: string;
  answer: unknown;
}) {
  if (hasMeaningfulCanonicalAnswerValue(args.answer)) {
    return true;
  }

  return Array.isArray(args.answer) && fieldUsesTravelDidNotTravelBinding(args);
}

function resolveMatterFormMappingStatus(args: {
  version: SmartIntakeFormTemplateVersion;
  canonicalPath: string;
}) {
  const formatterBindings = readRecord(args.version.formatterBindingsJson) ?? {};
  const mappingEntry = args.version.bankFieldMappings?.find((entry) => entry.canonicalIdentifier === args.canonicalPath);
  const rawTarget = mappingEntry?.mappingJson
    ?? (readRecord(args.version.fieldMappingJson) ?? {})[args.canonicalPath];
  const mappingRecord = readRecord(rawTarget) ?? {};
  const bindingRecords = resolveMappingBindingRecords(rawTarget);
  const xfaPathTemplate = readString(mappingRecord.xfaPathTemplate)
    ?? readString(mappingRecord.xfa_path_template)
    ?? bindingRecords
      .map((record) => readString(record.xfaPathTemplate) ?? readString(record.xfa_path_template))
      .find((entry): entry is string => Boolean(entry))
    ?? null;
  const legacyTargets = Array.isArray(rawTarget)
    ? rawTarget
    : bindingRecords.flatMap((record) => (
        Array.isArray(record.targets)
          ? record.targets
          : typeof record.targets === "string"
            ? [record.targets]
            : []
      ));
  const hasMappedBinding = bindingRecords.some((record) => mappingBindingHasXfaTarget(record));
  const hasLegacyBinding = legacyTargets.some((entry) => typeof entry === "string" && entry.trim().length > 0)
    || bindingRecords.some((record) => mappingBindingHasLegacyTarget(record));

  return {
    mappingEntry,
    formatterName: mappingEntry?.formatterKey ?? readString(formatterBindings[args.canonicalPath]),
    status: hasMappedBinding || xfaPathTemplate
      ? "mapped" as const
      : hasLegacyBinding
        ? "legacy" as const
        : "unmapped" as const,
  };
}

function supportsMatterFormGenerationFlow(mappingStatus: "mapped" | "legacy" | "unmapped") {
  return mappingStatus === "mapped" || mappingStatus === "legacy";
}

function derivePendingFormGenerationStatus(args: {
  hasProfileVersion: boolean;
  hasCurrentGeneration: boolean;
  generationWarningCount: number;
}) : SmartIntakeFormGenerationStatus {
  if (!args.hasProfileVersion) {
    return "not_generated";
  }

  if (args.hasCurrentGeneration) {
    return "stale";
  }

  if (args.generationWarningCount > 0) {
    return "ready_with_warnings";
  }

  return "ready_to_generate";
}

function normalizeMatterGeneratedStatus(args: {
  runStatus: string;
  completedAt: string | null;
  latestFieldUpdatedAt: string | null;
  warningCount: number;
}) {
  if (args.runStatus === "queued" || args.runStatus === "processing") {
    return "generating" as const;
  }
  if (args.runStatus === "failed") {
    return "failed" as const;
  }
  if (
    (args.runStatus === "completed" || args.runStatus === "completed_with_warnings")
    && args.completedAt
    && args.latestFieldUpdatedAt
    && Date.parse(args.latestFieldUpdatedAt) > Date.parse(args.completedAt)
  ) {
    return "stale" as const;
  }
  if (args.runStatus === "completed_with_warnings" || args.warningCount > 0) {
    return "ready_with_warnings" as const;
  }
  if (args.runStatus === "completed") {
    return "ready" as const;
  }
  return "not_generated" as const;
}

function mapBankInputTypeToQuestionType(inputType: string): ImmigrationWorkspaceQuestion["type"] {
  switch (inputType) {
    case "date":
      return "date";
    case "longtext":
      return "textarea";
    case "select":
      return "single_select";
    default:
      return "text";
  }
}

async function createActivityEvent(args: {
  db: QueueCapableDb;
  session: MatterSession;
  actorId?: string | null;
  actorType: string;
  eventType: string;
  summary: string;
  personId?: string | null;
  requestId?: string | null;
  payload?: JsonRecord | null;
}) {
  await args.db.from("immigration_activity_events").insert({
    tenant_id: args.session.tenantId,
    portal_id: args.session.portalId,
    matter_id: args.session.matterId,
    person_id: args.personId ?? null,
    request_id: args.requestId ?? null,
    actor_id: args.actorId ?? null,
    actor_type: args.actorType,
    event_type: args.eventType,
    summary: args.summary,
    payload_json: args.payload ?? {},
  });
}

async function ensureQuestionnaireReviewTask(args: {
  db: QueueCapableDb;
  session: MatterSession;
  requestId: string;
  personId?: string | null;
  requestTitle: string;
  priority: string;
}) {
  const existingTask = await args.db
    .from("immigration_review_tasks")
    .select("id")
    .eq("matter_id", args.session.matterId)
    .eq("task_type", "smart_intake_review")
    .eq("request_id", args.requestId)
    .in("status", ["open", "in_review"])
    .maybeSingle();

  if (existingTask.data?.id) {
    return String(existingTask.data.id);
  }

  const { data, error } = await args.db
    .from("immigration_review_tasks")
    .insert({
      tenant_id: args.session.tenantId,
      matter_id: args.session.matterId,
      request_id: args.requestId,
      person_id: args.personId ?? null,
      task_type: "smart_intake_review",
      title: `Review ${args.requestTitle}`,
      summary: "A Smart Intake submission is ready for consultant review.",
      priority: args.priority === "high" ? "high" : "normal",
      status: "open",
    })
    .select("id")
    .single();

  if (error) {
    throw new Error(error.message || "Failed to create Smart Intake review task.");
  }

  return readString(data?.id) ?? null;
}

async function resolveMatterSession(args: {
  db: QueueCapableDb;
  portalId: string;
  tenantId: string;
}) : Promise<MatterSession> {
  await ensureImmigrationWorkspaceSeedForPortal({
    db: args.db as never,
    portalId: args.portalId,
  });

  const { data, error } = await args.db
    .from("immigration_matters")
    .select("id, tenant_id, owner_user_id, portal_id")
    .eq("portal_id", args.portalId)
    .maybeSingle();

  if (error || !data?.id || !data.tenant_id) {
    throw new Error(error?.message || "Failed to resolve immigration matter.");
  }
  if (String(data.tenant_id) !== args.tenantId) {
    throw new Error("This matter does not belong to the authenticated tenant.");
  }

  return {
    portalId: String(data.portal_id ?? args.portalId),
    matterId: String(data.id),
    tenantId: String(data.tenant_id),
    ownerUserId: readString(data.owner_user_id),
  };
}

async function loadSmartIntakeRequest(args: {
  db: QueueCapableDb;
  matterId: string;
  requestId: string;
}) {
  const { data, error } = await args.db
    .from("immigration_requests")
    .select("id, matter_id, request_group_id, person_id, stage_key, title, description, priority, blocking, status, due_at, metadata, questionnaire_template_json")
    .eq("matter_id", args.matterId)
    .eq("id", args.requestId)
    .maybeSingle();

  if (error || !data?.id) {
    throw new Error(error?.message || "Smart Intake request not found.");
  }

  const metadata = readSmartIntakeMetadata(data.metadata);
  if (!metadata?.isSmartIntake) {
    throw new Error("Request is not a Smart Intake.");
  }

  return data as SmartIntakeRequestRow;
}

async function loadSmartIntakeTemplate(args: {
  db: QueueCapableDb;
  templateId: string;
}) {
  const { data, error } = await args.db
    .from("immigration_smart_intake_templates")
    .select("id, slug, title, description, stage_key, purpose_copy, default_language, recipient_rules_json, reminder_policy_json, supplemental_questions_json, form_template_version_ids, metadata")
    .eq("id", args.templateId)
    .maybeSingle();

  if (error || !data?.id) {
    throw new Error(error?.message || "Smart Intake template not found.");
  }

  return data;
}

async function loadFormTemplateVersions(args: {
  db: QueueCapableDb;
  tenantId: string;
  formTemplateVersionIds: readonly string[];
}) : Promise<SmartIntakeFormTemplateVersion[]> {
  return loadSmartIntakeFormTemplateVersionsWithBank({
    db: args.db,
    tenantId: args.tenantId,
    formTemplateVersionIds: args.formTemplateVersionIds,
  });
}

function extractSupplementalQuestionsFromTemplate(template: unknown): SmartIntakeSupplementalQuestion[] {
  const normalized = normalizeQuestionnaireTemplateRecord(template);
  if (!normalized) {
    return [];
  }

  return normalized.questions
    .filter((question) => {
      const canonicalPath = readString(question.canonicalPath) ?? readString(question.metadata?.canonicalPath);
      return canonicalPath?.startsWith("supplemental.") ?? false;
    })
    .map((question) => ({
      id: question.id,
      label: question.label,
      type: question.type,
      required: question.required,
      helpText: question.helpText,
      canonicalPath: readString(question.canonicalPath) ?? readString(question.metadata?.canonicalPath),
      metadata: readRecord(question.metadata),
      options: [...(question.options ?? [])],
    }));
}

async function loadLatestCurrentFormTemplateVersions(args: {
  db: QueueCapableDb;
  tenantId: string;
  formTemplateVersionIds: readonly string[];
}) {
  const { data, error } = await args.db
    .from("immigration_form_template_versions")
    .select("id, form_template_id")
    .eq("tenant_id", args.tenantId)
    .in("id", args.formTemplateVersionIds.length ? args.formTemplateVersionIds : ["00000000-0000-0000-0000-000000000000"]);

  if (error) {
    throw new Error(error.message || "Failed to resolve pinned form template ids.");
  }

  const pinnedRows = (data ?? []) as Array<{ id: string; form_template_id: string }>;
  const templateIds = [...new Set(pinnedRows.map((row) => row.form_template_id))];
  if (!templateIds.length) {
    return [] as string[];
  }

  const { data: templateRows, error: templateError } = await args.db
    .from("immigration_form_templates")
    .select("id, current_version_id")
    .eq("tenant_id", args.tenantId)
    .in("id", templateIds);

  if (templateError) {
    throw new Error(templateError.message || "Failed to resolve current form template versions.");
  }

  return ((templateRows ?? []) as Array<{ id: string; current_version_id?: string | null }>)
    .map((row) => readString(row.current_version_id))
    .filter((entry): entry is string => Boolean(entry));
}

function summarizeWarnings(warnings: readonly SmartIntakeGenerationWarning[]) {
  return {
    blockingCount: warnings.filter((warning) => warning.blocking).length,
    totalCount: warnings.length,
  };
}

async function buildGenerationPreview(args: {
  db: QueueCapableDb;
  tenantId: string;
  profileJson: JsonRecord;
  formTemplateVersionIds: readonly string[];
  formVersionSnapshots?: readonly SmartIntakeFormTemplateVersion[] | null;
}) {
  const formVersions = args.formVersionSnapshots?.length
    ? [...args.formVersionSnapshots]
    : await loadFormTemplateVersions({
        db: args.db,
        tenantId: args.tenantId,
        formTemplateVersionIds: args.formTemplateVersionIds,
      });
  const preview = buildSmartIntakeRenderPreview({
    profile: args.profileJson,
    formVersions,
  });

  return {
    formVersions,
    preview,
    warningSummary: summarizeWarnings(preview.warnings),
  };
}

function buildMatterSourceRequestSummary(
  request: SmartIntakeRequestSummary,
): SmartIntakeMatterFormSourceRequest {
  return {
    requestId: request.requestId,
    requestGroupId: request.requestGroupId,
    personId: request.personId,
    title: request.title,
    stageKey: request.stageKey,
    formTemplateVersionIds: request.formTemplateVersionIds,
  };
}

function sortFormTemplateVersionsByPreference(left: SmartIntakeFormTemplateVersion, right: SmartIntakeFormTemplateVersion) {
  const labelComparison = right.versionLabel.localeCompare(left.versionLabel);
  if (labelComparison !== 0) {
    return labelComparison;
  }
  return right.id.localeCompare(left.id);
}

async function loadMatterBankGenerationHistory(args: {
  db: QueueCapableDb;
  matterId: string;
  formTemplateVersionIds: readonly string[];
  latestFieldUpdatedAtByFormVersionId: ReadonlyMap<string, string | null>;
}) {
  if (args.formTemplateVersionIds.length === 0) {
    return new Map<string, SmartIntakeMatterGeneratedArtifactSummary[]>();
  }

  const matterConnection = await loadMatterBrowserExtensionConnection({
    db: args.db,
    matterId: args.matterId,
  });
  const runResult = await args.db
    .from("immigration_form_render_runs")
    .select("id, request_id, request_group_id, profile_version_id, run_kind, status, form_template_version_ids, warning_count, queued_at, completed_at")
    .eq("matter_id", args.matterId)
    .order("queued_at", { ascending: false });

  if (runResult.error) {
    throwSmartIntakeSchemaAwareError({
      error: runResult.error,
      fallbackMessage: "Failed to load form generation history.",
      table: "immigration_form_render_runs",
    });
  }

  const targetIds = new Set(args.formTemplateVersionIds);
  const runs = ((runResult.data ?? []) as FormRenderRunHistoryRow[])
    .filter((run) => {
      const versionIds = readStringArray(run.form_template_version_ids);
      return (readString(run.run_kind) ?? "generation") === "generation"
        && versionIds.some((entry) => targetIds.has(entry));
    })
    .sort((left, right) => compareIsoDatesDesc(
      readString(left.completed_at) ?? readString(left.queued_at),
      readString(right.completed_at) ?? readString(right.queued_at),
    ));

  const runIds = runs.map((run) => String(run.id));
  const outputResult = runIds.length === 0
    ? { data: [] as FormRenderOutputHistoryRow[], error: null }
    : await args.db
        .from("immigration_form_render_outputs")
        .select("id, render_run_id, form_template_version_id, output_type, label, storage_path, file_name, content_type, content_sha256, output_json")
        .in("render_run_id", runIds);

  if (outputResult.error) {
    throwSmartIntakeSchemaAwareError({
      error: outputResult.error,
      fallbackMessage: "Failed to load form generation artifacts.",
      table: "immigration_form_render_outputs",
    });
  }

  const outputsByRunId = new Map<string, FormRenderOutputHistoryRow[]>();
  ((outputResult.data ?? []) as FormRenderOutputHistoryRow[]).forEach((row) => {
    const runId = String(row.render_run_id);
    const bucket = outputsByRunId.get(runId) ?? [];
    bucket.push(row);
    outputsByRunId.set(runId, bucket);
  });

  const historyByFormVersionId = new Map<string, SmartIntakeMatterGeneratedArtifactSummary[]>();
  for (const formTemplateVersionId of args.formTemplateVersionIds) {
    const history = await Promise.all(runs
      .filter((run) => readStringArray(run.form_template_version_ids).includes(formTemplateVersionId))
      .map(async (run) => {
        const runStatus = readString(run.status) ?? "queued";
        const outputs = outputsByRunId.get(String(run.id)) ?? [];
        const pdfOutput = isCompletedRenderRunStatus(runStatus)
          ? outputs.find((output) => (
              output.output_type === "pdf"
              && readString(output.form_template_version_id) === formTemplateVersionId
            )) ?? outputs.find((output) => output.output_type === "pdf") ?? null
          : null;
        const previewPdfOutput = isCompletedRenderRunStatus(runStatus)
          ? outputs.find((output) => (
              isPreviewPdfOutputRow(output)
              && readString(output.form_template_version_id) === formTemplateVersionId
            )) ?? outputs.find((output) => isPreviewPdfOutputRow(output)) ?? null
          : null;
        const previewPageOutputs = isCompletedRenderRunStatus(runStatus)
          ? outputs
              .filter((output) => (
                isPreviewPageImageOutputRow(output)
                && readString(output.form_template_version_id) === formTemplateVersionId
              ))
              .sort((left, right) => {
                const leftPage = readPreviewPageNumber(left);
                const rightPage = readPreviewPageNumber(right);
                if (Number.isFinite(leftPage) && Number.isFinite(rightPage) && leftPage !== rightPage) {
                  return leftPage - rightPage;
                }
                return (readString(left.file_name) ?? "").localeCompare(readString(right.file_name) ?? "");
              })
          : [];
        const completedAt = readString(run.completed_at);
        const pdfStoragePath = readString(pdfOutput?.storage_path);
        const pdfSignedUrl = pdfStoragePath
          ? await getEngagementFileUrl(args.db as SupabaseClient, pdfStoragePath).catch(() => null)
          : null;
        const previewPdfStoragePath = readString(previewPdfOutput?.storage_path);
        const previewPdfSignedUrl = previewPdfStoragePath
          ? await getEngagementFileUrl(args.db as SupabaseClient, previewPdfStoragePath).catch(() => null)
          : null;
        const previewPageImages = await Promise.all(previewPageOutputs.map(async (output) => {
          const storagePath = readString(output.storage_path);
          return {
            outputId: String(output.id),
            fileName: readString(output.file_name),
            storagePath,
            signedUrl: storagePath
              ? await getEngagementFileUrl(args.db as SupabaseClient, storagePath).catch(() => null)
              : null,
            pageNumber: Number.isFinite(readPreviewPageNumber(output)) ? readPreviewPageNumber(output) : 1,
            width: readNumber(readRecord(output.output_json)?.width),
            height: readNumber(readRecord(output.output_json)?.height),
          };
        }));
        return {
          renderRunId: String(run.id),
          requestId: readString(run.request_id),
          formTemplateVersionId,
          status: normalizeMatterGeneratedStatus({
            runStatus,
            completedAt,
            latestFieldUpdatedAt: args.latestFieldUpdatedAtByFormVersionId.get(formTemplateVersionId) ?? null,
            warningCount: readNumber(run.warning_count) ?? 0,
          }),
          warningCount: readNumber(run.warning_count) ?? 0,
          queuedAt: readString(run.queued_at),
          completedAt,
          pdfOutputId: pdfOutput ? String(pdfOutput.id) : null,
          pdfFileName: readString(pdfOutput?.file_name),
          pdfStoragePath,
          pdfSignedUrl,
          pdfContentSha256: readString(pdfOutput?.content_sha256),
          previewPdfOutputId: previewPdfOutput ? String(previewPdfOutput.id) : null,
          previewPdfFileName: readString(previewPdfOutput?.file_name),
          previewPdfStoragePath,
          previewPdfSignedUrl,
          previewPdfContentSha256: readString(previewPdfOutput?.content_sha256),
          previewPageImages,
          extensionConnection: pdfOutput && matterConnection?.outputId === String(pdfOutput.id)
            ? buildExtensionConnectionFromMatterConnection(matterConnection)
            : pdfOutput
              ? readGeneratedArtifactExtensionConnection(pdfOutput)
              : null,
        } satisfies SmartIntakeMatterGeneratedArtifactSummary;
      }));
    historyByFormVersionId.set(formTemplateVersionId, history);
  }

  return historyByFormVersionId;
}

async function loadMatterBankGenerationContext(args: {
  db: PortalServiceRoleDb;
  portalId: string;
  tenantId: string;
  selectedPersonId?: string | null;
}) {
  const session = await resolveMatterSession(args);
  const allSourceRequests = await listImmigrationSmartIntakes(args);
  const selectedPersonId = readString(args.selectedPersonId);
  const sourceRequests = selectedPersonId
    ? allSourceRequests.filter((request) => !request.personId || request.personId === selectedPersonId)
    : allSourceRequests;
  const requestedFormVersionIds = [...new Set(
    sourceRequests.flatMap((request) => request.formTemplateVersionIds),
  )];
  const allFormVersions = requestedFormVersionIds.length > 0
    ? await loadFormTemplateVersions({
        db: args.db,
        tenantId: session.tenantId,
        formTemplateVersionIds: requestedFormVersionIds,
      })
    : [];
  const formVersionsById = new Map(allFormVersions.map((version) => [version.id, version]));

  const sourceRequestsByFormTemplateId = new Map<string, SmartIntakeMatterFormSourceRequest[]>();
  sourceRequests.forEach((request) => {
    const requestSummary = buildMatterSourceRequestSummary(request);
    const formTemplateIds = [...new Set(
      request.formTemplateVersionIds
        .map((versionId) => formVersionsById.get(versionId)?.formTemplateId ?? null)
        .filter((entry): entry is string => Boolean(entry)),
    )];

    formTemplateIds.forEach((formTemplateId) => {
      const bucket = sourceRequestsByFormTemplateId.get(formTemplateId) ?? [];
      if (!bucket.some((entry) => entry.requestId === requestSummary.requestId)) {
        bucket.push(requestSummary);
      }
      sourceRequestsByFormTemplateId.set(formTemplateId, bucket);
    });
  });

  const formVersionsByTemplateId = new Map<string, SmartIntakeFormTemplateVersion[]>();
  allFormVersions.forEach((version) => {
    const bucket = formVersionsByTemplateId.get(version.formTemplateId) ?? [];
    bucket.push(version);
    formVersionsByTemplateId.set(version.formTemplateId, bucket);
  });

  const selectedFormVersions = [...formVersionsByTemplateId.values()]
    .map((versions) => [...versions].sort(sortFormTemplateVersionsByPreference)[0] ?? null)
    .filter((version): version is SmartIntakeFormTemplateVersion => Boolean(version))
    .sort((left, right) => (
      left.officialFormCode.localeCompare(right.officialFormCode)
      || left.title.localeCompare(right.title)
    ));

  const canonicalPaths = [...new Set(
    selectedFormVersions.flatMap((version) => (
      [
        ...(version.bankRequirements ?? []).map((requirement) => requirement.canonicalIdentifier),
        ...(version.bankFieldMappings ?? []).map((mapping) => mapping.canonicalIdentifier),
      ]
    )),
  )];
  const [{ data: matterRow, error: matterError }, { data: peopleRows, error: peopleError }] = await Promise.all([
    args.db
      .from("immigration_matters")
      .select("client_name, metadata")
      .eq("id", session.matterId)
      .maybeSingle(),
    args.db
      .from("immigration_people")
      .select("id, role_key, display_name, email, citizenship, residence_country, date_of_birth, relationship_label, is_primary_contact, accompanying, metadata")
      .eq("matter_id", session.matterId)
      .order("is_primary_contact", { ascending: false })
      .order("display_name", { ascending: true }),
  ]);

  if (matterError) {
    throw new Error(matterError.message || "Failed to load matter-bank seed metadata.");
  }
  if (peopleError) {
    throw new Error(peopleError.message || "Failed to load matter-bank seed people.");
  }

  const matterPeople = ((peopleRows ?? []) as MatterBankSeedPersonRow[]);
  const baseCanonicalAnswerState = canonicalPaths.length > 0
    ? await loadImmigrationCanonicalAnswerState({
        db: args.db,
        matterId: session.matterId,
        canonicalPaths,
      })
    : {
        records: [],
        resolved: [],
        conflicts: [],
      };
  const missingCanonicalPaths = canonicalPaths.filter((canonicalPath) => (
    !baseCanonicalAnswerState.resolved.some((answer) => answer.canonicalPath === canonicalPath)
  ));
  const syntheticCanonicalAnswerRecords = missingCanonicalPaths.length === 0
    ? []
    : buildMatterBankSeedCanonicalAnswerRecords({
        canonicalPaths,
        state: baseCanonicalAnswerState,
        matter: (matterRow ?? null) as MatterBankSeedMatterRow | null,
        people: matterPeople,
      });
  const canonicalAnswerState = syntheticCanonicalAnswerRecords.length > 0
    ? resolveImmigrationCanonicalAnswerState([
        ...baseCanonicalAnswerState.records,
        ...syntheticCanonicalAnswerRecords,
      ])
    : baseCanonicalAnswerState;
  const answerScopeByFormVersionId = new Map<string, MatterBankCanonicalAnswerScope>();
  const scopedCanonicalAnswerStateByFormVersionId = new Map<string, typeof canonicalAnswerState>();
  const resolvedByPathByFormVersionId = new Map<string, Map<string, MatterBankResolvedCanonicalAnswer>>();
  const latestFieldUpdatedAtByFormVersionId = new Map<string, string | null>();
  selectedFormVersions.forEach((version) => {
    const selection = buildMatterBankScopedCanonicalAnswerSelection({
      canonicalAnswerState,
      sourceRequests: sourceRequestsByFormTemplateId.get(version.formTemplateId) ?? [],
      selectedPersonId,
      answerScopeStrategy: readMatterBankAnswerScopeStrategy(version),
    });
    answerScopeByFormVersionId.set(version.id, selection.answerScope);
    scopedCanonicalAnswerStateByFormVersionId.set(version.id, selection.scopedState);
    resolvedByPathByFormVersionId.set(version.id, selection.resolvedByPath);

    const formPaths = new Set((version.bankRequirements ?? []).map((requirement) => requirement.canonicalIdentifier));
    const latestUpdatedAt = selection.scopedState.records
      .filter((record: MatterBankCanonicalAnswerState["records"][number]) => formPaths.has(record.canonicalPath))
      .map((record: MatterBankCanonicalAnswerState["records"][number]) => record.updatedAt)
      .sort(compareIsoDatesDesc)[0] ?? null;
    latestFieldUpdatedAtByFormVersionId.set(version.id, latestUpdatedAt);
  });

  const generationHistoryByFormVersionId = await loadMatterBankGenerationHistory({
    db: args.db,
    matterId: session.matterId,
    formTemplateVersionIds: selectedFormVersions.map((version) => version.id),
    latestFieldUpdatedAtByFormVersionId,
  });

  return {
    session,
    sourceRequests,
    selectedFormVersions,
    sourceRequestsByFormTemplateId,
    canonicalAnswerState,
    matterPeople,
    answerScopeByFormVersionId,
    scopedCanonicalAnswerStateByFormVersionId,
    resolvedByPathByFormVersionId,
    generationHistoryByFormVersionId,
  };
}

function buildMatterBankFormGenerationDetail(args: {
  version: SmartIntakeFormTemplateVersion;
  sourceRequests: readonly SmartIntakeMatterFormSourceRequest[];
  answerScope: MatterBankCanonicalAnswerScope;
  resolvedByPath: ReadonlyMap<string, Awaited<ReturnType<typeof loadImmigrationCanonicalAnswerState>>["resolved"][number]>;
  generationHistory: readonly SmartIntakeMatterGeneratedArtifactSummary[];
}) : SmartIntakeMatterFormGenerationDetail {
  const profileJson = buildMatterBankProfileJson([...args.resolvedByPath.values()]);
  const preview = buildSmartIntakeRenderPreview({
    profile: profileJson,
    formVersions: [args.version],
  });
  const warningsByCanonicalPath = new Map<string, SmartIntakeGenerationWarning[]>();
  preview.warnings.forEach((warning) => {
    const canonicalPath = readString(warning.canonicalPath);
    if (!canonicalPath) {
      return;
    }
    const bucket = warningsByCanonicalPath.get(canonicalPath) ?? [];
    bucket.push(warning);
    warningsByCanonicalPath.set(canonicalPath, bucket);
  });

  const allFields = (args.version.bankRequirements ?? []).map((requirement) => {
    const resolvedAnswer = args.resolvedByPath.get(requirement.canonicalIdentifier);
    const value = formatMatterFormFieldValue({
      rawValue: resolvedAnswer?.answer,
      inputType: requirement.inputType,
      options: requirement.options,
    });
    const mapping = resolveMatterFormMappingStatus({
      version: args.version,
      canonicalPath: requirement.canonicalIdentifier,
    });
    const mappingConnected = supportsMatterFormGenerationFlow(mapping.status);
    const fieldWarnings = warningsByCanonicalPath.get(requirement.canonicalIdentifier) ?? [];
    const blockingReasons = fieldWarnings
      .filter((warning) => warning.blocking)
      .map((warning) => warning.message);
    const hasConflict = resolvedAnswer?.hasConflict ?? false;
    if (hasConflict) {
      blockingReasons.push(`Conflicting matter-bank answers still exist for ${requirement.prompt}.`);
    }

    const hasResolvedValue = fieldHasResolvedMatterBankValue({
      version: args.version,
      canonicalPath: requirement.canonicalIdentifier,
      answer: resolvedAnswer?.answer,
    });
    const needsReview = hasConflict || (
      hasResolvedValue
      && (
        resolvedAnswer?.confirmationState === "unconfirmed"
        || (resolvedAnswer?.sourceKind === "document_extraction"
          && (resolvedAnswer?.extractedConfidence ?? 1) < 0.95)
      )
    );

    const readinessState = mapping.status !== "mapped"
      ? !mappingConnected
        ? "unmapped"
        : !hasResolvedValue && requirement.validationJson.required !== false
          ? "missing"
          : needsReview
            ? "needs_review"
            : "ready"
      : !hasResolvedValue && requirement.validationJson.required !== false
        ? "missing"
        : needsReview
          ? "needs_review"
          : "ready";

    return {
      canonicalPath: requirement.canonicalIdentifier,
      questionId: requirement.questionId,
      label: requirement.prompt,
      helpText: requirement.helpText,
      inputType: requirement.inputType,
      options: requirement.options,
      required: requirement.validationJson.required !== false,
      mappingStatus: mapping.status,
      currentValue: value.displayValue,
      rawValueJson: resolvedAnswer?.answer ?? null,
      sourceKind: resolvedAnswer?.sourceKind ?? null,
      confirmationState: resolvedAnswer?.confirmationState ?? null,
      sourceLabel: resolvedAnswer ? buildMatterFormSourceLabel(resolvedAnswer) : null,
      sourceSubmissionId: resolvedAnswer?.sourceSubmissionId ?? null,
      sourceDocumentId: resolvedAnswer?.sourceDocumentId ?? null,
      extractedConfidence: resolvedAnswer?.extractedConfidence ?? null,
      hasConflict,
      conflictOptions: hasConflict
        ? buildMatterFormConflictOptions({
            inputType: requirement.inputType,
            options: requirement.options,
            supportingAnswers: resolvedAnswer?.supportingAnswers ?? [],
          })
        : [],
      editable: true,
      readinessState,
      blockingReasons: [...new Set(blockingReasons)],
    } satisfies SmartIntakeMatterFormFieldReadiness;
  });

  const readyFields = allFields.filter((field) => field.readinessState === "ready");
  const reviewFields = allFields.filter((field) => field.readinessState === "needs_review");
  const missingFields = allFields.filter((field) => field.readinessState === "missing");
  const unmappedFields = allFields.filter((field) => field.readinessState === "unmapped");
  const scopeBlockingReasons = args.answerScope.mode === "mixed"
    ? [`${args.version.officialFormCode} is attached to multiple family members, so person-specific matter-bank answers are intentionally withheld until this form is narrowed to one family member.`]
    : [];
  const blockingReasons = [
    ...new Set([
      ...scopeBlockingReasons,
      ...preview.blockingWarnings.map((warning) => warning.message),
      ...allFields.flatMap((field) => field.blockingReasons),
    ]),
  ];
  const summary = {
    formTemplateId: args.version.formTemplateId,
    formTemplateVersionId: args.version.id,
    officialFormCode: args.version.officialFormCode,
    title: args.version.title,
    versionLabel: args.version.versionLabel,
    sourceRequests: args.sourceRequests,
    mappedCount: allFields.filter((field) => supportsMatterFormGenerationFlow(field.mappingStatus)).length,
    resolvedCount: allFields.filter((field) => hasMeaningfulCanonicalAnswerValue(field.rawValueJson)).length,
    missingCount: missingFields.length,
    conflictCount: allFields.filter((field) => field.hasConflict).length,
    unmappedCount: allFields.filter((field) => field.mappingStatus === "unmapped").length,
    readyToGenerate: blockingReasons.length === 0,
    blockingReasons,
    latestArtifact: args.generationHistory[0] ?? null,
  } satisfies SmartIntakeMatterFormReadinessSummary;

  return {
    summary,
    sourceRequests: args.sourceRequests,
    readyFields,
    reviewFields,
    missingFields,
    unmappedFields,
    allFields,
    generationHistory: args.generationHistory,
  };
}

export async function listImmigrationMatterFormGenerationReadiness(args: {
  db: PortalServiceRoleDb;
  portalId: string;
  tenantId: string;
  selectedPersonId?: string | null;
}) {
  const context = await loadMatterBankGenerationContext(args);
  return context.selectedFormVersions
    .map((version) => buildMatterBankFormGenerationDetail({
      version,
      sourceRequests: context.sourceRequestsByFormTemplateId.get(version.formTemplateId) ?? [],
      answerScope: context.answerScopeByFormVersionId.get(version.id) ?? {
        mode: "matter",
        personId: null,
        personIds: [],
      },
      resolvedByPath: context.resolvedByPathByFormVersionId.get(version.id) ?? new Map(),
      generationHistory: context.generationHistoryByFormVersionId.get(version.id) ?? [],
    }).summary)
    .sort((left, right) => (
      left.officialFormCode.localeCompare(right.officialFormCode)
      || left.title.localeCompare(right.title)
    ));
}

export async function loadImmigrationMatterFormGenerationDetail(args: {
  db: PortalServiceRoleDb;
  portalId: string;
  tenantId: string;
  formTemplateVersionId: string;
  selectedPersonId?: string | null;
}) {
  const context = await loadMatterBankGenerationContext(args);
  const version = context.selectedFormVersions.find((entry) => entry.id === args.formTemplateVersionId) ?? null;
  if (!version) {
    return null;
  }

  return buildMatterBankFormGenerationDetail({
    version,
    sourceRequests: context.sourceRequestsByFormTemplateId.get(version.formTemplateId) ?? [],
    answerScope: context.answerScopeByFormVersionId.get(version.id) ?? {
      mode: "matter",
      personId: null,
      personIds: [],
    },
    resolvedByPath: context.resolvedByPathByFormVersionId.get(version.id) ?? new Map(),
    generationHistory: context.generationHistoryByFormVersionId.get(version.id) ?? [],
  });
}

function buildSmartIntakeSummary(request: SmartIntakeRequestRow): SmartIntakeRequestSummary {
  const metadata = readSmartIntakeMetadata(request.metadata);
  const questionnaireTemplate = normalizeQuestionnaireTemplateRecord(request.questionnaire_template_json);

  return {
    requestId: String(request.id),
    requestGroupId: readString(request.request_group_id),
    title: request.title,
    description: readString(request.description),
    stageKey: request.stage_key,
    requestStatus: request.status,
    smartIntakeStatus: deriveSmartIntakeStatus({
      requestStatus: request.status,
      metadata: request.metadata,
    }),
    personId: readString(request.person_id),
    dueAt: readString(request.due_at),
    sentAt: metadata?.sentAt ?? null,
    latestSubmittedAt: metadata?.latestSubmittedAt ?? null,
    latestSubmissionId: metadata?.latestSubmissionId ?? null,
    latestSubmissionLanguage: metadata?.latestSubmissionLanguage ?? null,
    flaggedCount: metadata?.flaggedCount ?? 0,
    approvedCount: metadata?.approvedCount ?? 0,
    questionCount: metadata?.questionCount ?? questionnaireTemplate?.questions.length ?? 0,
    formTemplateVersionIds: metadata?.formTemplateVersionIds ?? [],
    templateId: metadata?.templateId ?? null,
    templateSlug: metadata?.templateSlug ?? null,
    formGenerationStatus: deriveSmartIntakeFormGenerationStatus({
      metadata: request.metadata,
    }),
    currentGenerationRunId: metadata?.currentGenerationRunId ?? null,
    latestGenerationRunId: metadata?.latestGenerationRunId ?? null,
    latestGenerationWarningCount: metadata?.latestGenerationWarningCount ?? 0,
  };
}

function buildNormalizedAnswers(answers: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(answers).map(([key, value]) => [key, normalizeQuestionValue(value)]),
  );
}

function buildProfileVersionPatch(args: {
  template: unknown;
  answers: Record<string, unknown>;
  flaggedQuestionIds: Set<string>;
}) {
  const questionPathById = extractQuestionCanonicalPaths(args.template);
  const profilePatch: JsonRecord = {};
  const fieldMetaJson: JsonRecord = {};
  let approvedCount = 0;

  Object.entries(args.answers).forEach(([questionId, value]) => {
    if (args.flaggedQuestionIds.has(questionId)) {
      return;
    }

    const canonicalPath = questionPathById.get(questionId);
    if (!canonicalPath || canonicalPath.startsWith("supplemental.")) {
      return;
    }

    setNestedValue(profilePatch, canonicalPath, value);
    fieldMetaJson[canonicalPath] = {
      sourceQuestionId: questionId,
      lastCommittedAt: new Date().toISOString(),
    };
    approvedCount += 1;
  });

  return {
    profilePatch,
    fieldMetaJson,
    approvedCount,
  };
}

async function loadLatestSubmission(args: {
  db: QueueCapableDb;
  requestId: string;
}) {
  const { data, error } = await args.db
    .from("immigration_questionnaire_submissions")
    .select("id, request_id, matter_id, tenant_id, status, answers_json, normalized_answers_json, submission_language, translation_status, translation_provider, normalization_version, normalized_at, submitted_at, metadata")
    .eq("request_id", args.requestId)
    .eq("status", "submitted")
    .order("submitted_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to load Smart Intake submission.");
  }

  return (data ?? null) as SmartIntakeSubmissionRow | null;
}

async function loadReviewThreads(args: {
  db: QueueCapableDb;
  requestId: string;
  submissionId: string;
}) {
  const { data, error } = await args.db
    .from("immigration_question_review_threads")
    .select("id, request_id, submission_id, question_id, canonical_path, thread_status, resolution_note, flagged_at, resolved_at, reshare_count")
    .eq("request_id", args.requestId)
    .eq("submission_id", args.submissionId)
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(error.message || "Failed to load Smart Intake review threads.");
  }

  return ((data ?? []) as SmartIntakeThreadRow[]).map((row) => ({
    id: String(row.id),
    requestId: String(row.request_id),
    submissionId: String(row.submission_id),
    questionId: row.question_id,
    canonicalPath: readString(row.canonical_path),
    threadStatus: row.thread_status,
    resolutionNote: readString(row.resolution_note),
    flaggedAt: readString(row.flagged_at),
    resolvedAt: readString(row.resolved_at),
    reshareCount: readNumber(row.reshare_count) ?? 0,
  })) satisfies SmartIntakeReviewThreadSummary[];
}

export async function listImmigrationSmartIntakes(args: {
  db: PortalServiceRoleDb;
  portalId: string;
  tenantId: string;
}) {
  const session = await resolveMatterSession(args);
  const { data, error } = await args.db
    .from("immigration_requests")
    .select("id, matter_id, request_group_id, person_id, stage_key, title, description, priority, blocking, status, due_at, metadata, questionnaire_template_json")
    .eq("matter_id", session.matterId)
    .eq("kind", "questionnaire")
    .order("id", { ascending: false });

  if (error) {
    throw new Error(error.message || "Failed to list Smart Intakes.");
  }

  return ((data ?? []) as SmartIntakeRequestRow[])
    .filter((request) => Boolean(readSmartIntakeMetadata(request.metadata)?.isSmartIntake))
    .map(buildSmartIntakeSummary);
}

export async function loadImmigrationSmartIntake(args: {
  db: PortalServiceRoleDb;
  portalId: string;
  tenantId: string;
  requestId: string;
}) {
  const session = await resolveMatterSession(args);
  const request = await loadSmartIntakeRequest({
    db: args.db,
    matterId: session.matterId,
    requestId: args.requestId,
  });

  const latestSubmission = await loadLatestSubmission({
    db: args.db,
    requestId: args.requestId,
  });
  const threads = latestSubmission?.id
    ? await loadReviewThreads({
        db: args.db,
        requestId: args.requestId,
        submissionId: latestSubmission.id,
      })
    : [];
  const canonicalAnswerPaths = [...extractQuestionCanonicalPaths(request.questionnaire_template_json).values()]
    .filter((entry) => !entry.startsWith("supplemental."));
  const canonicalAnswers = await loadImmigrationCanonicalAnswerState({
    db: args.db,
    matterId: session.matterId,
    canonicalPaths: canonicalAnswerPaths,
  });

  return {
    request: buildSmartIntakeSummary(request),
    latestSubmission,
    reviewThreads: threads,
    canonicalAnswers,
    portalState: await loadImmigrationWorkspacePublicSnapshot({
      db: args.db,
      portalId: session.portalId,
    }),
  };
}

export async function createImmigrationSmartIntakeDraft(args: {
  db: PortalServiceRoleDb;
  portalId: string;
  tenantId: string;
  actorUserId: string;
  actorLabel?: string | null;
  templateId?: string | null;
  title?: string | null;
  description?: string | null;
  stageKey?: ImmigrationWorkspaceStageKey | null;
  personId?: string | null;
  requestGroupId?: string | null;
  requestGroupTitle?: string | null;
  requestGroupDescription?: string | null;
  dueAt?: string | null;
  blocking?: boolean;
  formTemplateVersionIds?: string[];
  supplementalQuestions?: SmartIntakeSupplementalQuestion[] | null;
}) {
  const session = await resolveMatterSession(args);
  const template = args.templateId
    ? await loadSmartIntakeTemplate({
        db: args.db,
        templateId: args.templateId,
      })
    : null;

  const formTemplateVersionIds = args.formTemplateVersionIds?.length
    ? args.formTemplateVersionIds
    : readStringArray(template?.form_template_version_ids);
  const formVersions = await loadFormTemplateVersions({
    db: args.db,
    tenantId: args.tenantId,
    formTemplateVersionIds,
  });

  if (!formVersions.length) {
    throw new Error("At least one Smart Intake form template version is required.");
  }

  const title = readString(args.title) ?? readString(template?.title) ?? "Smart intake";
  const description = readString(args.description)
    ?? readString(template?.purpose_copy)
    ?? readString(template?.description);
  const stageKey = (readString(args.stageKey) ?? readString(template?.stage_key) ?? "eapr_preparation") as ImmigrationWorkspaceStageKey;
  const compiled = compileSmartIntakeQuestionnaire({
    title,
    description,
    stageKey,
    templateId: readString(template?.id) ?? null,
    templateSlug: readString(template?.slug) ?? null,
    formVersions,
    supplementalQuestions: (template
      ? ((Array.isArray(template.supplemental_questions_json) ? template.supplemental_questions_json : []) as SmartIntakeSupplementalQuestion[])
      : args.supplementalQuestions) ?? [],
  });

  const createResult = await createImmigrationOperatorWorkspaceRequest({
    db: args.db,
    portalId: args.portalId,
    tenantId: args.tenantId,
    actorUserId: args.actorUserId,
    actorLabel: args.actorLabel ?? null,
    input: {
      stageKey,
      requestGroupId: args.requestGroupId ?? null,
      requestGroupTitle: args.requestGroupTitle ?? `${title} intake`,
      requestGroupDescription: args.requestGroupDescription ?? description ?? null,
      personId: args.personId ?? null,
      title,
      description,
      priority: "normal",
      blocking: args.blocking !== false,
      dueAt: args.dueAt ?? null,
      surfaceType: "form",
      questionnaireTemplate: {
        id: compiled.id,
        title: compiled.title,
        description: compiled.description,
        metadata: compiled.metadata,
        questions: compiled.questions.map((question) => ({
          id: question.id,
          label: question.label,
          type: question.type,
          required: question.required,
          helpText: question.helpText,
          canonicalPath: question.canonicalPath,
          metadata: question.metadata,
          options: [...(question.options ?? [])],
        })),
      },
    },
  });

  if (!createResult.ok) {
    throw new Error(createResult.error);
  }

  const now = new Date().toISOString();
  const metadata = applySmartIntakeMetadataPatch({
    metadata: {
      surfaceType: "form",
    },
    patch: {
      isSmartIntake: true,
      status: "draft",
      templateId: readString(template?.id) ?? null,
      templateSlug: readString(template?.slug) ?? null,
      stageKey,
      compilerVersion: compiled.metadata.smartIntake.compilerVersion,
      fieldCatalogVersion: compiled.metadata.smartIntake.fieldCatalogVersion,
      formTemplateVersionIds,
      questionCount: compiled.questions.length,
      flaggedCount: 0,
      approvedCount: 0,
      formGenerationStatus: "not_generated",
      currentGenerationRunId: null,
      latestGenerationRunId: null,
      latestGenerationWarningCount: 0,
      activeQuestionIds: [],
      sentAt: null,
      lastActivityAt: now,
    },
  });

  await args.db
    .from("immigration_requests")
    .update({
      status: "draft",
      metadata,
      questionnaire_template_json: compiled,
      updated_at: now,
    })
    .eq("id", createResult.result.requestId);

  await recordSmartIntakeAuditEvent({
    db: args.db,
    tenantId: session.tenantId,
    matterId: session.matterId,
    requestId: createResult.result.requestId,
    requestGroupId: createResult.result.requestGroupId,
    eventKind: "smart_intake_draft_created",
    actorId: args.actorUserId,
    actorType: "consultant",
    summary: `Created Smart Intake draft: ${title}.`,
    payload: {
      templateId: readString(template?.id) ?? null,
      templateSlug: readString(template?.slug) ?? null,
      stageKey,
      formTemplateVersionIds,
      questionCount: compiled.questions.length,
    },
  });

  return {
    requestId: createResult.result.requestId,
    requestGroupId: createResult.result.requestGroupId,
    compiledQuestionnaire: compiled,
    portalState: await loadImmigrationWorkspacePublicSnapshot({
      db: args.db,
      portalId: session.portalId,
    }),
  };
}

export async function sendImmigrationSmartIntake(args: {
  db: PortalServiceRoleDb;
  portalId: string;
  tenantId: string;
  actorUserId: string;
  requestId: string;
}) {
  const session = await resolveMatterSession(args);
  const request = await loadSmartIntakeRequest({
    db: args.db,
    matterId: session.matterId,
    requestId: args.requestId,
  });

  const now = new Date().toISOString();
  const metadata = applySmartIntakeMetadataPatch({
    metadata: request.metadata,
    patch: {
      status: "awaiting",
      formGenerationStatus: deriveSmartIntakeFormGenerationStatus({
        metadata: request.metadata,
      }),
      sentAt: now,
      activeQuestionIds: [],
      lastActivityAt: now,
    },
  });

  await args.db
    .from("immigration_requests")
    .update({
      status: "requested",
      metadata,
      updated_at: now,
    })
    .eq("id", args.requestId);

  await createActivityEvent({
    db: args.db,
    session,
    actorId: args.actorUserId,
    actorType: "consultant",
    eventType: "smart_intake_sent",
    summary: `Sent Smart Intake: ${request.title}.`,
    personId: readString(request.person_id),
    requestId: args.requestId,
  });

  await recordSmartIntakeAuditEvent({
    db: args.db,
    tenantId: session.tenantId,
    matterId: session.matterId,
    requestId: args.requestId,
    requestGroupId: readString(request.request_group_id),
    eventKind: "smart_intake_sent",
    actorId: args.actorUserId,
    actorType: "consultant",
    summary: `Sent Smart Intake: ${request.title}.`,
    payload: {
      sentAt: now,
    },
  });

  return {
    request: buildSmartIntakeSummary({
      ...request,
      status: "requested",
      metadata,
    }),
    portalState: await loadImmigrationWorkspacePublicSnapshot({
      db: args.db,
      portalId: session.portalId,
    }),
  };
}

export async function rebaseImmigrationSmartIntakeToLatestFormVersions(args: {
  db: PortalServiceRoleDb;
  portalId: string;
  tenantId: string;
  actorUserId: string;
  requestId: string;
}) {
  const session = await resolveMatterSession(args);
  const request = await loadSmartIntakeRequest({
    db: args.db,
    matterId: session.matterId,
    requestId: args.requestId,
  });
  const smartIntake = readSmartIntakeMetadata(request.metadata);
  const pinnedFormTemplateVersionIds = smartIntake?.formTemplateVersionIds ?? [];
  if (!pinnedFormTemplateVersionIds.length) {
    throw new Error("This Smart Intake has no pinned form versions to rebase.");
  }

  const latestFormTemplateVersionIds = await loadLatestCurrentFormTemplateVersions({
    db: args.db,
    tenantId: session.tenantId,
    formTemplateVersionIds: pinnedFormTemplateVersionIds,
  });
  if (!latestFormTemplateVersionIds.length) {
    throw new Error("No current form versions are available for this Smart Intake.");
  }

  const formVersions = await loadFormTemplateVersions({
    db: args.db,
    tenantId: session.tenantId,
    formTemplateVersionIds: latestFormTemplateVersionIds,
  });
  const supplementalQuestions = extractSupplementalQuestionsFromTemplate(request.questionnaire_template_json);
  const compiled = compileSmartIntakeQuestionnaire({
    title: request.title,
    description: readString(request.description),
    stageKey: request.stage_key,
    templateId: smartIntake?.templateId ?? null,
    templateSlug: smartIntake?.templateSlug ?? null,
    formVersions,
    supplementalQuestions,
  });

  const latestProfileVersionId = readString(smartIntake?.latestProfileVersionId);
  const latestProfileVersion = latestProfileVersionId
    ? await args.db
        .from("immigration_profile_versions")
        .select("profile_json")
        .eq("id", latestProfileVersionId)
        .maybeSingle()
    : null;
  const profileJson = readRecord(latestProfileVersion?.data?.profile_json) ?? {};
  const generationPreview = latestProfileVersionId
    ? await buildGenerationPreview({
        db: args.db,
        tenantId: session.tenantId,
        profileJson,
        formTemplateVersionIds: latestFormTemplateVersionIds,
      })
    : null;
  const nextFormGenerationStatus = derivePendingFormGenerationStatus({
    hasProfileVersion: Boolean(latestProfileVersionId),
    hasCurrentGeneration: Boolean(smartIntake?.currentGenerationRunId),
    generationWarningCount: generationPreview?.warningSummary.totalCount ?? 0,
  });
  const now = new Date().toISOString();
  const metadata = applySmartIntakeMetadataPatch({
    metadata: request.metadata,
    patch: {
      compilerVersion: compiled.metadata.smartIntake.compilerVersion,
      fieldCatalogVersion: compiled.metadata.smartIntake.fieldCatalogVersion,
      formTemplateVersionIds: latestFormTemplateVersionIds,
      questionCount: compiled.questions.length,
      formGenerationStatus: nextFormGenerationStatus,
      latestGenerationWarningCount: generationPreview?.warningSummary.totalCount ?? 0,
      lastActivityAt: now,
    },
  });

  await args.db
    .from("immigration_requests")
    .update({
      metadata,
      questionnaire_template_json: compiled,
      updated_at: now,
    })
    .eq("id", args.requestId);

  await recordSmartIntakeAuditEvent({
    db: args.db,
    tenantId: session.tenantId,
    matterId: session.matterId,
    requestId: args.requestId,
    requestGroupId: readString(request.request_group_id),
    eventKind: "smart_intake_form_versions_rebased",
    actorId: args.actorUserId,
    actorType: "consultant",
    summary: `Rebased Smart Intake ${request.title} to the latest pinned form versions.`,
    payload: {
      previousFormTemplateVersionIds: pinnedFormTemplateVersionIds,
      nextFormTemplateVersionIds: latestFormTemplateVersionIds,
      formGenerationStatus: nextFormGenerationStatus,
    },
  });

  return {
    request: buildSmartIntakeSummary({
      ...request,
      metadata,
      questionnaire_template_json: compiled,
    }),
    compiledQuestionnaire: compiled,
    portalState: await loadImmigrationWorkspacePublicSnapshot({
      db: args.db,
      portalId: session.portalId,
    }),
  };
}

export async function updateImmigrationSmartIntakeQuestionThread(args: {
  db: PortalServiceRoleDb;
  portalId: string;
  tenantId: string;
  actorUserId: string;
  requestId: string;
  submissionId: string;
  questionId: string;
  action: "flag" | "resolve" | "unflag";
  resolutionNote?: string | null;
}) {
  const session = await resolveMatterSession(args);
  const request = await loadSmartIntakeRequest({
    db: args.db,
    matterId: session.matterId,
    requestId: args.requestId,
  });
  const questionPathById = extractQuestionCanonicalPaths(request.questionnaire_template_json);
  const now = new Date().toISOString();
  const canonicalPath = questionPathById.get(args.questionId) ?? null;

  const existing = await args.db
    .from("immigration_question_review_threads")
    .select("id")
    .eq("request_id", args.requestId)
    .eq("submission_id", args.submissionId)
    .eq("question_id", args.questionId)
    .maybeSingle();

  if (args.action === "flag" && existing.data?.id) {
    await args.db
      .from("immigration_question_review_threads")
      .update({
        canonical_path: canonicalPath,
        thread_status: "flagged",
        resolution_note: readString(args.resolutionNote),
        flagged_by: args.actorUserId,
        flagged_at: now,
        resolved_by: null,
        resolved_at: null,
        updated_at: now,
      })
      .eq("id", existing.data.id);
  } else if (args.action === "flag") {
    await args.db
      .from("immigration_question_review_threads")
      .insert({
        tenant_id: session.tenantId,
        matter_id: session.matterId,
        request_id: args.requestId,
        submission_id: args.submissionId,
        question_id: args.questionId,
        canonical_path: canonicalPath,
        thread_status: "flagged",
        resolution_note: readString(args.resolutionNote),
        flagged_by: args.actorUserId,
        flagged_at: now,
      });
  } else {
    await args.db
      .from("immigration_question_review_threads")
      .update({
        thread_status: args.action === "resolve" ? "resolved" : "dismissed",
        resolution_note: readString(args.resolutionNote),
        resolved_by: args.actorUserId,
        resolved_at: now,
        updated_at: now,
      })
      .eq("request_id", args.requestId)
      .eq("submission_id", args.submissionId)
      .eq("question_id", args.questionId);
  }

  const threads = await loadReviewThreads({
    db: args.db,
    requestId: args.requestId,
    submissionId: args.submissionId,
  });
  const flaggedCount = threads.filter((thread) => (
    thread.threadStatus === "flagged" || thread.threadStatus === "reshared"
  )).length;

  const metadata = applySmartIntakeMetadataPatch({
    metadata: request.metadata,
    patch: {
      status: flaggedCount > 0 ? "flagged" : "submitted",
      flaggedCount,
      reviewThreadCount: threads.length,
      lastActivityAt: now,
    },
  });

  await args.db
    .from("immigration_requests")
    .update({
      status: "review_needed",
      metadata,
      updated_at: now,
    })
    .eq("id", args.requestId);

  await recordSmartIntakeAuditEvent({
    db: args.db,
    tenantId: session.tenantId,
    matterId: session.matterId,
    requestId: args.requestId,
    requestGroupId: readString(request.request_group_id),
    submissionId: args.submissionId,
    eventKind: `smart_intake_question_${args.action}`,
    actorId: args.actorUserId,
    actorType: "consultant",
    summary: `${args.action === "flag" ? "Flagged" : args.action === "resolve" ? "Resolved" : "Dismissed"} Smart Intake question ${args.questionId}.`,
    payload: {
      questionId: args.questionId,
      canonicalPath,
      flaggedCount,
    },
  });

  return {
    reviewThreads: threads,
    request: buildSmartIntakeSummary({
      ...request,
      metadata,
    }),
    portalState: await loadImmigrationWorkspacePublicSnapshot({
      db: args.db,
      portalId: session.portalId,
    }),
  };
}

export async function createImmigrationSmartIntakeComment(args: {
  db: PortalServiceRoleDb;
  portalId: string;
  tenantId: string;
  actorUserId: string;
  requestId: string;
  submissionId: string;
  questionId: string;
  body: string;
}) {
  const session = await resolveMatterSession(args);
  const request = await loadSmartIntakeRequest({
    db: args.db,
    matterId: session.matterId,
    requestId: args.requestId,
  });
  const commentBody = readString(args.body);
  if (!commentBody) {
    throw new Error("Comment body is required.");
  }

  const threadResult = await args.db
    .from("immigration_question_review_threads")
    .select("id")
    .eq("request_id", args.requestId)
    .eq("submission_id", args.submissionId)
    .eq("question_id", args.questionId)
    .maybeSingle();

  let threadId = readString(threadResult.data?.id);
  if (!threadId) {
    const questionPathById = extractQuestionCanonicalPaths(request.questionnaire_template_json);
    const insertThread = await args.db
      .from("immigration_question_review_threads")
      .insert({
        tenant_id: session.tenantId,
        matter_id: session.matterId,
        request_id: args.requestId,
        submission_id: args.submissionId,
        question_id: args.questionId,
        canonical_path: questionPathById.get(args.questionId) ?? null,
        thread_status: "open",
      })
      .select("id")
      .single();

    if (insertThread.error || !insertThread.data?.id) {
      throw new Error(insertThread.error?.message || "Failed to create Smart Intake review thread.");
    }

    threadId = String(insertThread.data.id);
  }

  await args.db
    .from("immigration_question_review_comments")
    .insert({
      tenant_id: session.tenantId,
      matter_id: session.matterId,
      request_id: args.requestId,
      submission_id: args.submissionId,
      question_thread_id: threadId,
      question_id: args.questionId,
      author_user_id: args.actorUserId,
      author_type: "consultant",
      body: commentBody,
    });

  await recordSmartIntakeAuditEvent({
    db: args.db,
    tenantId: session.tenantId,
    matterId: session.matterId,
    requestId: args.requestId,
    requestGroupId: readString(request.request_group_id),
    submissionId: args.submissionId,
    eventKind: "smart_intake_comment_added",
    actorId: args.actorUserId,
    actorType: "consultant",
    summary: `Added a Smart Intake comment to ${args.questionId}.`,
    payload: {
      questionId: args.questionId,
      threadId,
    },
  });

  return {
    threadId,
    portalState: await loadImmigrationWorkspacePublicSnapshot({
      db: args.db,
      portalId: session.portalId,
    }),
  };
}

export async function commitImmigrationSmartIntakeApprovedAnswers(args: {
  db: PortalServiceRoleDb;
  portalId: string;
  tenantId: string;
  actorUserId: string;
  requestId: string;
  submissionId?: string | null;
  commitSummary?: string | null;
}) {
  const session = await resolveMatterSession(args);
  const request = await loadSmartIntakeRequest({
    db: args.db,
    matterId: session.matterId,
    requestId: args.requestId,
  });
  const submission = args.submissionId
    ? await args.db
        .from("immigration_questionnaire_submissions")
        .select("id, request_id, matter_id, tenant_id, status, answers_json, normalized_answers_json, submission_language, translation_status, translation_provider, normalization_version, normalized_at, submitted_at, metadata")
        .eq("request_id", args.requestId)
        .eq("id", args.submissionId)
        .maybeSingle()
    : null;

  const latestSubmission = (submission?.data as SmartIntakeSubmissionRow | null) ?? await loadLatestSubmission({
    db: args.db,
    requestId: args.requestId,
  });

  if (!latestSubmission?.id) {
    throw new Error("No submitted Smart Intake answers are available to commit.");
  }

  const threads = await loadReviewThreads({
    db: args.db,
    requestId: args.requestId,
    submissionId: latestSubmission.id,
  });
  const flaggedQuestionIds = new Set(
    threads
      .filter((thread) => thread.threadStatus === "flagged" || thread.threadStatus === "reshared")
      .map((thread) => thread.questionId),
  );

  const approvedAnswers = readRecord(latestSubmission.normalized_answers_json)
    ?? readRecord(latestSubmission.answers_json)
    ?? {};

  const latestProfileVersion = await args.db
    .from("immigration_profile_versions")
    .select("id, profile_json, field_meta_json")
    .eq("matter_id", session.matterId)
    .order("committed_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const baseProfile = readRecord(latestProfileVersion.data?.profile_json) ?? {};
  const baseFieldMeta = readRecord(latestProfileVersion.data?.field_meta_json) ?? {};
  const patch = buildProfileVersionPatch({
    template: request.questionnaire_template_json,
    answers: approvedAnswers,
    flaggedQuestionIds,
  });
  const smartIntake = readSmartIntakeMetadata(request.metadata);
  const pinnedFormTemplateVersionIds = smartIntake?.formTemplateVersionIds ?? [];

  const profileJson = mergeJsonRecords(baseProfile, patch.profilePatch);
  const fieldMetaJson = {
    ...baseFieldMeta,
    ...patch.fieldMetaJson,
  };
  const now = new Date().toISOString();

  const insertVersion = await args.db
    .from("immigration_profile_versions")
    .insert({
      tenant_id: session.tenantId,
      matter_id: session.matterId,
      source_submission_id: latestSubmission.id,
      base_version_id: readString(latestProfileVersion.data?.id),
      profile_json: profileJson,
      field_meta_json: fieldMetaJson,
      commit_summary: readString(args.commitSummary) ?? `Committed Smart Intake answers from ${request.title}.`,
      committed_by: args.actorUserId,
      committed_at: now,
    })
    .select("id")
    .single();

  if (insertVersion.error || !insertVersion.data?.id) {
    throw new Error(insertVersion.error?.message || "Failed to create immigration profile version.");
  }

  const flaggedCount = flaggedQuestionIds.size;
  const generationPreview = pinnedFormTemplateVersionIds.length > 0
    ? await buildGenerationPreview({
        db: args.db,
        tenantId: session.tenantId,
        profileJson,
        formTemplateVersionIds: pinnedFormTemplateVersionIds,
      })
    : null;
  const generationWarningCount = generationPreview?.warningSummary.totalCount ?? 0;
  const generationBlockingCount = generationPreview?.warningSummary.blockingCount ?? 0;
  const nextFormGenerationStatus = derivePendingFormGenerationStatus({
    hasProfileVersion: true,
    hasCurrentGeneration: Boolean(smartIntake?.currentGenerationRunId),
    generationWarningCount,
  });
  const metadata = applySmartIntakeMetadataPatch({
    metadata: request.metadata,
    patch: {
      status: flaggedCount > 0 ? "flagged" : "resolved",
      flaggedCount,
      approvedCount: patch.approvedCount,
      latestProfileVersionId: String(insertVersion.data.id),
      formGenerationStatus: nextFormGenerationStatus,
      latestGenerationWarningCount: generationWarningCount,
      committedAt: now,
      resolvedAt: flaggedCount > 0 ? null : now,
      activeQuestionIds: flaggedCount > 0 ? Array.from(flaggedQuestionIds) : [],
      lastActivityAt: now,
    },
  });

  await args.db
    .from("immigration_requests")
    .update({
      status: flaggedCount > 0 ? "review_needed" : "done",
      metadata,
      reviewed_at: flaggedCount > 0 ? null : now,
      updated_at: now,
    })
    .eq("id", args.requestId);

  await recordSmartIntakeAuditEvent({
    db: args.db,
    tenantId: session.tenantId,
    matterId: session.matterId,
    requestId: args.requestId,
    requestGroupId: readString(request.request_group_id),
    submissionId: latestSubmission.id,
    eventKind: "smart_intake_answers_committed",
    actorId: args.actorUserId,
    actorType: "consultant",
    summary: `Committed Smart Intake answers from ${request.title}.`,
    payload: {
      profileVersionId: String(insertVersion.data.id),
      approvedCount: patch.approvedCount,
      flaggedCount,
      formGenerationStatus: nextFormGenerationStatus,
      generationBlockingCount,
      generationWarningCount,
    },
  });

  if (generationPreview && generationBlockingCount === 0) {
    await queueImmigrationSmartIntakeGenerationRun({
      db: args.db,
      portalId: args.portalId,
      tenantId: args.tenantId,
      actorUserId: args.actorUserId,
      requestId: args.requestId,
      profileVersionId: String(insertVersion.data.id),
    });
  }

  return {
    profileVersionId: String(insertVersion.data.id),
    request: buildSmartIntakeSummary({
      ...request,
      status: flaggedCount > 0 ? "review_needed" : "done",
      metadata,
    }),
    portalState: await loadImmigrationWorkspacePublicSnapshot({
      db: args.db,
      portalId: session.portalId,
    }),
  };
}

export async function reshareFlaggedImmigrationSmartIntakeQuestions(args: {
  db: PortalServiceRoleDb;
  portalId: string;
  tenantId: string;
  actorUserId: string;
  requestId: string;
  submissionId?: string | null;
}) {
  const session = await resolveMatterSession(args);
  const request = await loadSmartIntakeRequest({
    db: args.db,
    matterId: session.matterId,
    requestId: args.requestId,
  });
  const latestSubmission = args.submissionId
    ? { id: args.submissionId }
    : await loadLatestSubmission({
        db: args.db,
        requestId: args.requestId,
      });

  if (!latestSubmission?.id) {
    throw new Error("No Smart Intake submission is available to reshare.");
  }

  const threads = await loadReviewThreads({
    db: args.db,
    requestId: args.requestId,
    submissionId: latestSubmission.id,
  });
  const flaggedThreads = threads.filter((thread) => thread.threadStatus === "flagged");
  if (!flaggedThreads.length) {
    throw new Error("There are no flagged Smart Intake questions to reshare.");
  }

  const now = new Date().toISOString();
  await Promise.all(
    flaggedThreads.map((thread) => (
      args.db
        .from("immigration_question_review_threads")
        .update({
          thread_status: "reshared",
          reshare_count: thread.reshareCount + 1,
          updated_at: now,
        })
        .eq("id", thread.id)
    )),
  );

  const metadata = applySmartIntakeMetadataPatch({
    metadata: request.metadata,
    patch: {
      status: "flagged",
      flaggedCount: flaggedThreads.length,
      activeQuestionIds: flaggedThreads.map((thread) => thread.questionId),
      lastResharedAt: now,
      lastActivityAt: now,
    },
  });

  await args.db
    .from("immigration_requests")
    .update({
      status: "requested",
      metadata,
      updated_at: now,
    })
    .eq("id", args.requestId);

  await recordSmartIntakeAuditEvent({
    db: args.db,
    tenantId: session.tenantId,
    matterId: session.matterId,
    requestId: args.requestId,
    requestGroupId: readString(request.request_group_id),
    submissionId: latestSubmission.id,
    eventKind: "smart_intake_flagged_questions_reshared",
    actorId: args.actorUserId,
    actorType: "consultant",
    summary: `Reshared ${flaggedThreads.length} flagged Smart Intake questions.`,
    payload: {
      flaggedQuestionIds: flaggedThreads.map((thread) => thread.questionId),
    },
  });

  return {
    resharedCount: flaggedThreads.length,
    request: buildSmartIntakeSummary({
      ...request,
      status: "requested",
      metadata,
    }),
    portalState: await loadImmigrationWorkspacePublicSnapshot({
      db: args.db,
      portalId: session.portalId,
    }),
  };
}

async function queueSelectedFormGenerationRun(args: {
  db: PortalServiceRoleDb;
  session: MatterSession;
  actorUserId: string;
  profileVersionId?: string | null;
  profileJson: JsonRecord;
  formTemplateVersionIds: readonly string[];
  requestId?: string | null;
  requestGroupId?: string | null;
  templateId?: string | null;
  sourceRequestIds?: readonly string[] | null;
  updateRequestMetadata?: boolean;
  auditEventKind: string;
  auditSummary: string;
}) {
  const resolvedProfileVersionId = await ensureProfileVersionForRenderRun({
    db: args.db,
    session: args.session,
    actorUserId: args.actorUserId,
    profileVersionId: args.profileVersionId,
    profileJson: args.profileJson,
  });
  const generationPreview = await buildGenerationPreview({
    db: args.db,
    tenantId: args.session.tenantId,
    profileJson: args.profileJson,
    formTemplateVersionIds: args.formTemplateVersionIds,
  });

  if (generationPreview.warningSummary.blockingCount > 0) {
    throw new Error("Blocking Smart Intake generation warnings must be resolved before forms can be generated.");
  }

  const { data, error } = await args.db
    .from("immigration_form_render_runs")
    .insert({
      tenant_id: args.session.tenantId,
      matter_id: args.session.matterId,
      request_group_id: args.requestGroupId ?? null,
      request_id: args.requestId ?? null,
      profile_version_id: resolvedProfileVersionId,
      intake_template_id: readString(args.templateId) ?? null,
      triggered_by: args.actorUserId,
      run_kind: "generation",
      status: "queued",
      form_template_version_ids: args.formTemplateVersionIds,
      profile_snapshot_json: args.profileJson,
      mapping_snapshot_json: generationPreview.formVersions.flatMap((version) => (
        version.bankFieldMappings ?? []
      )),
      xfa_catalog_snapshot_json: generationPreview.formVersions.flatMap((version) => (
        version.xfaPaths ?? []
      )),
      validation_results_json: generationPreview.preview.validationResults,
      output_bundle_manifest_json: {
        runKind: "generation",
        formTemplateVersionIds: args.formTemplateVersionIds,
        formVersionSnapshots: generationPreview.formVersions,
        sourceRequestIds: args.sourceRequestIds ?? [],
        warnings: generationPreview.preview.warnings,
      },
    })
    .select("id")
    .single();

  if (error || !data?.id) {
    throw new Error(error?.message || "Failed to create Smart Intake generation run.");
  }

  const renderRunId = String(data.id);
  const now = new Date().toISOString();

  if (args.updateRequestMetadata && args.requestId) {
    const requestResult = await args.db
      .from("immigration_requests")
      .select("metadata")
      .eq("id", args.requestId)
      .maybeSingle();
    const metadata = applySmartIntakeMetadataPatch({
      metadata: requestResult.data?.metadata,
      patch: {
        formGenerationStatus: "generating",
        currentGenerationRunId: renderRunId,
        latestGenerationRunId: renderRunId,
        latestGenerationWarningCount: generationPreview.warningSummary.totalCount,
        latestRenderRunId: renderRunId,
        latestRenderStatus: "queued",
        lastActivityAt: now,
      },
    });

    await args.db
      .from("immigration_requests")
      .update({
        metadata,
        updated_at: now,
      })
      .eq("id", args.requestId);
  }

  await enqueueImmigrationSmartIntakeRenderJob(args.db, {
    tenantId: args.session.tenantId,
    renderRunId,
    idempotencyKey: `immigration.forms.render:${renderRunId}`,
  });

  await recordSmartIntakeAuditEvent({
    db: args.db,
    tenantId: args.session.tenantId,
    matterId: args.session.matterId,
    requestId: args.requestId ?? null,
    requestGroupId: args.requestGroupId ?? null,
    renderRunId,
    eventKind: args.auditEventKind,
    actorId: args.actorUserId,
    actorType: "consultant",
    summary: args.auditSummary,
    payload: {
      profileVersionId: resolvedProfileVersionId,
      formTemplateVersionIds: args.formTemplateVersionIds,
      sourceRequestIds: args.sourceRequestIds ?? [],
      warningCount: generationPreview.warningSummary.totalCount,
    },
  });

  return {
    generationRunId: renderRunId,
    renderRunId,
    portalState: await loadImmigrationWorkspacePublicSnapshot({
      db: args.db,
      portalId: args.session.portalId,
    }),
  };
}

async function ensureProfileVersionForRenderRun(args: {
  db: PortalServiceRoleDb;
  session: MatterSession;
  actorUserId: string;
  profileVersionId?: string | null;
  profileJson: JsonRecord;
}) {
  const explicitProfileVersionId = readString(args.profileVersionId);
  if (explicitProfileVersionId) {
    return explicitProfileVersionId;
  }

  const latestProfileVersionResult = await args.db
    .from("immigration_profile_versions")
    .select("id")
    .eq("matter_id", args.session.matterId)
    .order("committed_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (latestProfileVersionResult.error) {
    throw new Error(latestProfileVersionResult.error.message || "Failed to resolve the latest immigration profile version.");
  }

  const latestProfileVersionId = readString(latestProfileVersionResult.data?.id);
  if (latestProfileVersionId) {
    return latestProfileVersionId;
  }

  const committedAt = new Date().toISOString();
  const insertProfileVersionResult = await args.db
    .from("immigration_profile_versions")
    .insert({
      tenant_id: args.session.tenantId,
      matter_id: args.session.matterId,
      profile_json: args.profileJson,
      field_meta_json: {},
      commit_summary: "Bootstrapped from matter-bank form generation",
      committed_by: args.actorUserId,
      committed_at: committedAt,
    })
    .select("id")
    .single();

  if (insertProfileVersionResult.error || !insertProfileVersionResult.data?.id) {
    throw new Error(insertProfileVersionResult.error?.message || "Failed to bootstrap an immigration profile version for generation.");
  }

  return String(insertProfileVersionResult.data.id);
}

export async function queueImmigrationMatterFormGenerationRun(args: {
  db: PortalServiceRoleDb;
  portalId: string;
  tenantId: string;
  actorUserId: string;
  formTemplateVersionId: string;
  selectedPersonId?: string | null;
}) {
  const context = await loadMatterBankGenerationContext(args);
  const detail = context.selectedFormVersions
    .find((entry) => entry.id === args.formTemplateVersionId);

  if (!detail) {
    throw new Error("The requested form is not available on this matter.");
  }

  const readiness = buildMatterBankFormGenerationDetail({
    version: detail,
    sourceRequests: context.sourceRequestsByFormTemplateId.get(detail.formTemplateId) ?? [],
    answerScope: context.answerScopeByFormVersionId.get(detail.id) ?? {
      mode: "matter",
      personId: null,
      personIds: [],
    },
    resolvedByPath: context.resolvedByPathByFormVersionId.get(detail.id) ?? new Map(),
    generationHistory: context.generationHistoryByFormVersionId.get(detail.id) ?? [],
  });

  if (!readiness.summary.readyToGenerate) {
    throw new Error("This form still has blocking readiness issues.");
  }

  const latestProfileVersionId = readString((await args.db
    .from("immigration_profile_versions")
    .select("id")
    .eq("matter_id", context.session.matterId)
    .order("committed_at", { ascending: false })
    .limit(1)
    .maybeSingle()).data?.id);

  return queueSelectedFormGenerationRun({
    db: args.db,
    session: context.session,
    actorUserId: args.actorUserId,
    profileVersionId: latestProfileVersionId,
    profileJson: buildMatterBankProfileJson(
      (context.scopedCanonicalAnswerStateByFormVersionId.get(detail.id) ?? context.canonicalAnswerState).resolved,
    ),
    formTemplateVersionIds: [detail.id],
    sourceRequestIds: readiness.sourceRequests.map((request) => request.requestId),
    updateRequestMetadata: false,
    auditEventKind: "matter_form_generation_queued",
    auditSummary: `Queued matter-bank generation for ${detail.officialFormCode}.`,
  });
}

export async function saveImmigrationMatterFormOperatorAnswers(args: {
  db: PortalServiceRoleDb;
  portalId: string;
  tenantId: string;
  actorUserId: string;
  actorLabel?: string | null;
  formTemplateVersionId: string;
  selectedPersonId?: string | null;
  answers: readonly {
    canonicalPath: string;
    questionId?: string | null;
    value: unknown;
  }[];
}) {
  const context = await loadMatterBankGenerationContext(args);
  const version = context.selectedFormVersions.find((entry) => entry.id === args.formTemplateVersionId) ?? null;
  if (!version) {
    throw new Error("The requested form is not available on this matter.");
  }
  const answerScope = context.answerScopeByFormVersionId.get(version.id) ?? {
    mode: "matter" as const,
    personId: null,
    personIds: [],
  };
  if (answerScope.mode === "mixed") {
    throw new Error("This form is attached to multiple family members. Narrow the form scope before saving operator answers.");
  }

  const validPaths = new Map(
    (version.bankRequirements ?? []).map((requirement) => [requirement.canonicalIdentifier, requirement.questionId]),
  );
  const writes = args.answers
    .map((entry) => {
      const canonicalPath = readString(entry.canonicalPath);
      if (!canonicalPath || !validPaths.has(canonicalPath)) {
        return null;
      }
      return {
        canonicalPath,
        questionId: readString(entry.questionId) ?? validPaths.get(canonicalPath) ?? null,
        value: entry.value,
      };
    })
    .filter((entry): entry is { canonicalPath: string; questionId: string | null; value: unknown } => Boolean(entry));

  if (writes.length === 0) {
    throw new Error("Add at least one operator answer before saving.");
  }

  const writesByPersonId = new Map<string | null, typeof writes>();
  writes.forEach((entry) => {
    const personId = answerScope.mode === "family"
      ? resolveCanonicalPathPersonId({
          canonicalPath: entry.canonicalPath,
          people: context.matterPeople,
        })
      : answerScope.personId;
    const bucket = writesByPersonId.get(personId) ?? [];
    bucket.push(entry);
    writesByPersonId.set(personId, bucket);
  });

  for (const [personId, scopedWrites] of writesByPersonId.entries()) {
    await saveImmigrationConsultantCanonicalAnswers({
      db: args.db,
      tenantId: context.session.tenantId,
      matterId: context.session.matterId,
      personId,
      actorId: args.actorUserId,
      actorLabel: args.actorLabel,
      writes: scopedWrites.map((entry) => ({
        canonicalPath: entry.canonicalPath,
        questionId: entry.questionId,
        value: entry.value,
        formTemplateVersionId: version.id,
        sourceLabel: readString(args.actorLabel),
      })),
    });
  }

  await createActivityEvent({
    db: args.db,
    session: context.session,
    actorId: args.actorUserId,
    actorType: "consultant",
    eventType: "matter_form_answers_saved",
    summary: `Saved ${writes.length} operator answer${writes.length === 1 ? "" : "s"} for ${version.officialFormCode}.`,
    payload: {
      formTemplateVersionId: version.id,
      canonicalPaths: writes.map((entry) => entry.canonicalPath),
      actorLabel: readString(args.actorLabel),
    },
  });

  await recordSmartIntakeAuditEvent({
    db: args.db,
    tenantId: context.session.tenantId,
    matterId: context.session.matterId,
    eventKind: "matter_form_answers_saved",
    actorId: args.actorUserId,
    actorType: "consultant",
    summary: `Saved operator matter-bank answers for ${version.officialFormCode}.`,
    payload: {
      formTemplateVersionId: version.id,
      canonicalPaths: writes.map((entry) => entry.canonicalPath),
      actorLabel: readString(args.actorLabel),
    },
  });

  return {
    detail: await loadImmigrationMatterFormGenerationDetail({
      db: args.db,
      portalId: args.portalId,
      tenantId: args.tenantId,
      formTemplateVersionId: version.id,
      selectedPersonId: args.selectedPersonId ?? null,
    }),
    portalState: await loadImmigrationWorkspacePublicSnapshot({
      db: args.db,
      portalId: context.session.portalId,
    }),
  };
}

export async function requestImmigrationMatterFormMissingAnswers(args: {
  db: PortalServiceRoleDb;
  portalId: string;
  tenantId: string;
  actorUserId: string;
  actorLabel?: string | null;
  formTemplateVersionId: string;
  selectedPersonId?: string | null;
  canonicalPaths?: readonly string[] | null;
}) {
  const context = await loadMatterBankGenerationContext(args);
  const version = context.selectedFormVersions.find((entry) => entry.id === args.formTemplateVersionId) ?? null;
  if (!version) {
    throw new Error("The requested form is not available on this matter.");
  }

  const detail = buildMatterBankFormGenerationDetail({
    version,
    sourceRequests: context.sourceRequestsByFormTemplateId.get(version.formTemplateId) ?? [],
    answerScope: context.answerScopeByFormVersionId.get(version.id) ?? {
      mode: "matter",
      personId: null,
      personIds: [],
    },
    resolvedByPath: context.resolvedByPathByFormVersionId.get(version.id) ?? new Map(),
    generationHistory: context.generationHistoryByFormVersionId.get(version.id) ?? [],
  });
  if ((context.answerScopeByFormVersionId.get(version.id)?.mode ?? "matter") === "mixed") {
    throw new Error("This form is attached to multiple family members. Narrow the form scope before requesting missing answers.");
  }
  const requestedCanonicalPathSet = new Set((args.canonicalPaths ?? []).filter((value): value is string => Boolean(readString(value))));
  const requestableFields = detail.allFields.filter((field) => {
    if (!(field.readinessState === "missing" || field.hasConflict)) {
      return false;
    }

    if (requestedCanonicalPathSet.size === 0) {
      return true;
    }

    return requestedCanonicalPathSet.has(field.canonicalPath);
  });
  if (requestableFields.length === 0) {
    throw new Error("There are no client-requestable fields for this form right now.");
  }

  const primarySourceRequest = detail.sourceRequests[0] ?? null;
  const title = `${version.officialFormCode} follow-up`;
  const description = `We still need a few answers to finish ${version.officialFormCode}.`;
  const createResult = await createImmigrationOperatorWorkspaceRequest({
    db: args.db,
    portalId: args.portalId,
    tenantId: args.tenantId,
    actorUserId: args.actorUserId,
    actorLabel: args.actorLabel ?? null,
    input: {
      stageKey: primarySourceRequest?.stageKey ?? "eapr_preparation",
      requestGroupId: primarySourceRequest?.requestGroupId ?? null,
      requestGroupTitle: `${version.officialFormCode} follow-up`,
      requestGroupDescription: `Targeted follow-up for ${version.title}.`,
      personId: primarySourceRequest?.personId ?? null,
      title,
      description,
      priority: "high",
      blocking: true,
      surfaceType: "form",
      questionnaireTemplate: {
        id: `smart_follow_up_${version.id}`,
        title,
        description,
        metadata: {
          sourceFormTemplateVersionId: version.id,
          sourceRequestIds: detail.sourceRequests.map((request) => request.requestId),
          missingCanonicalPaths: requestableFields.map((field) => field.canonicalPath),
        },
        questions: requestableFields.map((field) => ({
          id: `follow_up_${field.questionId}`,
          label: field.label,
          type: mapBankInputTypeToQuestionType(field.inputType),
          required: field.required,
          helpText: field.helpText,
          canonicalPath: field.canonicalPath,
          metadata: {
            canonicalPath: field.canonicalPath,
            sourceFormTemplateVersionId: version.id,
          },
          options: field.options.map((option) => ({
            id: option.id,
            label: option.label,
          })),
        })),
      },
    },
  });

  if (!createResult.ok) {
    throw new Error(createResult.error);
  }

  const now = new Date().toISOString();
  const nextMetadata = applySmartIntakeMetadataPatch({
    metadata: {
      surfaceType: "form",
      formGenerationRequest: {
        sourceFormTemplateVersionId: version.id,
        sourceRequestIds: detail.sourceRequests.map((request) => request.requestId),
        missingCanonicalPaths: requestableFields.map((field) => field.canonicalPath),
      },
    },
    patch: {
      isSmartIntake: true,
      status: "awaiting",
      stageKey: primarySourceRequest?.stageKey ?? "eapr_preparation",
      formTemplateVersionIds: [version.id],
      questionCount: requestableFields.length,
      flaggedCount: 0,
      approvedCount: 0,
      formGenerationStatus: "not_generated",
      currentGenerationRunId: null,
      latestGenerationRunId: null,
      latestGenerationWarningCount: 0,
      activeQuestionIds: requestableFields.map((field) => `follow_up_${field.questionId}`),
      sentAt: now,
      lastActivityAt: now,
    },
  });

  await args.db
    .from("immigration_requests")
    .update({
      metadata: nextMetadata,
      updated_at: now,
    })
    .eq("id", createResult.result.requestId);

  await createActivityEvent({
    db: args.db,
    session: context.session,
    actorId: args.actorUserId,
    actorType: "consultant",
    eventType: "matter_form_follow_up_requested",
    summary: `Requested ${requestableFields.length} follow-up answer${requestableFields.length === 1 ? "" : "s"} for ${version.officialFormCode}.`,
    personId: primarySourceRequest?.personId ?? null,
    requestId: createResult.result.requestId,
    payload: {
      formTemplateVersionId: version.id,
      canonicalPaths: requestableFields.map((field) => field.canonicalPath),
      actorLabel: readString(args.actorLabel),
    },
  });

  await recordSmartIntakeAuditEvent({
    db: args.db,
    tenantId: context.session.tenantId,
    matterId: context.session.matterId,
    requestId: createResult.result.requestId,
    requestGroupId: createResult.result.requestGroupId,
    eventKind: "matter_form_follow_up_requested",
    actorId: args.actorUserId,
    actorType: "consultant",
    summary: `Created targeted Smart Intake follow-up for ${version.officialFormCode}.`,
    payload: {
      formTemplateVersionId: version.id,
      sourceRequestIds: detail.sourceRequests.map((request) => request.requestId),
      missingCanonicalPaths: requestableFields.map((field) => field.canonicalPath),
    },
  });

  return {
    requestId: createResult.result.requestId,
    detail: await loadImmigrationMatterFormGenerationDetail({
      db: args.db,
      portalId: args.portalId,
      tenantId: args.tenantId,
      formTemplateVersionId: version.id,
      selectedPersonId: args.selectedPersonId ?? null,
    }),
    portalState: await loadImmigrationWorkspacePublicSnapshot({
      db: args.db,
      portalId: context.session.portalId,
    }),
  };
}

export async function queueImmigrationSmartIntakeGenerationRun(args: {
  db: PortalServiceRoleDb;
  portalId: string;
  tenantId: string;
  actorUserId: string;
  requestId: string;
  profileVersionId?: string | null;
}) {
  const session = await resolveMatterSession(args);
  const request = await loadSmartIntakeRequest({
    db: args.db,
    matterId: session.matterId,
    requestId: args.requestId,
  });
  const smartIntake = readSmartIntakeMetadata(request.metadata);
  const profileVersionId = readString(args.profileVersionId)
    ?? readString(smartIntake?.latestProfileVersionId)
    ?? readString((await args.db
      .from("immigration_profile_versions")
      .select("id")
      .eq("matter_id", session.matterId)
      .order("committed_at", { ascending: false })
      .limit(1)
      .maybeSingle()).data?.id);

  if (!profileVersionId) {
    throw new Error("A committed Smart Intake profile version is required before generating forms.");
  }

  const formTemplateVersionIds = smartIntake?.formTemplateVersionIds ?? [];
  if (!formTemplateVersionIds.length) {
    throw new Error("No Smart Intake form template versions are attached to this request.");
  }

  const profileVersionResult = await args.db
    .from("immigration_profile_versions")
    .select("id, profile_json")
    .eq("id", profileVersionId)
    .maybeSingle();

  if (profileVersionResult.error || !profileVersionResult.data?.id) {
    throw new Error(profileVersionResult.error?.message || "Profile version not found for Smart Intake generation.");
  }

  const profileJson = readRecord(profileVersionResult.data.profile_json) ?? {};
  return queueSelectedFormGenerationRun({
    db: args.db,
    session,
    actorUserId: args.actorUserId,
    profileVersionId,
    profileJson,
    formTemplateVersionIds,
    requestId: args.requestId,
    requestGroupId: readString(request.request_group_id),
    templateId: readString(smartIntake?.templateId),
    sourceRequestIds: [args.requestId],
    updateRequestMetadata: true,
    auditEventKind: "smart_intake_generation_queued",
    auditSummary: `Queued Smart Intake form generation for ${request.title}.`,
  });
}

export async function queueImmigrationSmartIntakeRenderRun(args: {
  db: PortalServiceRoleDb;
  portalId: string;
  tenantId: string;
  actorUserId: string;
  requestId: string;
}) {
  return queueImmigrationSmartIntakeGenerationRun(args);
}

export async function processImmigrationSmartIntakeNormalization(args: {
  db: QueueCapableDb;
  submissionId: string;
}) {
  const submissionResult = await args.db
    .from("immigration_questionnaire_submissions")
    .select("id, request_id, matter_id, tenant_id, status, answers_json, normalized_answers_json, submission_language, translation_status, translation_provider, normalization_version, normalized_at, submitted_at, metadata")
    .eq("id", args.submissionId)
    .maybeSingle();

  if (submissionResult.error || !submissionResult.data?.id) {
    throw new Error(submissionResult.error?.message || "Smart Intake submission not found.");
  }

  const submission = submissionResult.data as SmartIntakeSubmissionRow;
  const requestResult = await args.db
    .from("immigration_requests")
    .select("id, matter_id, request_group_id, person_id, stage_key, title, description, priority, blocking, status, due_at, metadata, questionnaire_template_json")
    .eq("id", submission.request_id)
    .maybeSingle();

  if (requestResult.error || !requestResult.data?.id) {
    throw new Error(requestResult.error?.message || "Smart Intake request not found.");
  }

  const request = requestResult.data as SmartIntakeRequestRow;
  const smartIntake = readSmartIntakeMetadata(request.metadata);
  if (!smartIntake?.isSmartIntake) {
    return {
      skipped: true,
      reason: "not_smart_intake",
    };
  }

  const matterResult = await args.db
    .from("immigration_matters")
    .select("id, tenant_id, portal_id, owner_user_id")
    .eq("id", request.matter_id)
    .maybeSingle();

  if (matterResult.error || !matterResult.data?.id || !matterResult.data.tenant_id || !matterResult.data.portal_id) {
    throw new Error(matterResult.error?.message || "Failed to resolve Smart Intake matter.");
  }

  const session: MatterSession = {
    portalId: String(matterResult.data.portal_id),
    matterId: String(matterResult.data.id),
    tenantId: String(matterResult.data.tenant_id),
    ownerUserId: readString(matterResult.data.owner_user_id),
  };

  const originalAnswers = readRecord(submission.answers_json) ?? {};
  const normalizedAnswers = buildNormalizedAnswers(originalAnswers);
  const submissionLanguage = readString(submission.submission_language) ?? "en";
  const translationStatus = SMART_INTAKE_SUPPORTED_PORTAL_LANGUAGES.has(submissionLanguage)
    ? "ready"
    : "needs_review";
  const now = new Date().toISOString();

  await args.db
    .from("immigration_questionnaire_submissions")
    .update({
      normalized_answers_json: normalizedAnswers,
      translation_status: translationStatus,
      translation_provider: SMART_INTAKE_SUPPORTED_PORTAL_LANGUAGES.has(submissionLanguage) ? "internal_passthrough" : "manual_review_required",
      normalization_version: NORMALIZATION_VERSION,
      normalized_at: now,
    })
    .eq("id", submission.id);

  await syncImmigrationQuestionnaireCanonicalAnswers({
    db: args.db,
    tenantId: session.tenantId,
    matterId: session.matterId,
    personId: readString(request.person_id),
    requestId: submission.request_id,
    submissionId: submission.id,
    questionnaireTemplate: request.questionnaire_template_json,
    answers: normalizedAnswers,
    submissionLanguage,
    submissionStatus: "submitted",
    normalizationVersion: NORMALIZATION_VERSION,
    actorType: "system",
  });

  await args.db.from("immigration_ai_artifacts").insert({
    tenant_id: session.tenantId,
    matter_id: session.matterId,
    request_id: submission.request_id,
    artifact_type: "smart_intake_normalization",
    input_refs: [`request:${submission.request_id}`, `submission:${submission.id}`],
    output_json: {
      questionCount: countAnsweredValues(originalAnswers),
      normalizedAnswerKeys: Object.keys(normalizedAnswers),
      translationStatus,
      normalizationVersion: NORMALIZATION_VERSION,
    },
    confidence: translationStatus === "ready" ? 0.95 : 0.72,
    requires_review: true,
  });

  const reviewTaskId = await ensureQuestionnaireReviewTask({
    db: args.db,
    session,
    requestId: submission.request_id,
    personId: readString(request.person_id),
    requestTitle: request.title,
    priority: request.priority,
  });

  const metadata = applySmartIntakeMetadataPatch({
    metadata: request.metadata,
    patch: {
      status: "submitted",
      latestSubmissionId: submission.id,
      latestSubmissionLanguage: submissionLanguage,
      latestSubmittedAt: readString(submission.submitted_at) ?? now,
      latestNormalizedAt: now,
      translationStatus,
      flaggedCount: 0,
      reviewThreadCount: 0,
      activeQuestionIds: [],
      lastActivityAt: now,
    },
  });

  await args.db
    .from("immigration_requests")
    .update({
      status: "review_needed",
      metadata,
      submitted_at: readString(submission.submitted_at) ?? now,
      last_client_response_at: readString(submission.submitted_at) ?? now,
      updated_at: now,
    })
    .eq("id", submission.request_id);

  await createActivityEvent({
    db: args.db,
    session,
    actorId: null,
    actorType: "system",
    eventType: "smart_intake_normalized",
    summary: `Prepared Smart Intake review for ${request.title}.`,
    personId: readString(request.person_id),
    requestId: submission.request_id,
    payload: {
      submissionId: submission.id,
      translationStatus,
      reviewTaskId,
    },
  });

  await recordSmartIntakeAuditEvent({
    db: args.db,
    tenantId: session.tenantId,
    matterId: session.matterId,
    requestId: submission.request_id,
    requestGroupId: readString(request.request_group_id),
    submissionId: submission.id,
    eventKind: "smart_intake_submission_normalized",
    actorId: null,
    actorType: "system",
    summary: `Normalized Smart Intake submission for ${request.title}.`,
    payload: {
      submissionLanguage,
      translationStatus,
      normalizationVersion: NORMALIZATION_VERSION,
      reviewTaskId,
    },
  });

  return {
    requestId: submission.request_id,
    submissionId: submission.id,
    translationStatus,
    reviewTaskId,
  };
}

export async function processImmigrationSmartIntakeRenderRun(args: {
  db: QueueCapableDb;
  renderRunId: string;
}) {
  const runResult = await args.db
    .from("immigration_form_render_runs")
    .select("id, tenant_id, matter_id, request_group_id, request_id, profile_version_id, intake_template_id, triggered_by, status, warning_count, form_template_version_ids, run_kind, profile_snapshot_json, mapping_snapshot_json, xfa_catalog_snapshot_json, output_bundle_manifest_json")
    .eq("id", args.renderRunId)
    .maybeSingle();

  if (runResult.error || !runResult.data?.id) {
    throw new Error(runResult.error?.message || "Smart Intake render run not found.");
  }

  const run = runResult.data as Record<string, unknown>;
  const runTenantId = readString(run.tenant_id);
  if (!runTenantId) {
    throw new Error("Smart Intake render run is missing a tenant id.");
  }
  const runStatus = readString(run.status) ?? "queued";
  if (isCompletedRenderRunStatus(runStatus)) {
    const existingOutputs = await loadRenderRunOutputs({
      db: args.db,
      renderRunId: args.renderRunId,
    });
    if (await renderRunOutputsAreAvailable({
      db: args.db,
      outputs: existingOutputs,
    })) {
      return {
        renderRunId: args.renderRunId,
        status: runStatus,
        warningCount: readNumber(run.warning_count) ?? 0,
        artifactCount: existingOutputs.length,
      };
    }

    const retryAt = new Date().toISOString();
    await cleanupRenderRunOutputs({
      db: args.db,
      renderRunId: args.renderRunId,
    });
    await args.db
      .from("immigration_form_render_runs")
      .update({
        status: "failed",
        error_message: "Stored render artifacts were missing; rerunning Smart Intake generation.",
        completed_at: null,
        updated_at: retryAt,
      })
      .eq("id", args.renderRunId);
  }

  if (runStatus === "processing") {
    throw new Error(`Smart Intake generation run ${args.renderRunId} is already processing.`);
  }

  const matterResult = await args.db
    .from("immigration_matters")
    .select("id, tenant_id, portal_id")
    .eq("id", run.matter_id)
    .maybeSingle();
  if (matterResult.error || !matterResult.data?.id || !matterResult.data.portal_id || !matterResult.data.tenant_id) {
    throw new Error(matterResult.error?.message || "Failed to resolve Smart Intake render matter.");
  }
  const matter = matterResult.data;

  const startedAt = new Date().toISOString();
  const startResult = await args.db
    .from("immigration_form_render_runs")
    .update({
      status: "processing",
      error_message: null,
      started_at: startedAt,
      updated_at: startedAt,
    })
    .in("status", ["queued", "failed"])
    .eq("id", args.renderRunId)
    .select("id")
    .maybeSingle();

  if (startResult.error) {
    throw new Error(startResult.error.message || "Failed to start Smart Intake generation run.");
  }
  if (!startResult.data?.id) {
    const freshRunResult = await args.db
      .from("immigration_form_render_runs")
      .select("status, warning_count")
      .eq("id", args.renderRunId)
      .maybeSingle();

    const freshStatus = readString(freshRunResult.data?.status);
    if (isCompletedRenderRunStatus(freshStatus)) {
      const existingOutputs = await loadRenderRunOutputs({
        db: args.db,
        renderRunId: args.renderRunId,
      });
      if (await renderRunOutputsAreAvailable({
        db: args.db,
        outputs: existingOutputs,
      })) {
        return {
          renderRunId: args.renderRunId,
          status: freshStatus,
          warningCount: readNumber(freshRunResult.data?.warning_count) ?? 0,
          artifactCount: existingOutputs.length,
        };
      }

      const retryAt = new Date().toISOString();
      await cleanupRenderRunOutputs({
        db: args.db,
        renderRunId: args.renderRunId,
      });
      await args.db
        .from("immigration_form_render_runs")
        .update({
          status: "failed",
          error_message: "Stored render artifacts were missing after completion; marked failed for retry.",
          completed_at: null,
          updated_at: retryAt,
        })
        .eq("id", args.renderRunId);

      return processImmigrationSmartIntakeRenderRun(args);
    }

    if (freshStatus === "processing") {
      throw new Error(`Smart Intake generation run ${args.renderRunId} is already processing.`);
    }

    throw new Error(`Failed to transition Smart Intake generation run ${args.renderRunId} into processing.`);
  }

  const requestId = readString(run.request_id);
  if (requestId) {
    const requestResult = await args.db
      .from("immigration_requests")
      .select("metadata")
      .eq("id", requestId)
      .maybeSingle();

    const metadata = applySmartIntakeMetadataPatch({
      metadata: requestResult.data?.metadata,
      patch: {
        formGenerationStatus: "generating",
        currentGenerationRunId: args.renderRunId,
        latestGenerationRunId: args.renderRunId,
        latestRenderRunId: args.renderRunId,
        latestRenderStatus: "processing",
        lastActivityAt: startedAt,
      },
    });

    await args.db
      .from("immigration_requests")
      .update({
        metadata,
        updated_at: startedAt,
      })
      .eq("id", requestId);
  }

  const uploadedStoragePaths = new Set<string>();
  try {
    const queuedManifest = readRecord(run.output_bundle_manifest_json) ?? {};
    const queuedFormVersionSnapshots = readQueuedFormVersionSnapshots(run.output_bundle_manifest_json);
    const profileJson = readRecord(run.profile_snapshot_json)
      ?? readRecord((await args.db
        .from("immigration_profile_versions")
        .select("profile_json")
        .eq("id", run.profile_version_id)
        .maybeSingle()).data?.profile_json)
      ?? {};

    const generationPreview = await buildGenerationPreview({
      db: args.db,
      tenantId: runTenantId,
      profileJson,
      formTemplateVersionIds: readStringArray(run.form_template_version_ids),
      formVersionSnapshots: queuedFormVersionSnapshots,
    });
    const formVersions = generationPreview.formVersions;
    const preview = generationPreview.preview;
    const pdfArtifacts = await generateSmartIntakePdfArtifacts({
      db: args.db as SupabaseClient,
      formVersions,
      renderArtifacts: preview.artifacts,
    });

    const uploadedArtifacts: Array<{
      outputId: string;
      outputType: string;
      label: string;
      storagePath: string;
      fileName: string;
      contentSha256: string | null;
    }> = [];

    const uploadArtifacts: Array<{
      formTemplateVersionId: string;
      outputType: string;
      label: string;
      fileName: string;
      contentType: string;
      bytes: Uint8Array;
      outputJson: JsonRecord;
      contentSha256: string | null;
    }> = [
      ...preview.artifacts.map((artifact) => ({
        formTemplateVersionId: artifact.formTemplateVersionId,
        outputType: artifact.outputType,
        label: artifact.label,
        fileName: `${sanitizeFileName(artifact.label)}.json`,
        contentType: "text/plain",
        bytes: new TextEncoder().encode(JSON.stringify(artifact.outputJson, null, 2)),
        outputJson: artifact.outputJson,
        contentSha256: null,
      })),
      ...pdfArtifacts.map((artifact) => ({
        formTemplateVersionId: artifact.formTemplateVersionId,
        outputType: artifact.outputType,
        label: artifact.label,
        fileName: artifact.fileName,
        contentType: artifact.contentType,
        bytes: artifact.bytes,
        outputJson: artifact.outputJson,
        contentSha256: artifact.contentSha256,
      })),
    ];

    await cleanupRenderRunOutputs({
      db: args.db,
      renderRunId: args.renderRunId,
    });

    for (const artifact of uploadArtifacts) {
      const file = new File([Buffer.from(artifact.bytes)], artifact.fileName, { type: artifact.contentType });
      const uploaded = await uploadEngagementFile(
        args.db as SupabaseClient,
        file,
        String(matter.portal_id),
        SMART_INTAKE_RENDER_ROOM_KEY,
        {
          storagePath: buildSmartIntakeRenderArtifactStoragePath({
            engagementId: String(matter.portal_id),
            renderRunId: args.renderRunId,
            outputType: artifact.outputType,
            fileName: artifact.fileName,
          }),
          upsert: true,
        },
      );
      uploadedStoragePaths.add(uploaded.storagePath);

      const buildOutputInsertPayload = (outputType: string) => ({
        tenant_id: String(matter.tenant_id),
        matter_id: String(matter.id),
        render_run_id: args.renderRunId,
        form_template_version_id: artifact.formTemplateVersionId,
        output_type: outputType,
        label: artifact.label,
        storage_path: uploaded.storagePath,
        file_name: uploaded.fileName,
        content_type: uploaded.mimeType,
        content_sha256: artifact.contentSha256,
        output_json: artifact.outputJson,
      });

      let persistedOutputType = artifact.outputType;
      let insertOutput = await args.db
        .from("immigration_form_render_outputs")
        .insert(buildOutputInsertPayload(persistedOutputType))
        .select("id")
        .single();

      if (
        (insertOutput.error || !insertOutput.data?.id)
        && artifact.outputType === PREVIEW_PAGE_IMAGE_OUTPUT_TYPE
        && shouldFallbackToLegacyPreviewPdfOutputType(insertOutput.error)
      ) {
        persistedOutputType = LEGACY_PREVIEW_PDF_OUTPUT_TYPE;
        insertOutput = await args.db
          .from("immigration_form_render_outputs")
          .insert(buildOutputInsertPayload(persistedOutputType))
          .select("id")
          .single();
      }

      if (insertOutput.error || !insertOutput.data?.id) {
        throw new Error(insertOutput.error?.message || "Failed to persist Smart Intake generation artifact.");
      }

      uploadedArtifacts.push({
        outputId: String(insertOutput.data.id),
        outputType: persistedOutputType,
        label: artifact.label,
        storagePath: uploaded.storagePath,
        fileName: uploaded.fileName,
        contentSha256: artifact.contentSha256,
      });
    }

    const completedAt = new Date().toISOString();
    const completedStatus = preview.warnings.length > 0 ? "completed_with_warnings" : "completed";
    const formGenerationStatus = completedStatus === "completed_with_warnings" ? "ready_with_warnings" : "ready";
    const manifest = {
      ...queuedManifest,
      runKind: readString(run.run_kind) ?? "generation",
      renderRunId: args.renderRunId,
      profileVersionId: readString(run.profile_version_id),
      formTemplateVersionIds: formVersions.map((version) => version.id),
      formVersionSnapshots: queuedFormVersionSnapshots.length > 0 ? queuedFormVersionSnapshots : formVersions,
      artifacts: uploadedArtifacts,
      warnings: preview.warnings,
      validationResults: preview.validationResults,
    };

    await args.db
      .from("immigration_form_render_runs")
      .update({
        status: completedStatus,
        error_message: null,
        warning_count: preview.warnings.length,
        validation_results_json: preview.validationResults,
        output_bundle_manifest_json: manifest,
        completed_at: completedAt,
        updated_at: completedAt,
      })
      .eq("id", args.renderRunId);

    if (requestId) {
      const requestResult = await args.db
        .from("immigration_requests")
        .select("metadata")
        .eq("id", requestId)
        .maybeSingle();

      const metadata = applySmartIntakeMetadataPatch({
        metadata: requestResult.data?.metadata,
        patch: {
          formGenerationStatus,
          currentGenerationRunId: null,
          latestGenerationRunId: args.renderRunId,
          latestGenerationWarningCount: preview.warnings.length,
          latestRenderRunId: args.renderRunId,
          latestRenderStatus: completedStatus,
          lastActivityAt: completedAt,
        },
      });

      await args.db
        .from("immigration_requests")
        .update({
          metadata,
          updated_at: completedAt,
        })
        .eq("id", requestId);
    }

    await recordSmartIntakeAuditEvent({
      db: args.db,
      tenantId: String(matter.tenant_id),
      matterId: String(matter.id),
      requestId,
      requestGroupId: readString(run.request_group_id),
      renderRunId: args.renderRunId,
      eventKind: "smart_intake_generation_completed",
      actorId: readString(run.triggered_by),
      actorType: "system",
      summary: `Completed Smart Intake generation run ${args.renderRunId}.`,
      payload: manifest,
    });

    return {
      renderRunId: args.renderRunId,
      status: completedStatus,
      warningCount: preview.warnings.length,
      artifactCount: uploadedArtifacts.length,
    };
  } catch (error) {
    const failedAt = new Date().toISOString();
    let cleanupWarning: string | null = null;
    try {
      await cleanupRenderRunOutputs({
        db: args.db,
        renderRunId: args.renderRunId,
      });
    } catch (cleanupError) {
      cleanupWarning = cleanupError instanceof Error
        ? cleanupError.message
        : "Failed to clean Smart Intake render outputs.";
    }
    for (const storagePath of uploadedStoragePaths) {
      try {
        await deleteEngagementFile(args.db as SupabaseClient, storagePath);
      } catch {
        // Best effort: cleanup should not mask the generation failure.
      }
    }
    const failureMessage = error instanceof Error ? error.message : "Smart Intake generation failed.";
    const persistedFailureMessage = cleanupWarning
      ? `${failureMessage} Cleanup warning: ${cleanupWarning}`
      : failureMessage;
    await args.db
      .from("immigration_form_render_runs")
      .update({
        status: "failed",
        error_message: persistedFailureMessage,
        updated_at: failedAt,
      })
      .eq("id", args.renderRunId);

    if (requestId) {
      const requestResult = await args.db
        .from("immigration_requests")
        .select("metadata")
        .eq("id", requestId)
        .maybeSingle();

      const metadata = applySmartIntakeMetadataPatch({
        metadata: requestResult.data?.metadata,
        patch: {
          formGenerationStatus: "failed",
          currentGenerationRunId: null,
          latestGenerationRunId: args.renderRunId,
          latestRenderRunId: args.renderRunId,
          latestRenderStatus: "failed",
          lastActivityAt: failedAt,
        },
      });

      await args.db
        .from("immigration_requests")
        .update({
          metadata,
          updated_at: failedAt,
        })
        .eq("id", requestId);
    }

    await recordSmartIntakeAuditEvent({
      db: args.db,
      tenantId: String(matterResult.data.tenant_id),
      matterId: String(matterResult.data.id),
      requestId,
      requestGroupId: readString(run.request_group_id),
      renderRunId: args.renderRunId,
      eventKind: "smart_intake_generation_failed",
      actorId: readString(run.triggered_by),
      actorType: "system",
      summary: `Smart Intake generation run ${args.renderRunId} failed.`,
      payload: {
        error: error instanceof Error ? error.message : "Unknown error",
      },
    });

    throw error;
  }
}
