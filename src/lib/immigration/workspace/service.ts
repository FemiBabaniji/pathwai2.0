import type { SupabaseClient } from "@supabase/supabase-js";
import {
  getSmartIntakeCanonicalField,
  SMART_INTAKE_FIELD_CATALOG_VERSION,
} from "@/lib/immigration/smart-intakes/canonical-fields";
import {
  buildDocumentCanonicalAnswerWrites,
  loadImmigrationCanonicalAnswerState,
  scopeImmigrationCanonicalAnswerState,
} from "@/lib/immigration/smart-intakes/canonical-answer-service";
import { SMART_INTAKE_COMPILER_VERSION } from "@/lib/immigration/smart-intakes/compiler";
import {
  deriveSmartIntakeFormGenerationStatus,
  deriveSmartIntakeStatus,
  readSmartIntakeMetadata,
} from "@/lib/immigration/smart-intakes/metadata";
import { getPortalWidgetDefinition } from "@/lib/portal-system/widget-definitions";
import type { PortalImmigrationWidgetId } from "@/lib/portal-system/workspace-schema";
import {
  findImmigrationStageDefinition,
  IMMIGRATION_DEFAULT_WIDGET_LAYOUT,
  IMMIGRATION_STAGE_DEFINITIONS,
  immigrationStageSortOrder,
  macroStageLabel,
} from "./config";
import {
  listImmigrationCaseBlueprints,
} from "./instantiation-contract";
import {
  parseImmigrationWorkspacePublishedDescriptor,
} from "./published-snapshot";
import type {
  ImmigrationCaseBlueprintSummary,
  ImmigrationCaseInstantiationSummary,
  ImmigrationCaseResolvedContract,
  ImmigrationWorkspaceActivitySummary,
  ImmigrationWorkspaceAppointmentSummary,
  ImmigrationWorkspaceCard,
  ImmigrationWorkspaceDocumentRequirementSummary,
  ImmigrationWorkspaceDocumentOutcome,
  ImmigrationWorkspaceDocumentSummary,
  ImmigrationWorkspaceDrillTarget,
  ImmigrationWorkspaceInfoRequestSummary,
  ImmigrationWorkspaceMacroStageKey,
  ImmigrationWorkspaceNoteSummary,
  ImmigrationWorkspacePersonSummary,
  ImmigrationWorkspacePublicData,
  ImmigrationWorkspacePublicSnapshot,
  ImmigrationWorkspaceQuestionnaireTemplate,
  ImmigrationWorkspaceRequestKind,
  ImmigrationWorkspaceRequestSurfaceType,
  ImmigrationWorkspaceRequestStatus,
  ImmigrationWorkspaceRequestSummary,
  ImmigrationWorkspaceRequirementSummary,
  ImmigrationWorkspaceReviewTaskSummary,
  ImmigrationWorkspaceStageKey,
} from "./types";

type JsonRecord = Record<string, unknown>;

type QueryableDb = SupabaseClient;

type MatterRow = {
  id: string;
  tenant_id: string;
  portal_id: string;
  client_id?: string | null;
  owner_user_id?: string | null;
  display_name: string;
  client_name?: string | null;
  matter_type?: string | null;
  pathway?: string | null;
  stream?: string | null;
  file_number?: string | null;
  jurisdiction?: string | null;
  current_macro_stage_key: ImmigrationWorkspaceMacroStageKey;
  current_stage_key: ImmigrationWorkspaceStageKey;
  risk_status: string;
  verification_status: string;
  deadline_at?: string | null;
  summary?: string | null;
  metadata?: JsonRecord | null;
  updated_at?: string | null;
};

type PersonRow = {
  id: string;
  role_key: string;
  display_name: string;
  email?: string | null;
  relationship_label?: string | null;
  citizenship?: string | null;
  residence_country?: string | null;
  accompanying: boolean;
  is_primary_contact: boolean;
};

type StageStateRow = {
  id: string;
  macro_stage_key: ImmigrationWorkspaceMacroStageKey;
  stage_key: ImmigrationWorkspaceStageKey;
  stage_label: string;
  sort_order: number;
  status: string;
  entered_at?: string | null;
  target_date?: string | null;
  completion_summary?: string | null;
};

type RequestRow = {
  id: string;
  request_group_id?: string | null;
  person_id?: string | null;
  stage_key: ImmigrationWorkspaceStageKey;
  kind: ImmigrationWorkspaceRequestKind;
  title: string;
  description?: string | null;
  priority: string;
  blocking: boolean;
  status: ImmigrationWorkspaceRequestStatus;
  document_class?: string | null;
  questionnaire_template_json?: unknown;
  due_at?: string | null;
  metadata?: JsonRecord | null;
};

type RequestGroupRow = {
  id: string;
  stage_key: ImmigrationWorkspaceStageKey;
  title: string;
  description?: string | null;
  status: string;
};

type DocumentRow = {
  id: string;
  person_id?: string | null;
  request_id?: string | null;
  label: string;
  classification: string;
  upload_status: string;
  review_status: string;
  verification_status: string;
  processing_outcome?: ImmigrationWorkspaceDocumentOutcome | null;
  file_name?: string | null;
  storage_path?: string | null;
  expires_at?: string | null;
  confidence?: number | null;
  metadata?: JsonRecord | null;
  derived_fields?: unknown;
  updated_at?: string | null;
};

type AppointmentRow = {
  id: string;
  request_id?: string | null;
  title: string;
  appointment_type: string;
  status: string;
  scheduled_at?: string | null;
  location_label?: string | null;
  booking_url?: string | null;
};

type ReviewTaskRow = {
  id: string;
  title: string;
  summary: string;
  priority: string;
  status: string;
  request_id?: string | null;
  document_id?: string | null;
};

type ActivityRow = {
  id: string;
  event_type: string;
  summary: string;
  actor_type: string;
  actor_id?: string | null;
  payload_json?: JsonRecord | null;
  created_at?: string | null;
};

type OperatorNoteRow = {
  id: string;
  note_body?: string | null;
  body?: string | null;
  actor_label?: string | null;
  actor_type?: string | null;
  created_at?: string | null;
  metadata?: JsonRecord | null;
};

type QuestionnaireSubmissionRow = {
  id: string;
  request_id: string;
  status: string;
  submission_language?: string | null;
  translation_status?: string | null;
  normalization_version?: string | null;
  normalized_at?: string | null;
  submitted_at?: string | null;
};

type ProfileVersionRow = {
  id: string;
  source_submission_id?: string | null;
  base_version_id?: string | null;
  commit_summary?: string | null;
  committed_at?: string | null;
  field_meta_json?: JsonRecord | null;
};

type SmartIntakeTemplateRow = {
  id: string;
  slug: string;
  title: string;
  stage_key: ImmigrationWorkspaceStageKey;
  default_language?: string | null;
  form_template_version_ids?: unknown;
  is_active?: boolean | null;
};

type QuestionReviewThreadRow = {
  id: string;
  request_id: string;
  submission_id: string;
  question_id: string;
  canonical_path?: string | null;
  thread_status: string;
  flagged_at?: string | null;
  resolved_at?: string | null;
  reshare_count?: number | null;
};

type QuestionReviewCommentRow = {
  question_thread_id: string;
};

type FormTemplateRow = {
  id: string;
  slug: string;
  official_form_code: string;
  title: string;
};

type FormTemplateVersionRow = {
  id: string;
  form_template_id: string;
  version_label: string;
  locale: string;
  activation_status: string;
};

type FormRenderRunRow = {
  id: string;
  request_id?: string | null;
  request_group_id?: string | null;
  profile_version_id?: string | null;
  intake_template_id?: string | null;
  run_kind?: string | null;
  status: string;
  form_template_version_ids?: unknown;
  warning_count?: number | null;
  queued_at?: string | null;
  completed_at?: string | null;
};

type FormRenderOutputRow = {
  id: string;
  render_run_id: string;
  form_template_version_id?: string | null;
  output_type?: string | null;
  label?: string | null;
  storage_path?: string | null;
  file_name?: string | null;
  content_type?: string | null;
  output_json?: JsonRecord | null;
};

type WidgetLedgerRow = {
  id: string;
  stage_key?: ImmigrationWorkspaceStageKey | null;
  widget_type: PortalImmigrationWidgetId;
  widget_key: string;
  placement?: string | null;
  visibility_scope?: string | null;
  status?: string | null;
  priority?: number | null;
  summary?: string | null;
  drill_target?: string | null;
  metadata?: JsonRecord | null;
};

type InstantiationRow = {
  id: string;
  blueprint_id: string;
  blueprint_version: number;
  public_contract_json?: JsonRecord | null;
  created_at?: string | null;
};

type PortalSeedPersonRoleKey =
  | "principal_applicant"
  | "spouse"
  | "child"
  | "dependent"
  | "sponsor";

type PortalSeedPersonInput = {
  roleKey: PortalSeedPersonRoleKey;
  displayName: string;
  email?: string | null;
  relationshipLabel?: string | null;
  citizenship?: string | null;
  residenceCountry?: string | null;
  dateOfBirth?: string | null;
  accompanying?: boolean;
  isPrimaryContact?: boolean;
  caseRoleKey?: string | null;
};

type PortalSeedBookingConfig = {
  provider?: "calendly" | "google_calendar" | "outlook_calendar" | "custom" | null;
  embedUrl?: string | null;
  eventTypeId?: string | null;
  hostName?: string | null;
  helperText?: string | null;
  bookingUrl?: string | null;
};

type PortalSeedStarterSetup = {
  requestGroupTitle?: string | null;
  requestGroupDescription?: string | null;
  launchQuestionnaire?: boolean;
  requestPrincipalPassport?: boolean;
  requestFamilyPassports?: boolean;
  requestProofOfFunds?: boolean;
  sendIdentityConfirmation?: boolean;
  offerBookingCall?: boolean;
  booking?: PortalSeedBookingConfig | null;
  initialConsultantNote?: string | null;
};

type NormalizedSeedPerson = {
  roleKey: PortalSeedPersonRoleKey;
  displayName: string;
  email: string | null;
  relationshipLabel: string;
  citizenship: string | null;
  residenceCountry: string | null;
  dateOfBirth: string | null;
  accompanying: boolean;
  isPrimaryContact: boolean;
  caseRoleKey: string;
};

type PortalSeedInput = {
  db: QueryableDb;
  tenantId: string;
  portalId: string;
  instantiationId?: string | null;
  instantiationContract?: ImmigrationCaseResolvedContract | null;
  portalName: string;
  clientName: string | null;
  claimEmail: string | null;
  ownerUserId: string | null;
  ownerName: string | null;
  matterType?: string | null;
  pathway?: string | null;
  stream?: string | null;
  jurisdiction?: string | null;
  currentStageKey?: ImmigrationWorkspaceStageKey | null;
  riskStatus?: "watching" | "needs_attention" | "blocked" | "healthy" | null;
  verificationStatus?: "pending" | "in_review" | "verified" | null;
  deadlineAt?: string | null;
  summary?: string | null;
  people?: readonly PortalSeedPersonInput[] | null;
  starterSetup?: PortalSeedStarterSetup | null;
};

export type ImmigrationCaseCanonicalFieldSummary = {
  path: string;
  label: string;
  type: string;
  requestIds: readonly string[];
  templateIds: readonly string[];
  formTemplateVersionIds: readonly string[];
  threadCount: number;
  openThreadCount: number;
  flaggedThreadCount: number;
};

export type ImmigrationCaseCanonicalData = {
  caseIdentity: {
    sourceTables: readonly string[];
    matterId: string;
    portalId: string;
    currentStageKey: ImmigrationWorkspaceStageKey;
    currentMacroStageKey: ImmigrationWorkspaceMacroStageKey;
    primaryPersonId: string | null;
    people: ReadonlyArray<{
      id: string;
      roleKey: string;
      displayName: string;
      relationshipLabel: string | null;
      accompanying: boolean;
    }>;
  };
  workflow: {
    sourceTables: readonly string[];
    requestGroupCount: number;
    requestCount: number;
    openRequestCount: number;
    requestSurfaceCounts: {
      form: number;
      documents: number;
      info: number;
    };
    questionnaireSubmissionCount: number;
  };
  evidence: {
    sourceTables: readonly string[];
    publishedDocumentCount: number;
    documentRecordCount: number;
    reviewTaskCount: number;
    openReviewTaskCount: number;
  };
  operatorExperience: {
    sourceTables: readonly string[];
    operatorNoteCount: number;
    appointmentCount: number;
    activityEventCount: number;
    widgetLedgerCount: number;
  };
  smartIntakes: {
    sourceTables: readonly string[];
    fieldCatalogVersion: string;
    compilerVersions: readonly string[];
    requestCount: number;
    submissionCount: number;
    templateCount: number;
    formTemplateVersionCount: number;
    fieldCount: number;
    profileVersionCount: number;
    reviewThreadCount: number;
    openReviewThreadCount: number;
    reviewCommentCount: number;
    renderRunCount: number;
    latestSubmissionAt: string | null;
    latestProfileCommittedAt: string | null;
    latestRenderCompletedAt: string | null;
    requests: ReadonlyArray<{
      requestId: string;
      requestGroupId: string | null;
      personId: string | null;
      stageKey: ImmigrationWorkspaceStageKey;
      title: string;
      requestStatus: ImmigrationWorkspaceRequestStatus;
      smartIntakeStatus: string;
      templateId: string | null;
      templateSlug: string | null;
      compilerVersion: string | null;
      fieldCatalogVersion: string | null;
      formTemplateVersionIds: readonly string[];
      questionCount: number;
      latestSubmissionId: string | null;
      latestSubmittedAt: string | null;
      latestSubmissionLanguage: string | null;
      flaggedCount: number;
      approvedCount: number;
      formGenerationStatus: string;
      currentGenerationRunId: string | null;
      latestGenerationRunId: string | null;
      latestGenerationWarningCount: number;
    }>;
    submissions: ReadonlyArray<{
      id: string;
      requestId: string;
      status: string;
      submissionLanguage: string | null;
      translationStatus: string | null;
      normalizationVersion: string | null;
      normalizedAt: string | null;
      submittedAt: string | null;
    }>;
    templates: ReadonlyArray<{
      id: string;
      slug: string;
      title: string;
      stageKey: ImmigrationWorkspaceStageKey;
      defaultLanguage: string | null;
      isActive: boolean;
      formTemplateVersionIds: readonly string[];
    }>;
    formTemplateVersions: ReadonlyArray<{
      id: string;
      formTemplateId: string;
      slug: string | null;
      title: string | null;
      officialFormCode: string | null;
      versionLabel: string;
      locale: string;
      activationStatus: string;
    }>;
    canonicalFields: ReadonlyArray<ImmigrationCaseCanonicalFieldSummary>;
    profileVersions: ReadonlyArray<{
      id: string;
      sourceSubmissionId: string | null;
      baseVersionId: string | null;
      commitSummary: string | null;
      committedAt: string | null;
      canonicalFieldCount: number;
    }>;
    reviewThreads: ReadonlyArray<{
      id: string;
      requestId: string;
      submissionId: string;
      questionId: string;
      canonicalPath: string | null;
      threadStatus: string;
      flaggedAt: string | null;
      resolvedAt: string | null;
      reshareCount: number;
      commentCount: number;
    }>;
    renderRuns: ReadonlyArray<{
      id: string;
      requestId: string | null;
      profileVersionId: string | null;
      templateId: string | null;
      runKind: string | null;
      status: string;
      warningCount: number;
      outputCount: number;
      formTemplateVersionIds: readonly string[];
      queuedAt: string | null;
      completedAt: string | null;
    }>;
  };
};

export type ImmigrationOperatorWorkspaceSnapshot = {
  tenantId: string;
  tenantSlug: string | null;
  tenantName: string | null;
  generatedAt: string;
  availableBlueprints: readonly ImmigrationCaseBlueprintSummary[];
  queue: ReadonlyArray<{
    portalId: string;
    matterId: string;
    title: string;
    clientName: string | null;
    currentStageLabel: string;
    macroStageLabel: string;
    openRequestCount: number;
    pendingReviewCount: number;
    nextDeadline: string | null;
    lastActivityAt: string | null;
    riskStatus: string;
  }>;
  detail: ImmigrationWorkspacePublicSnapshot | null;
  canonicalData: ImmigrationCaseCanonicalData | null;
};

const STAGE_DEFINITIONS = IMMIGRATION_STAGE_DEFINITIONS;
const WIDGET_LAYOUT = IMMIGRATION_DEFAULT_WIDGET_LAYOUT;

function asRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : {};
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function readStringArray(value: unknown) {
  if (!Array.isArray(value)) return [] as string[];
  return value
    .map((entry) => readString(entry))
    .filter((entry): entry is string => Boolean(entry));
}

function isPublishedDocumentRow(document: DocumentRow) {
  return Boolean(
    readString(document.storage_path)
    || readString(document.file_name)
    || document.upload_status === "uploaded",
  );
}

const GENERATED_PREVIEW_PAGE_OUTPUT_TYPE = "preview_page_image";
const LEGACY_GENERATED_PREVIEW_OUTPUT_TYPE = "field_write_preview";
const GENERATED_PREVIEW_PAGE_KIND = "official_pdf_page_image";
const GENERATED_PREVIEW_UPLOADED_VIA = "generated_preview";

function isCompletedRenderRunStatus(status: string | null | undefined) {
  return status === "completed" || status === "completed_with_warnings";
}

function isGeneratedPreviewPageOutput(output: FormRenderOutputRow) {
  const outputType = readString(output.output_type);
  if (outputType === GENERATED_PREVIEW_PAGE_OUTPUT_TYPE) {
    return true;
  }

  if (outputType !== LEGACY_GENERATED_PREVIEW_OUTPUT_TYPE) {
    return false;
  }

  return readString(asRecord(output.output_json).previewKind) === GENERATED_PREVIEW_PAGE_KIND
    && (readString(output.content_type)?.startsWith("image/") ?? false);
}

function readGeneratedPreviewPageNumber(output: FormRenderOutputRow) {
  const pageNumber = asRecord(output.output_json).pageNumber;
  return typeof pageNumber === "number" && Number.isFinite(pageNumber)
    ? pageNumber
    : Number.MAX_SAFE_INTEGER;
}

function buildGeneratedPreviewDocumentSummaries(args: {
  renderRuns: readonly FormRenderRunRow[];
  renderOutputs: readonly FormRenderOutputRow[];
  requestById: ReadonlyMap<string, ImmigrationWorkspaceRequestSummary>;
  peopleById: ReadonlyMap<string, ImmigrationWorkspacePersonSummary>;
}) : ImmigrationWorkspaceDocumentSummary[] {
  const completedRuns = args.renderRuns
    .filter((run) => isCompletedRenderRunStatus(readString(run.status)))
    .sort((left, right) => compareIsoDatesDesc(
      readString(left.completed_at) ?? readString(left.queued_at),
      readString(right.completed_at) ?? readString(right.queued_at),
    ));

  const completedRunById = new Map(completedRuns.map((run) => [String(run.id), run]));
  const latestRunIdByFormVersionId = new Map<string, string>();
  completedRuns.forEach((run) => {
    const formTemplateVersionIds = readStringArray(run.form_template_version_ids);
    formTemplateVersionIds.forEach((formTemplateVersionId) => {
      if (!latestRunIdByFormVersionId.has(formTemplateVersionId)) {
        latestRunIdByFormVersionId.set(formTemplateVersionId, String(run.id));
      }
    });
  });

  return args.renderOutputs
    .filter((output) => isGeneratedPreviewPageOutput(output))
    .filter((output) => {
      const run = completedRunById.get(String(output.render_run_id));
      if (!run) {
        return false;
      }

      const formTemplateVersionId = readString(output.form_template_version_id);
      if (!formTemplateVersionId) {
        return true;
      }

      return latestRunIdByFormVersionId.get(formTemplateVersionId) === String(run.id);
    })
    .map((output) => {
      const run = completedRunById.get(String(output.render_run_id));
      if (!run) {
        return null;
      }

      const requestId = readString(run.request_id);
      const request = requestId ? args.requestById.get(requestId) ?? null : null;
      const personId = request?.personId ?? null;
      const personLabel = personId ? args.peopleById.get(personId)?.displayName ?? null : null;
      const fileName = readString(output.file_name);
      const storagePath = readString(output.storage_path);
      const label = readString(output.label)
        ?? fileName
        ?? `Generated preview page ${readGeneratedPreviewPageNumber(output)}`;
      const updatedAt = readString(run.completed_at) ?? readString(run.queued_at);

      return {
        id: `generated-preview:${output.id}`,
        personId,
        requestId,
        personLabel,
        requestTitle: request?.title ?? null,
        label,
        classification: "immigration_form",
        uploadStatus: "uploaded",
        reviewStatus: "approved",
        verificationStatus: "verified",
        processingOutcome: "accepted",
        fileName,
        storagePath,
        expiresAt: null,
        confidence: 1,
        uploadedVia: GENERATED_PREVIEW_UPLOADED_VIA,
        updatedAt,
        extractedFieldCount: 0,
        canonicalAnswerPreview: [],
      } satisfies ImmigrationWorkspaceDocumentSummary;
    })
    .filter((document): document is NonNullable<typeof document> => Boolean(document))
    .sort((left, right) => {
      const leftPerson = left.personLabel ?? "";
      const rightPerson = right.personLabel ?? "";
      return leftPerson.localeCompare(rightPerson)
        || left.label.localeCompare(right.label)
        || compareIsoDatesDesc(left.updatedAt, right.updatedAt)
        || left.id.localeCompare(right.id);
    });
}

function readImmigrationDescriptorSnapshot(
  portal: { published_runtime_json?: unknown; portal_state?: unknown },
) {
  return portal.published_runtime_json ?? portal.portal_state;
}

function plusDays(days: number) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

function isStageAvailable(args: {
  currentStageKey: ImmigrationWorkspaceStageKey;
  widgetStageKey: ImmigrationWorkspaceStageKey | null | undefined;
  availability: "always" | "active_or_later" | "exact_stage";
}) {
  if (args.availability === "always" || !args.widgetStageKey) {
    return true;
  }

  if (args.availability === "exact_stage") {
    return args.currentStageKey === args.widgetStageKey;
  }

  return immigrationStageSortOrder(args.currentStageKey) >= immigrationStageSortOrder(args.widgetStageKey);
}

function normalizeRequestSurfaceType(request: RequestRow): ImmigrationWorkspaceRequestSurfaceType {
  const explicit = readString(request.metadata?.surfaceType);
  if (explicit === "form" || explicit === "documents" || explicit === "info") {
    return explicit;
  }

  if (request.kind === "questionnaire") {
    return "form";
  }

  if (request.kind === "document_upload") {
    return "documents";
  }

  return "info";
}

function normalizeDocumentRequirementSummary(
  metadata: JsonRecord | null | undefined,
): ImmigrationWorkspaceDocumentRequirementSummary | null {
  const requirement = asRecord(metadata?.documentRequirement);
  if (Object.keys(requirement).length === 0) {
    return null;
  }

  return {
    label: readString(requirement.label),
    acceptedTypes: readStringArray(requirement.acceptedTypes),
    maxFiles: readNumber(requirement.maxFiles),
  };
}

function normalizeInfoRequestSummary(
  metadata: JsonRecord | null | undefined,
): ImmigrationWorkspaceInfoRequestSummary | null {
  const info = asRecord(metadata?.infoRequest);
  if (Object.keys(info).length === 0) {
    return null;
  }

  const attachments: ImmigrationWorkspaceInfoRequestSummary["attachments"][number][] = [];
  if (Array.isArray(info.attachments)) {
    info.attachments.forEach((attachment, index) => {
      const record = asRecord(attachment);
      const label = readString(record.label);
      if (!label) {
        return;
      }

      attachments.push({
        id: readString(record.id) ?? `attachment-${index + 1}`,
        label,
        href: readString(record.href),
        meta: readString(record.meta) ?? null,
      });
    });
  }

  return {
    body: readString(info.body),
    acknowledgementLabel: readString(info.acknowledgementLabel) ?? "Acknowledge",
    acknowledgeRequired: info.acknowledgeRequired !== false,
    attachments,
  };
}

function summarizePublishedDocuments(documents: readonly ImmigrationWorkspaceDocumentSummary[]) {
  const reviewPendingCount = documents.filter((document) => (
    document.reviewStatus !== "approved" || document.verificationStatus !== "verified"
  )).length;
  const verifiedCount = documents.filter((document) => document.verificationStatus === "verified").length;

  return {
    reviewPendingCount,
    verifiedCount,
    summary: documents.length === 0
      ? "No case documents have been uploaded yet."
      : reviewPendingCount > 0
        ? `${reviewPendingCount} uploaded document${reviewPendingCount === 1 ? "" : "s"} still need review.`
        : `${documents.length} case document${documents.length === 1 ? "" : "s"} available in your workspace.`,
  };
}

function normalizeBookingProvider(value: unknown) {
  return value === "calendly" || value === "google_calendar" || value === "outlook_calendar" || value === "custom"
    ? value
    : "custom";
}

function normalizeAppointmentBookingConfig(args: {
  requestMetadata?: JsonRecord | null;
  bookingUrl?: string | null;
}) {
  const booking = asRecord(args.requestMetadata?.booking);
  const embedUrl = readString(booking.embedUrl);
  const provider = normalizeBookingProvider(readString(booking.provider));
  const eventTypeId = readString(booking.eventTypeId);
  const hostName = readString(booking.hostName);
  const helperText = readString(booking.helperText);

  if (!embedUrl && !args.bookingUrl && !eventTypeId && !helperText && !hostName) {
    return null;
  }

  return {
    provider,
    embedUrl,
    eventTypeId,
    hostName,
    helperText,
  } satisfies NonNullable<ImmigrationWorkspaceAppointmentSummary["bookingConfig"]>;
}

function buildQuestionnaireTemplate(args: {
  id: string;
  title: string;
  description: string;
  includeTravelHistory?: boolean;
}): ImmigrationWorkspaceQuestionnaireTemplate {
  return {
    id: args.id,
    title: args.title,
    description: args.description,
    questions: [
      {
        id: "country_of_residence",
        label: "Country of residence",
        type: "text",
        required: true,
        helpText: "List where you currently live and hold status.",
      },
      {
        id: "current_status",
        label: "Current immigration status",
        type: "single_select",
        required: true,
        options: [
          { id: "visitor", label: "Visitor" },
          { id: "student", label: "Student" },
          { id: "worker", label: "Worker" },
          { id: "outside_canada", label: "Outside Canada" },
        ],
      },
      {
        id: "travel_or_residence_history",
        label: args.includeTravelHistory ? "Travel and residence history" : "Background details",
        type: "textarea",
        required: true,
        helpText: "Provide the dates, countries, and any gaps we should clarify.",
      },
    ],
  };
}

function normalizeSeedRiskStatus(value: PortalSeedInput["riskStatus"]) {
  return value === "healthy" || value === "blocked" || value === "needs_attention" || value === "watching"
    ? value
    : "watching";
}

function normalizeSeedVerificationStatus(value: PortalSeedInput["verificationStatus"]) {
  return value === "pending" || value === "verified" || value === "in_review"
    ? value
    : "in_review";
}

function buildDefaultSeedPeople(args: PortalSeedInput): PortalSeedPersonInput[] {
  const clientName = args.clientName ?? args.portalName;
  return [
    {
      roleKey: "principal_applicant",
      displayName: clientName,
      email: args.claimEmail,
      relationshipLabel: "Principal applicant",
      citizenship: "Nigeria",
      residenceCountry: "Canada",
      accompanying: true,
      isPrimaryContact: true,
      caseRoleKey: "principal_applicant",
    },
    {
      roleKey: "spouse",
      displayName: "Spouse or partner",
      relationshipLabel: "Spouse or partner",
      citizenship: "Nigeria",
      residenceCountry: "Canada",
      accompanying: true,
      isPrimaryContact: false,
      caseRoleKey: "spouse",
    },
  ];
}

function normalizeSeedPeople(args: PortalSeedInput) {
  const sourcePeople = args.people?.length ? args.people : buildDefaultSeedPeople(args);
  const normalizedPeople = sourcePeople
    .map<NormalizedSeedPerson | null>((person, index) => {
      const displayName = readString(person.displayName);
      if (!displayName) {
        return null;
      }

      const roleKey = person.roleKey;
      if (
        roleKey !== "principal_applicant"
        && roleKey !== "spouse"
        && roleKey !== "child"
        && roleKey !== "dependent"
        && roleKey !== "sponsor"
      ) {
        return null;
      }

      return {
        roleKey,
        displayName,
        email: readString(person.email) ?? null,
        relationshipLabel: readString(person.relationshipLabel)
          ?? (roleKey === "principal_applicant"
            ? "Principal applicant"
            : roleKey === "spouse"
              ? "Spouse or partner"
              : roleKey === "child"
                ? "Child"
                : roleKey === "dependent"
                  ? "Dependent"
                  : "Sponsor"),
        citizenship: readString(person.citizenship) ?? null,
        residenceCountry: readString(person.residenceCountry) ?? null,
        dateOfBirth: readString(person.dateOfBirth) ?? null,
        accompanying: person.accompanying !== false,
        isPrimaryContact: index === 0 ? true : Boolean(person.isPrimaryContact),
        caseRoleKey: readString(person.caseRoleKey)
          ?? (roleKey === "principal_applicant" ? "principal_applicant" : roleKey),
      };
    })
    .filter((person): person is NormalizedSeedPerson => person !== null);

  if (!normalizedPeople.some((person) => person.roleKey === "principal_applicant")) {
    normalizedPeople.unshift({
      roleKey: "principal_applicant",
      displayName: args.clientName ?? args.portalName,
      email: args.claimEmail,
      relationshipLabel: "Principal applicant",
      citizenship: null,
      residenceCountry: null,
      dateOfBirth: null,
      accompanying: true,
      isPrimaryContact: true,
      caseRoleKey: "principal_applicant",
    });
  }

  return normalizedPeople.map((person, index) => ({
    ...person,
    isPrimaryContact: index === 0 ? true : person.isPrimaryContact,
  }));
}

function buildSeedStarterSetup(args: PortalSeedInput) {
  const custom = args.starterSetup;
  return {
    requestGroupTitle: readString(custom?.requestGroupTitle),
    requestGroupDescription: readString(custom?.requestGroupDescription),
    launchQuestionnaire: custom?.launchQuestionnaire !== false,
    requestPrincipalPassport: custom?.requestPrincipalPassport !== false,
    requestFamilyPassports: custom?.requestFamilyPassports !== false,
    requestProofOfFunds: Boolean(custom?.requestProofOfFunds),
    sendIdentityConfirmation: custom?.sendIdentityConfirmation !== false,
    offerBookingCall: custom?.offerBookingCall !== false,
    booking: custom?.booking ?? null,
    initialConsultantNote: readString(custom?.initialConsultantNote),
  };
}

type SeededPerson = {
  id: string;
  role_key: PortalSeedPersonRoleKey;
  display_name: string;
  email: string | null;
  accompanying: boolean;
};

function resolveContractPackPersonIds(args: {
  pack: ImmigrationCaseResolvedContract["obligationPolicy"]["requestGroups"][number]["packs"][number];
  principalPersonId: string | null;
  seededPeople: readonly SeededPerson[];
}) {
  switch (args.pack.personScope) {
    case "principal_applicant":
      return args.principalPersonId ? [args.principalPersonId] : [];
    case "accompanying_family":
      return args.seededPeople
        .filter((person) => person.id !== args.principalPersonId && person.accompanying)
        .map((person) => person.id);
    case "all_declared_family":
      return args.seededPeople
        .filter((person) => person.id !== args.principalPersonId)
        .map((person) => person.id);
    case "matter_wide":
    default:
      return [null];
  }
}

function buildContractRequestMetadata(args: {
  pack: ImmigrationCaseResolvedContract["obligationPolicy"]["requestGroups"][number]["packs"][number];
  booking: PortalSeedBookingConfig | null;
}) {
  const metadata: JsonRecord = {
    surfaceType: args.pack.surfaceType,
    contractPackSlug: args.pack.slug,
    contractGroupKey: args.pack.groupKey,
    contractRationale: args.pack.rationale,
    canonicalPaths: args.pack.canonicalPaths ?? [],
  };

  if (args.pack.documentRequirement) {
    metadata.documentRequirement = args.pack.documentRequirement;
  }

  if (args.pack.infoRequest) {
    metadata.infoRequest = args.pack.infoRequest;
  }

  if (args.pack.kind === "booking") {
    metadata.booking = {
      provider: args.booking?.provider ?? "custom",
      embedUrl: readString(args.booking?.embedUrl),
      eventTypeId: readString(args.booking?.eventTypeId),
      hostName: readString(args.booking?.hostName),
      helperText: readString(args.booking?.helperText)
        ?? "Use the live calendar to reserve a review call, then confirm the booking back in the workspace.",
    };
  }

  return metadata;
}

async function materializeContractBackedImmigrationWorkspace(args: {
  db: QueryableDb;
  tenantId: string;
  portalId: string;
  matterId: string;
  ownerName: string | null;
  instantiationId?: string | null;
  contract: ImmigrationCaseResolvedContract;
  starterSetup: ReturnType<typeof buildSeedStarterSetup>;
}) {
  const now = new Date().toISOString();
  const seededPeople: SeededPerson[] = [];

  for (const person of args.contract.participantScope.people) {
    const personInsert = await args.db
      .from("immigration_people")
      .insert({
        tenant_id: args.tenantId,
        matter_id: args.matterId,
        role_key: person.roleKey,
        display_name: person.displayName,
        email: person.email,
        relationship_label: person.relationshipLabel,
        citizenship: person.citizenship,
        residence_country: person.residenceCountry,
        date_of_birth: person.dateOfBirth,
        accompanying: person.accompanying,
        is_primary_contact: person.isPrimaryContact,
      })
      .select("id")
      .single();

    if (personInsert.error || !personInsert.data?.id) {
      throw new Error(personInsert.error?.message || "Failed to seed immigration people");
    }

    seededPeople.push({
      id: String(personInsert.data.id),
      role_key: person.roleKey as PortalSeedPersonRoleKey,
      display_name: person.displayName,
      email: person.email,
      accompanying: person.accompanying,
    });
  }

  await args.db.from("immigration_family_memberships").insert(
    args.contract.participantScope.people.map((person, index) => ({
      tenant_id: args.tenantId,
      matter_id: args.matterId,
      person_id: seededPeople[index]?.id,
      case_role_key: person.caseRoleKey,
    })),
  );

  const principalPersonId = seededPeople.find((person) => person.role_key === "principal_applicant")?.id ?? seededPeople[0]?.id ?? null;

  await args.db.from("immigration_stage_states").insert(
    args.contract.stagePolicy.enabledStages.map((stage, index) => ({
      tenant_id: args.tenantId,
      matter_id: args.matterId,
      macro_stage_key: stage.macroStageKey,
      stage_key: stage.key,
      stage_label: stage.label,
      sort_order: index + 1,
      status: stage.status,
      entered_at: stage.status === "active" ? now : null,
      target_date: stage.status === "active"
        ? args.contract.caseKernel.deadlineAt
        : stage.status === "pending"
          ? plusDays(Math.max(index, 1) * 7)
          : null,
      completion_summary: stage.ownerSummary,
      blockers: stage.status === "active" && args.contract.obligationPolicy.blockingCount > 0
        ? ["Waiting on the first contract-backed intake tasks and uploads."]
        : [],
    })),
  );

  const currentStageKey = args.contract.stagePolicy.activeStageKey;
  const currentStageLabel = args.contract.stagePolicy.enabledStages.find((stage) => stage.key === currentStageKey)?.label ?? currentStageKey;
  const requestGroupsToMaterialize = args.contract.obligationPolicy.requestGroups
    .filter((group) => group.stageKey === currentStageKey)
    .filter((group) => group.packs.some((pack) => pack.materializeOnInstantiation));

  const requestGroupIdByKey = new Map<string, string>();
  for (const group of requestGroupsToMaterialize) {
    const requestGroupInsert = await args.db
      .from("immigration_request_groups")
      .insert({
        tenant_id: args.tenantId,
        matter_id: args.matterId,
        stage_key: group.stageKey,
        title: group.title,
        description: group.description,
        status: "open",
      })
      .select("id")
      .single();

    if (requestGroupInsert.error || !requestGroupInsert.data?.id) {
      throw new Error(requestGroupInsert.error?.message || "Failed to seed immigration request group");
    }

    requestGroupIdByKey.set(group.groupKey, String(requestGroupInsert.data.id));
  }

  const requestInserts: Array<Record<string, unknown>> = [];
  for (const group of requestGroupsToMaterialize) {
    for (const pack of group.packs.filter((entry) => entry.materializeOnInstantiation)) {
      const personIds = resolveContractPackPersonIds({
        pack,
        principalPersonId,
        seededPeople,
      });

      for (const personId of personIds.length > 0 ? personIds : [null]) {
        requestInserts.push({
          tenant_id: args.tenantId,
          matter_id: args.matterId,
          request_group_id: requestGroupIdByKey.get(group.groupKey) ?? null,
          person_id: personId,
          stage_key: pack.stageKey,
          kind: pack.kind,
          title: personId && pack.personScope === "accompanying_family" && personIds.length > 1
            ? `${pack.title} (${seededPeople.find((person) => person.id === personId)?.display_name ?? "family member"})`
            : pack.title,
          description: pack.description,
          priority: pack.priority,
          blocking: pack.blocking,
          status: "requested",
          document_class: readString(pack.documentClass),
          questionnaire_template_json: pack.questionnaireTemplate,
          due_at: typeof pack.dueOffsetDays === "number" ? plusDays(pack.dueOffsetDays) : null,
          metadata: buildContractRequestMetadata({
            pack,
            booking: args.starterSetup.booking ?? null,
          }),
        });
      }
    }
  }

  const requestInsert = requestInserts.length > 0
    ? await args.db
        .from("immigration_requests")
        .insert(requestInserts)
        .select("id, title, document_class, kind, person_id, metadata")
    : { data: [], error: null };

  if (requestInsert.error) {
    throw new Error(requestInsert.error.message || "Failed to seed immigration requests");
  }

  const bookingRequest = (requestInsert.data ?? []).find((entry) => entry.kind === "booking");
  if (bookingRequest && principalPersonId && args.contract.experiencePolicy.bookingEnabled) {
    await args.db.from("immigration_appointments").insert({
      tenant_id: args.tenantId,
      matter_id: args.matterId,
      person_id: principalPersonId,
      request_id: bookingRequest.id,
      appointment_type: "consultant_call",
      title: "Consultant review call",
      status: "pending",
      scheduled_at: null,
      location_label: "Virtual",
      booking_url: readString(args.starterSetup.booking?.bookingUrl) ?? readString(args.starterSetup.booking?.embedUrl),
      metadata: {
        provider: args.starterSetup.booking?.provider ?? "custom",
      },
    });
  }

  const initialConsultantNote = args.starterSetup.initialConsultantNote
    ?? `We’ve opened your case and activated the first ${currentStageLabel.toLowerCase()} tasks for your matter.`;

  const activityEvents: Array<Record<string, unknown>> = [
    {
      tenant_id: args.tenantId,
      portal_id: args.portalId,
      matter_id: args.matterId,
      event_type: "stage_entered",
      summary: `${currentStageLabel} is now active.`,
      actor_type: "system",
      payload_json: {
        stageKey: currentStageKey,
        contractBacked: true,
      },
    },
  ];

  if (args.contract.experiencePolicy.consultantNoteEnabled) {
    activityEvents.unshift(
      {
        tenant_id: args.tenantId,
        portal_id: args.portalId,
        matter_id: args.matterId,
        person_id: principalPersonId,
        event_type: "consultant_note",
        summary: initialConsultantNote,
        actor_type: "consultant",
        payload_json: {
          pinned: true,
          contractBacked: true,
        },
      },
    );
  }

  await args.db.from("immigration_activity_events").insert(activityEvents);

  if (args.contract.experiencePolicy.consultantNoteEnabled) {
    await insertImmigrationOperatorNote({
      db: args.db,
      tenantId: args.tenantId,
      portalId: args.portalId,
      matterId: args.matterId,
      body: initialConsultantNote,
      actorType: "consultant",
      actorLabel: args.ownerName ?? "Consultant",
      pinned: true,
    });
  }

  await args.db.from("immigration_widget_ledger_entries").insert(
    args.contract.experiencePolicy.widgets.map((widget) => ({
      tenant_id: args.tenantId,
      matter_id: args.matterId,
      stage_key: widget.stageKey,
      widget_type: widget.widgetType,
      widget_key: widget.widgetKey,
      placement: widget.placement,
      visibility_scope: widget.visibilityScope,
      status: widget.status,
      priority: widget.priority,
      policy_profile: widget.widgetType === "document_list" ? "immigration_sensitive_identity" : "immigration_case_general",
      ai_profile: args.contract.experiencePolicy.aiProfileKey ?? "immigration_workspace_default",
      capability_binding: widget.widgetType,
      summary: widget.summary,
      drill_target: widget.widgetKey,
      metadata: {
        ...(widget.metadata ?? {}),
        drillSurface: widget.drillSurface,
      },
    })),
  );

  if (args.instantiationId) {
    await args.db
      .from("immigration_case_instantiations")
      .update({
        matter_id: args.matterId,
        materialized_at: now,
      })
      .eq("id", args.instantiationId);
  }
}

function createFileNumber(portalId: string) {
  return `CA-${portalId.slice(0, 6).toUpperCase()}`;
}

async function insertImmigrationOperatorNote(args: {
  db: QueryableDb;
  tenantId: string;
  portalId: string;
  matterId: string;
  body: string;
  actorType: string;
  actorLabel?: string | null;
  pinned?: boolean;
}) {
  const result = await args.db
    .from("immigration_operator_notes")
    .insert({
      tenant_id: args.tenantId,
      portal_id: args.portalId,
      matter_id: args.matterId,
      note_body: args.body,
      actor_type: args.actorType,
      actor_label: args.actorLabel ?? null,
      metadata: {
        pinned: Boolean(args.pinned),
      },
    });

  const errorMessage = result.error?.message ?? "";
  if (result.error && !isMissingRelationError(errorMessage)) {
    console.warn("[immigration workspace] operator note insert failed:", errorMessage);
  }
}

export async function seedImmigrationWorkspaceForPortal(args: PortalSeedInput) {
  const { data: existingMatter, error: existingMatterError } = await args.db
    .from("immigration_matters")
    .select("id")
    .eq("portal_id", args.portalId)
    .maybeSingle();

  if (existingMatterError) {
    throw new Error(existingMatterError.message || "Failed to check immigration matter seed state");
  }

  if (existingMatter?.id) {
    return existingMatter.id as string;
  }

  const now = new Date().toISOString();
  const contract = args.instantiationContract ?? null;
  const currentStageKey = contract?.caseKernel.currentStageKey ?? args.currentStageKey ?? "eligibility_assessment";
  const activeStage = findImmigrationStageDefinition(currentStageKey);
  const currentStageIndex = STAGE_DEFINITIONS.findIndex((stage) => stage.key === activeStage.key);
  const deadlineAt = contract?.caseKernel.deadlineAt ?? readString(args.deadlineAt) ?? plusDays(28);
  const starterSetup = buildSeedStarterSetup(args);
  const normalizedPeople = contract ? [] : normalizeSeedPeople(args);
  const hasStarterRequests = starterSetup.launchQuestionnaire
    || starterSetup.requestPrincipalPassport
    || starterSetup.requestFamilyPassports
    || starterSetup.requestProofOfFunds
    || starterSetup.sendIdentityConfirmation
    || starterSetup.offerBookingCall;
  const clientName = args.clientName ?? args.portalName;
  const matterSummary = contract?.caseKernel.summary
    ?? readString(args.summary)
    ?? `The matter is currently in ${activeStage.label.toLowerCase()}. We are collecting the facts, family details, and evidence needed to move the case forward.`;

  const matterInsert = await args.db
    .from("immigration_matters")
    .insert({
      tenant_id: args.tenantId,
      portal_id: args.portalId,
      owner_user_id: args.ownerUserId,
      display_name: args.portalName,
      client_name: clientName,
      matter_type: contract?.caseKernel.matterType ?? readString(args.matterType) ?? "Permanent residence case",
      pathway: contract?.caseKernel.pathway ?? readString(args.pathway) ?? "Express Entry",
      stream: contract?.caseKernel.stream ?? readString(args.stream) ?? "Federal Skilled Worker",
      file_number: createFileNumber(args.portalId),
      jurisdiction: contract?.caseKernel.jurisdiction ?? readString(args.jurisdiction) ?? "Canada",
      current_macro_stage_key: contract?.caseKernel.currentMacroStageKey ?? activeStage.macroStageKey,
      current_stage_key: contract?.caseKernel.currentStageKey ?? activeStage.key,
      risk_status: contract?.caseKernel.riskStatus ?? normalizeSeedRiskStatus(args.riskStatus),
      verification_status: contract?.caseKernel.verificationStatus ?? normalizeSeedVerificationStatus(args.verificationStatus),
      deadline_at: deadlineAt,
      summary: matterSummary,
      metadata: {
        runtime: "immigration_workspace_v2",
        seedMode: contract
          ? "instantiation_contract"
          : (args.people?.length || args.starterSetup ? "operator_intake" : "default"),
        familyMemberCount: contract?.participantScope.people.length ?? normalizedPeople.length,
        instantiationId: args.instantiationId ?? null,
        contractBacked: Boolean(contract),
      },
    })
    .select("id")
    .single();

  if (matterInsert.error || !matterInsert.data) {
    throw new Error(matterInsert.error?.message || "Failed to create immigration matter");
  }

  const matterId = String(matterInsert.data.id);

  if (contract) {
    await materializeContractBackedImmigrationWorkspace({
      db: args.db,
      tenantId: args.tenantId,
      portalId: args.portalId,
      matterId,
      ownerName: args.ownerName,
      instantiationId: args.instantiationId ?? null,
      contract,
      starterSetup,
    });
    return matterId;
  }

  const seededPeople: Array<{
    id: string;
    role_key: PortalSeedPersonRoleKey;
    display_name: string;
    email: string | null;
    accompanying: boolean;
  }> = [];

  for (const person of normalizedPeople) {
    const personInsert = await args.db
      .from("immigration_people")
      .insert({
        tenant_id: args.tenantId,
        matter_id: matterId,
        role_key: person.roleKey,
        display_name: person.displayName,
        email: person.email,
        relationship_label: person.relationshipLabel,
        citizenship: person.citizenship,
        residence_country: person.residenceCountry,
        date_of_birth: person.dateOfBirth,
        accompanying: person.accompanying,
        is_primary_contact: person.isPrimaryContact,
      })
      .select("id")
      .single();

    if (personInsert.error || !personInsert.data?.id) {
      throw new Error(personInsert.error?.message || "Failed to seed immigration people");
    }

    seededPeople.push({
      id: String(personInsert.data.id),
      role_key: person.roleKey,
      display_name: person.displayName,
      email: person.email,
      accompanying: person.accompanying,
    });
  }

  await args.db.from("immigration_family_memberships").insert(
    normalizedPeople.map((person, index) => ({
      tenant_id: args.tenantId,
      matter_id: matterId,
      person_id: seededPeople[index]?.id,
      case_role_key: person.caseRoleKey,
    })),
  );

  const principalPersonId = seededPeople.find((person) => person.role_key === "principal_applicant")?.id ?? seededPeople[0]?.id ?? null;
  const familyPassportPeople = seededPeople.filter((person) => (
    person.id !== principalPersonId
    && person.accompanying
    && (person.role_key === "spouse" || person.role_key === "child" || person.role_key === "dependent")
  ));

  await args.db.from("immigration_stage_states").insert(
    STAGE_DEFINITIONS.map((stage, index) => ({
      tenant_id: args.tenantId,
      matter_id: matterId,
      macro_stage_key: stage.macroStageKey,
      stage_key: stage.key,
      stage_label: stage.label,
      sort_order: index + 1,
      status: index < currentStageIndex
        ? "complete"
        : stage.key === activeStage.key
          ? "active"
          : "pending",
      entered_at: stage.key === activeStage.key ? now : null,
      target_date: stage.key === activeStage.key
        ? deadlineAt
        : index > currentStageIndex && index <= currentStageIndex + 4
          ? plusDays((index - currentStageIndex) * 7)
          : null,
      completion_summary: stage.ownerSummary,
      blockers: stage.key === activeStage.key && hasStarterRequests
        ? ["Waiting on the first operator-issued intake tasks and uploads."]
        : [],
    })),
  );

  let requestGroupId: string | null = null;
  if (hasStarterRequests || starterSetup.requestGroupTitle || starterSetup.requestGroupDescription) {
    const requestGroupInsert = await args.db
      .from("immigration_request_groups")
      .insert({
        tenant_id: args.tenantId,
        matter_id: matterId,
        stage_key: activeStage.key,
        title: starterSetup.requestGroupTitle ?? `${activeStage.label} intake`,
        description: starterSetup.requestGroupDescription
          ?? "Everything needed to confirm the case facts, identify missing evidence, and move the matter forward.",
        status: "open",
      })
      .select("id")
      .single();

    if (requestGroupInsert.error || !requestGroupInsert.data?.id) {
      throw new Error(requestGroupInsert.error?.message || "Failed to seed immigration request group");
    }

    requestGroupId = String(requestGroupInsert.data.id);
  }

  const requestInserts: Array<Record<string, unknown>> = [];
  if (starterSetup.launchQuestionnaire && principalPersonId) {
    requestInserts.push({
      tenant_id: args.tenantId,
      matter_id: matterId,
      request_group_id: requestGroupId,
      person_id: principalPersonId,
      stage_key: activeStage.key,
      kind: "questionnaire",
      title: "Complete your intake questionnaire",
      description: "Share your current status, travel history, and the pathway facts we still need to verify.",
      priority: "high",
      blocking: true,
      status: "requested",
      due_at: plusDays(3),
      questionnaire_template_json: buildQuestionnaireTemplate({
        id: "immigration-intake-v1",
        title: "Immigration intake questionnaire",
        description: "Structured intake used to confirm the pathway, family details, and missing evidence.",
        includeTravelHistory: true,
      }),
      metadata: {
        surfaceType: "form",
      },
    });
  }

  if (starterSetup.requestPrincipalPassport && principalPersonId) {
    requestInserts.push({
      tenant_id: args.tenantId,
      matter_id: matterId,
      request_group_id: requestGroupId,
      person_id: principalPersonId,
      stage_key: activeStage.key,
      kind: "document_upload",
      title: "Upload passport bio page",
      description: "We need a clear passport bio page to confirm identity, name spelling, and expiry.",
      priority: "high",
      blocking: true,
      status: "requested",
      document_class: "passport",
      due_at: plusDays(5),
      metadata: {
        surfaceType: "documents",
        documentRequirement: {
          label: "Passport bio page",
          acceptedTypes: ["pdf", "jpg", "jpeg", "png"],
          maxFiles: 2,
        },
      },
    });
  }

  if (starterSetup.requestFamilyPassports) {
    familyPassportPeople.forEach((person, index) => {
      requestInserts.push({
        tenant_id: args.tenantId,
        matter_id: matterId,
        request_group_id: requestGroupId,
        person_id: person.id,
        stage_key: activeStage.key,
        kind: "document_upload",
        title: `Upload ${person.display_name}'s passport bio page`,
        description: `Attach ${person.display_name}'s passport bio page if they are accompanying this matter.`,
        priority: "normal",
        blocking: false,
        status: "requested",
        document_class: "passport",
        due_at: plusDays(6 + index),
        metadata: {
          surfaceType: "documents",
          documentRequirement: {
            label: `${person.display_name} passport bio page`,
            acceptedTypes: ["pdf", "jpg", "jpeg", "png"],
            maxFiles: 2,
          },
        },
      });
    });
  }

  if (starterSetup.requestProofOfFunds && principalPersonId) {
    requestInserts.push({
      tenant_id: args.tenantId,
      matter_id: matterId,
      request_group_id: requestGroupId,
      person_id: principalPersonId,
      stage_key: activeStage.key,
      kind: "document_upload",
      title: "Upload proof of funds",
      description: "Share the current proof-of-funds documents we should review against the selected pathway.",
      priority: "normal",
      blocking: false,
      status: "requested",
      document_class: "proof_of_funds",
      due_at: plusDays(7),
      metadata: {
        surfaceType: "documents",
        documentRequirement: {
          label: "Proof of funds",
          acceptedTypes: ["pdf", "jpg", "jpeg", "png"],
          maxFiles: 4,
        },
      },
    });
  }

  if (starterSetup.sendIdentityConfirmation && principalPersonId) {
    requestInserts.push({
      tenant_id: args.tenantId,
      matter_id: matterId,
      request_group_id: requestGroupId,
      person_id: principalPersonId,
      stage_key: activeStage.key,
      kind: "clarification",
      title: "Confirm your legal name and case details",
      description: "Review the principal applicant identity details and confirm the spelling, status, and family scope are correct.",
      priority: "normal",
      blocking: false,
      status: "requested",
      due_at: plusDays(4),
      metadata: {
        surfaceType: "info",
        infoRequest: {
          body: "Review the legal name spelling, family scope, and case facts currently shown in your workspace, then acknowledge that they are correct or ready for consultant follow-up.",
          acknowledgementLabel: "I confirm these details",
          acknowledgeRequired: true,
        },
      },
    });
  }

  if (starterSetup.offerBookingCall && principalPersonId) {
    requestInserts.push({
      tenant_id: args.tenantId,
      matter_id: matterId,
      request_group_id: requestGroupId,
      person_id: principalPersonId,
      stage_key: activeStage.key,
      kind: "booking",
      title: "Book a consultant review call",
      description: "Reserve time with your consultant to review the case, next steps, and any missing evidence.",
      priority: "normal",
      blocking: false,
      status: "requested",
      due_at: plusDays(6),
      metadata: {
        booking: {
          provider: starterSetup.booking?.provider ?? "custom",
          embedUrl: readString(starterSetup.booking?.embedUrl),
          eventTypeId: readString(starterSetup.booking?.eventTypeId),
          hostName: readString(starterSetup.booking?.hostName) ?? args.ownerName ?? "Case team",
          helperText: readString(starterSetup.booking?.helperText)
            ?? "Use the live calendar to reserve a review call, then confirm the booking back in the workspace.",
        },
      },
    });
  }

  const requestInsert = requestInserts.length > 0
    ? await args.db
        .from("immigration_requests")
        .insert(requestInserts)
        .select("id, title, document_class, kind, person_id, metadata")
    : { data: [], error: null };

  if (requestInsert.error) {
    throw new Error(requestInsert.error.message || "Failed to seed immigration requests");
  }

  const documentSeeds = (requestInsert.data ?? [])
    .filter((entry) => readString(entry.document_class))
    .map((entry) => {
      const requirement = asRecord(asRecord(entry.metadata)?.documentRequirement);
      return {
        tenant_id: args.tenantId,
        matter_id: matterId,
        person_id: readString(entry.person_id),
        request_id: String(entry.id),
        stage_key: activeStage.key,
        classification: readString(entry.document_class) ?? "supporting_document",
        label: readString(requirement?.label) ?? String(entry.title),
        upload_status: "expected",
        scan_status: "pending",
        verification_status: "unverified",
        review_status: "pending",
      };
    });

  if (documentSeeds.length > 0) {
    await args.db.from("immigration_documents").insert(documentSeeds);
  }

  const bookingRequest = (requestInsert.data ?? []).find((entry) => entry.kind === "booking");
  if (bookingRequest && principalPersonId) {
    await args.db.from("immigration_appointments").insert({
      tenant_id: args.tenantId,
      matter_id: matterId,
      person_id: principalPersonId,
      request_id: bookingRequest.id,
      appointment_type: "consultant_call",
      title: "Consultant review call",
      status: "pending",
      scheduled_at: null,
      location_label: "Virtual",
      booking_url: readString(starterSetup.booking?.bookingUrl) ?? readString(starterSetup.booking?.embedUrl),
      metadata: {
        provider: starterSetup.booking?.provider ?? "custom",
      },
    });
  }

  const initialConsultantNote = starterSetup.initialConsultantNote
    ?? `We’ve opened your case and activated the first ${activeStage.label.toLowerCase()} tasks for your matter.`;

  await args.db.from("immigration_activity_events").insert([
    {
      tenant_id: args.tenantId,
      portal_id: args.portalId,
      matter_id: matterId,
      person_id: principalPersonId,
      event_type: "consultant_note",
      summary: initialConsultantNote,
      actor_type: "consultant",
      payload_json: {
        pinned: true,
      },
    },
    {
      tenant_id: args.tenantId,
      portal_id: args.portalId,
      matter_id: matterId,
      event_type: "stage_entered",
      summary: `${activeStage.label} is now active.`,
      actor_type: "system",
      payload_json: {
        stageKey: activeStage.key,
      },
    },
  ]);

  await insertImmigrationOperatorNote({
    db: args.db,
    tenantId: args.tenantId,
    portalId: args.portalId,
    matterId,
    body: initialConsultantNote,
    actorType: "consultant",
    actorLabel: args.ownerName ?? "Consultant",
    pinned: true,
  });

  await args.db.from("immigration_widget_ledger_entries").insert(
    WIDGET_LAYOUT.map((widget) => ({
      tenant_id: args.tenantId,
      matter_id: matterId,
      stage_key: widget.stageKey,
      widget_type: widget.type,
      widget_key: widget.key,
      placement: "canvas",
      visibility_scope: "portal",
      status: "active",
      priority: widget.order,
      policy_profile: widget.type === "document_list" ? "immigration_sensitive_identity" : "immigration_case_general",
      ai_profile: widget.type === "document_list" ? "immigration_document_intake" : "immigration_workspace_default",
      capability_binding: widget.type,
      summary: widget.summary,
      drill_target: widget.key,
      metadata: {
        columnSpan: widget.span,
      },
    })),
  );

  return matterId;
}

async function readDescriptor(args: {
  db: QueryableDb;
  portalId: string;
}) {
  const publishedRuntimeResult = await args.db
    .from("engagements")
    .select("id, tenant_id, name, client_id, owner_id, published_runtime_json")
    .eq("id", args.portalId)
    .maybeSingle();

  const errorMessage = publishedRuntimeResult.error?.message ?? "";
  const fallbackResult = errorMessage.includes("published_runtime_json") && errorMessage.includes("does not exist")
    ? await args.db
        .from("engagements")
        .select("id, tenant_id, name, client_id, owner_id, portal_state")
        .eq("id", args.portalId)
        .maybeSingle()
    : null;

  const portal = fallbackResult?.data ?? publishedRuntimeResult.data;
  const error = fallbackResult?.error ?? publishedRuntimeResult.error;

  if (error) {
    throw new Error(error.message || "Failed to load immigration portal descriptor");
  }

  if (!portal) {
    return null;
  }

  return {
    portal,
    descriptor: parseImmigrationWorkspacePublishedDescriptor(readImmigrationDescriptorSnapshot(portal)),
  };
}

export async function ensureImmigrationWorkspaceSeedForPortal(args: {
  db: QueryableDb;
  portalId: string;
}) {
  const descriptorResult = await readDescriptor(args);
  if (!descriptorResult?.descriptor) {
    return null;
  }

  const { portal, descriptor } = descriptorResult;
  const [{ data: client }, { data: owner }] = await Promise.all([
    portal.client_id
      ? args.db
          .from("clients")
          .select("id, name")
          .eq("id", portal.client_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    portal.owner_id
      ? args.db
          .from("profiles")
          .select("full_name")
          .eq("id", portal.owner_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);

  const matterId = await seedImmigrationWorkspaceForPortal({
    db: args.db,
    tenantId: String(portal.tenant_id),
    portalId: String(portal.id),
    portalName: String(portal.name),
    clientName: readString(client?.name) ?? descriptor.portalSummary.clientName,
    claimEmail: descriptor.claimEmail,
    ownerUserId: readString(portal.owner_id),
    ownerName: readString(owner?.full_name) ?? descriptor.portalSummary.ownerName,
  });

  return {
    matterId,
    descriptor,
  };
}

function normalizeQuestionnaireTemplate(value: unknown): ImmigrationWorkspaceQuestionnaireTemplate | null {
  const record = asRecord(value);
  const id = readString(record.id);
  const title = readString(record.title);
  if (!id || !title || !Array.isArray(record.questions)) {
    return null;
  }

  const questions = record.questions
    .map((question) => {
      const questionRecord = asRecord(question);
      const questionId = readString(questionRecord.id);
      const label = readString(questionRecord.label);
      const type = readString(questionRecord.type);
      if (!questionId || !label || (type !== "text" && type !== "textarea" && type !== "date" && type !== "single_select")) {
        return null;
      }

      return {
        id: questionId,
        label,
        type,
        required: Boolean(questionRecord.required),
        helpText: readString(questionRecord.helpText),
        canonicalPath: readString(questionRecord.canonicalPath),
        metadata: asRecord(questionRecord.metadata),
        options: Array.isArray(questionRecord.options)
          ? questionRecord.options
              .map((option) => {
                const optionRecord = asRecord(option);
                const optionId = readString(optionRecord.id);
                const optionLabel = readString(optionRecord.label);
                return optionId && optionLabel
                  ? { id: optionId, label: optionLabel }
                  : null;
              })
              .filter((option): option is { id: string; label: string } => Boolean(option))
          : [],
      };
    })
    .filter(Boolean) as ImmigrationWorkspaceQuestionnaireTemplate["questions"];

  return {
    id,
    title,
    description: readString(record.description),
    questions,
  };
}

function isMissingRelationError(message: string | null | undefined) {
  return typeof message === "string" && (
    message.includes("does not exist")
    || message.includes("schema cache")
  );
}

function compareIsoDatesDesc(left: string | null | undefined, right: string | null | undefined) {
  if (!left && !right) return 0;
  if (!left) return 1;
  if (!right) return -1;
  return right.localeCompare(left);
}

function normalizeOptionToken(value: string) {
  return value.trim().toLowerCase();
}

function buildStableJsonValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((entry) => buildStableJsonValue(entry));
  }

  if (value && typeof value === "object") {
    return Object.keys(value as JsonRecord)
      .sort()
      .reduce<JsonRecord>((accumulator, key) => {
        accumulator[key] = buildStableJsonValue((value as JsonRecord)[key]);
        return accumulator;
      }, {});
  }

  return value;
}

function stringifyStableJson(value: unknown) {
  return JSON.stringify(buildStableJsonValue(value));
}

function formatQuestionPrefillValue(args: {
  question: ImmigrationWorkspaceQuestionnaireTemplate["questions"][number];
  rawValue: unknown;
}) {
  if (typeof args.rawValue !== "string") {
    return {
      inputValue: null,
      displayValue: null,
    };
  }

  const trimmedValue = args.rawValue.trim();
  if (!trimmedValue) {
    return {
      inputValue: null,
      displayValue: null,
    };
  }

  if (args.question.type === "single_select") {
    const options = args.question.options ?? [];
    const normalizedValue = normalizeOptionToken(trimmedValue);
    const matchedOption = options.find((option) => (
      normalizeOptionToken(option.id) === normalizedValue
      || normalizeOptionToken(option.label) === normalizedValue
    )) ?? null;

    return matchedOption
      ? {
          inputValue: matchedOption.id,
          displayValue: matchedOption.label,
        }
      : {
          inputValue: null,
          displayValue: trimmedValue,
        };
  }

  if (args.question.type === "date") {
    const matchedDate = trimmedValue.match(/^(\d{4}-\d{2}-\d{2})/);
    return {
      inputValue: matchedDate?.[1] ?? null,
      displayValue: matchedDate?.[1] ?? trimmedValue,
    };
  }

  return {
    inputValue: trimmedValue,
    displayValue: trimmedValue,
  };
}

function buildPrefillSourceLabel(record: {
  metadata: JsonRecord;
  sourceKind: string;
}) {
  return readString(record.metadata.documentLabel)
    ?? readString(record.metadata.sourceDocumentName)
    ?? (record.sourceKind === "questionnaire_submission"
      ? "your previous answers"
      : record.sourceKind === "consultant_override"
        ? "your case team"
        : record.sourceKind === "system_backfill"
          ? "your case file"
          : "an uploaded document");
}

function buildQuestionConflictOptions(args: {
  question: ImmigrationWorkspaceQuestionnaireTemplate["questions"][number];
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
    const value = formatQuestionPrefillValue({
      question: args.question,
      rawValue: representative?.answer,
    });
    const sourceLabels = [...new Set(
      records
        .map((record) => buildPrefillSourceLabel(record))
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
    };
  });
}

function buildQuestionPrefillState(args: {
  question: ImmigrationWorkspaceQuestionnaireTemplate["questions"][number];
  resolvedAnswer: Awaited<ReturnType<typeof loadImmigrationCanonicalAnswerState>>["resolved"][number] | null | undefined;
}) {
  const canonicalPath = readString(args.question.canonicalPath) ?? readString(asRecord(args.question.metadata)?.canonicalPath);
  if (!canonicalPath || !args.resolvedAnswer) {
    return null;
  }

  const value = formatQuestionPrefillValue({
    question: args.question,
    rawValue: args.resolvedAnswer.answer,
  });
  const sourceLabel = buildPrefillSourceLabel(args.resolvedAnswer);

  const renderState = args.resolvedAnswer.confirmationState === "confirmed_by_client"
    || args.resolvedAnswer.confirmationState === "confirmed_by_rcic"
    ? "confirmed"
    : "suggested";

  return {
    renderState,
    canonicalPath,
    inputValue: value.inputValue,
    displayValue: value.displayValue,
    sourceKind: args.resolvedAnswer.sourceKind,
    confirmationState: args.resolvedAnswer.confirmationState,
    sourceSubmissionId: args.resolvedAnswer.sourceSubmissionId,
    sourceDocumentId: args.resolvedAnswer.sourceDocumentId,
    sourceLabel,
    extractedConfidence: args.resolvedAnswer.extractedConfidence,
    hasConflict: args.resolvedAnswer.hasConflict,
    conflictOptions: args.resolvedAnswer.hasConflict
      ? buildQuestionConflictOptions({
          question: args.question,
          supportingAnswers: args.resolvedAnswer.supportingAnswers,
        })
      : [],
  } satisfies NonNullable<ImmigrationWorkspaceQuestionnaireTemplate["questions"][number]["smartIntakePrefill"]>;
}

function summarizeQuestionPrefills(
  questions: readonly ImmigrationWorkspaceQuestionnaireTemplate["questions"][number][],
) {
  return questions.reduce((summary, question) => {
    const prefill = question.smartIntakePrefill;
    if (prefill?.hasConflict) {
      summary.conflictCount += 1;
      return summary;
    }

    if (!prefill || prefill.renderState === "unanswered") {
      summary.unansweredCount += 1;
      return summary;
    }

    if (prefill.renderState === "suggested") {
      summary.suggestedCount += 1;
      return summary;
    }

    summary.confirmedCount += 1;
    return summary;
  }, {
    unansweredCount: 0,
    suggestedCount: 0,
    confirmedCount: 0,
    conflictCount: 0,
  });
}

function formatDocumentReviewValue(value: unknown): string | null {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  if (Array.isArray(value)) {
    const entries = value
      .map((entry) => formatDocumentReviewValue(entry))
      .filter((entry): entry is string => Boolean(entry));
    return entries.length > 0 ? entries.join(", ") : null;
  }

  if (value && typeof value === "object") {
    const normalized = JSON.stringify(value);
    return normalized && normalized !== "{}" ? normalized : null;
  }

  return null;
}

function buildDocumentCanonicalPreview(args: {
  documentId: string;
  documentLabel: string;
  documentClassification: string;
  fileName?: string | null;
  derivedFields: unknown;
}): NonNullable<ImmigrationWorkspaceDocumentSummary["canonicalAnswerPreview"]> {
  const preview: Array<NonNullable<ImmigrationWorkspaceDocumentSummary["canonicalAnswerPreview"]>[number]> = [];
  for (const write of buildDocumentCanonicalAnswerWrites({
    documentId: args.documentId,
    documentLabel: args.documentLabel,
    documentClassification: args.documentClassification,
    fileName: args.fileName,
    derivedFields: args.derivedFields,
  })) {
    const displayValue = formatDocumentReviewValue(write.answerJson);
    if (!displayValue) {
      continue;
    }

    preview.push({
      canonicalPath: write.canonicalPath,
      displayValue,
      extractedConfidence: write.extractedConfidence ?? null,
      confirmationState: write.confirmationState,
      editedByConsultant: Boolean(write.metadata?.consultantEdited),
    });
  }

  return preview.sort((left, right) => left.canonicalPath.localeCompare(right.canonicalPath));
}

function readQuestionnaireSmartIntakeContract(value: unknown) {
  const record = asRecord(value);
  const metadata = asRecord(record.metadata);
  const smartIntake = asRecord(metadata.smartIntake);
  const normalized = normalizeQuestionnaireTemplate(value);
  const canonicalQuestions = normalized?.questions
    .map((question) => {
      const canonicalPath = readString(question.canonicalPath) ?? readString(asRecord(question.metadata)?.canonicalPath);
      if (!canonicalPath || canonicalPath.startsWith("supplemental.")) {
        return null;
      }

      return {
        id: question.id,
        label: question.label,
        type: question.type,
        canonicalPath,
      };
    })
    .filter((question): question is {
      id: string;
      label: string;
      type: ImmigrationWorkspaceQuestionnaireTemplate["questions"][number]["type"];
      canonicalPath: string;
    } => Boolean(question)) ?? [];

  return {
    compilerVersion: readString(smartIntake.compilerVersion),
    fieldCatalogVersion: readString(smartIntake.fieldCatalogVersion),
    formTemplateVersionIds: readStringArray(smartIntake.formTemplateVersionIds),
    canonicalPaths: readStringArray(smartIntake.canonicalPaths),
    canonicalQuestions,
  };
}

function isDoneRequestStatus(status: ImmigrationWorkspaceRequestStatus) {
  return status === "done";
}

function buildRequirementSummaries(args: {
  groups: readonly RequestGroupRow[];
  requests: readonly ImmigrationWorkspaceRequestSummary[];
}): ImmigrationWorkspaceRequirementSummary[] {
  return args.groups.map((group) => {
    const requests = args.requests.filter((request) => request.requestGroupId === group.id);
    return {
      id: group.id,
      title: group.title,
      description: readString(group.description),
      stageKey: group.stage_key,
      status: group.status,
      requestIds: requests.map((request) => request.id),
      personIds: [...new Set(requests.map((request) => request.personId).filter((personId): personId is string => Boolean(personId)))],
      completion: {
        totalCount: requests.length,
        doneCount: requests.filter((request) => isDoneRequestStatus(request.status)).length,
        openCount: requests.filter((request) => !isDoneRequestStatus(request.status)).length,
        blockingCount: requests.filter((request) => request.blocking && !isDoneRequestStatus(request.status)).length,
      },
    };
  });
}

function buildFallbackRequestGroups(
  requests: readonly ImmigrationWorkspaceRequestSummary[],
): RequestGroupRow[] {
  const grouped = new Map<string, RequestGroupRow>();

  for (const request of requests) {
    const id = `stage:${request.stageKey}`;
    if (!grouped.has(id)) {
      grouped.set(id, {
        id,
        stage_key: request.stageKey,
        title: `${request.stageKey.replace(/_/g, " ").replace(/\b\w/g, (character) => character.toUpperCase())} requirements`,
        description: "Requests grouped by the current matter stage.",
        status: "open",
      });
    }
  }

  return [...grouped.values()];
}

async function loadImmigrationOperatorNotes(args: {
  db: QueryableDb;
  matterId: string;
  tenantId: string;
  portalId: string;
  fallbackActivity: readonly ActivityRow[];
}) : Promise<ImmigrationWorkspaceNoteSummary[]> {
  const result = await args.db
    .from("immigration_operator_notes")
    .select("id, note_body, body, actor_label, actor_type, created_at, metadata")
    .eq("matter_id", args.matterId)
    .order("created_at", { ascending: false });

  const errorMessage = result.error?.message ?? "";
  if (!result.error) {
    return ((result.data ?? []) as OperatorNoteRow[])
      .map((note) => {
        const body = readString(note.note_body) ?? readString(note.body);
        if (!body) {
          return null;
        }

        return {
          id: String(note.id),
          body,
          actorType: readString(note.actor_type) ?? "consultant",
          authorLabel: readString(note.actor_label),
          createdAt: readString(note.created_at) ?? new Date().toISOString(),
          pinned: Boolean(asRecord(note.metadata).pinned),
        } satisfies ImmigrationWorkspaceNoteSummary;
      })
      .filter((note): note is ImmigrationWorkspaceNoteSummary => Boolean(note));
  }

  if (!isMissingRelationError(errorMessage)) {
    console.warn("[immigration workspace] operator note read failed:", errorMessage);
  }

  return args.fallbackActivity
    .filter((entry) => entry.event_type === "consultant_note")
    .map((entry) => ({
      id: String(entry.id),
      body: entry.summary,
      actorType: entry.actor_type,
      authorLabel: entry.actor_type === "consultant" ? "Consultant" : null,
      createdAt: readString(entry.created_at) ?? new Date().toISOString(),
      pinned: Boolean(asRecord(entry.payload_json).pinned),
    }));
}

function normalizeImmigrationInstantiationSummary(
  row: InstantiationRow | null | undefined,
): ImmigrationCaseInstantiationSummary | null {
  if (!row) {
    return null;
  }

  const record = asRecord(row.public_contract_json);
  const blueprintId = readString(record.blueprintId) ?? readString(row.blueprint_id);
  const blueprintSlug = readString(record.blueprintSlug);
  const blueprintTitle = readString(record.blueprintTitle);
  const caseKernel = asRecord(record.caseKernel);
  const stagePolicy = asRecord(record.stagePolicy);
  const obligationPolicy = asRecord(record.obligationPolicy);
  const experiencePolicy = asRecord(record.experiencePolicy);

  if (!blueprintId || !blueprintSlug || !blueprintTitle || Object.keys(caseKernel).length === 0) {
    return null;
  }

  return {
    instantiationId: String(row.id),
    blueprintId,
    blueprintSlug,
    blueprintTitle,
    blueprintVersion: Number(record.blueprintVersion ?? row.blueprint_version ?? 1) || 1,
    instantiatedAt: readString(record.instantiatedAt) ?? readString(row.created_at) ?? new Date().toISOString(),
    caseKernel: caseKernel as ImmigrationCaseInstantiationSummary["caseKernel"],
    stagePolicy: stagePolicy as ImmigrationCaseInstantiationSummary["stagePolicy"],
    obligationPolicy: obligationPolicy as ImmigrationCaseInstantiationSummary["obligationPolicy"],
    experiencePolicy: experiencePolicy as ImmigrationCaseInstantiationSummary["experiencePolicy"],
  };
}

function buildChecklistProgress(args: {
  personId: string;
  requests: readonly RequestRow[];
  documents: readonly DocumentRow[];
}) {
  const personRequests = args.requests.filter((request) => request.person_id === args.personId);
  const personDocuments = args.documents.filter((document) => document.person_id === args.personId);
  const requiredDocumentCount = personRequests.filter((request) => normalizeRequestSurfaceType(request) === "documents").length;
  return {
    uploadedCount: personDocuments.filter((document) => document.upload_status === "uploaded").length,
    requiredCount: Math.max(personDocuments.length, requiredDocumentCount, 1),
    openRequestCount: personRequests.filter((request) => request.status !== "done").length,
  };
}

function buildDrillTarget(args: {
  id: string;
  layer: 1 | 2 | 3;
  kind: string;
  title: string;
  subtitle?: string | null;
  summary?: string | null;
  stats?: ImmigrationWorkspaceDrillTarget["stats"];
  rows?: ImmigrationWorkspaceDrillTarget["rows"];
  children?: ImmigrationWorkspaceDrillTarget["children"];
}): ImmigrationWorkspaceDrillTarget {
  return {
    id: args.id,
    layer: args.layer,
    kind: args.kind,
    title: args.title,
    subtitle: args.subtitle ?? null,
    summary: args.summary ?? null,
    stats: args.stats ?? [],
    rows: args.rows ?? [],
    children: args.children ?? [],
  };
}

export async function loadImmigrationWorkspacePublicSnapshot(args: {
  db: QueryableDb;
  portalId: string;
}) : Promise<ImmigrationWorkspacePublicSnapshot | null> {
  const ensured = await ensureImmigrationWorkspaceSeedForPortal(args);
  if (!ensured?.descriptor) {
    return null;
  }

  const { descriptor } = ensured;

  const { data: matter, error: matterError } = await args.db
    .from("immigration_matters")
    .select("id, tenant_id, portal_id, display_name, client_name, matter_type, pathway, stream, file_number, jurisdiction, current_macro_stage_key, current_stage_key, risk_status, verification_status, deadline_at, summary, metadata, updated_at")
    .eq("portal_id", args.portalId)
    .maybeSingle();

  if (matterError) {
    throw new Error(matterError.message || "Failed to load immigration matter");
  }
  if (!matter) return null;

  const matterId = String(matter.id);
  const [peopleResult, stageResult, requestGroupResult, requestResult, documentResult, appointmentResult, reviewTaskResult, activityResult, widgetResult, instantiationResult, renderRunResult, renderOutputResult] = await Promise.all([
    args.db.from("immigration_people").select("id, role_key, display_name, email, relationship_label, citizenship, residence_country, accompanying, is_primary_contact").eq("matter_id", matterId).order("is_primary_contact", { ascending: false }).order("display_name", { ascending: true }),
    args.db.from("immigration_stage_states").select("id, macro_stage_key, stage_key, stage_label, sort_order, status, entered_at, target_date, completion_summary").eq("matter_id", matterId).order("sort_order", { ascending: true }),
    args.db.from("immigration_request_groups").select("id, stage_key, title, description, status").eq("matter_id", matterId).order("id", { ascending: true }),
    args.db.from("immigration_requests").select("id, request_group_id, person_id, stage_key, kind, title, description, priority, blocking, status, document_class, questionnaire_template_json, due_at, metadata").eq("matter_id", matterId).order("id", { ascending: true }),
    args.db.from("immigration_documents").select("id, person_id, request_id, label, classification, upload_status, review_status, verification_status, processing_outcome, file_name, storage_path, expires_at, confidence, metadata, derived_fields, updated_at").eq("matter_id", matterId).order("classification", { ascending: true }).order("label", { ascending: true }),
    args.db.from("immigration_appointments").select("id, request_id, title, appointment_type, status, scheduled_at, location_label, booking_url").eq("matter_id", matterId).order("scheduled_at", { ascending: true }),
    args.db.from("immigration_review_tasks").select("id, title, summary, priority, status, request_id, document_id").eq("matter_id", matterId).order("id", { ascending: false }),
    args.db.from("immigration_activity_events").select("id, event_type, summary, actor_type, actor_id, payload_json, created_at").eq("matter_id", matterId).order("created_at", { ascending: false }).limit(20),
    args.db.from("immigration_widget_ledger_entries").select("id, stage_key, widget_type, widget_key, placement, visibility_scope, status, priority, summary, drill_target, metadata").eq("matter_id", matterId).order("priority", { ascending: true }),
    args.db.from("immigration_case_instantiations").select("id, blueprint_id, blueprint_version, public_contract_json, created_at").eq("portal_id", args.portalId).maybeSingle(),
    args.db.from("immigration_form_render_runs").select("id, request_id, request_group_id, profile_version_id, intake_template_id, run_kind, status, form_template_version_ids, warning_count, queued_at, completed_at").eq("matter_id", matterId).order("queued_at", { ascending: false }),
    args.db.from("immigration_form_render_outputs").select("id, render_run_id, form_template_version_id, output_type, label, storage_path, file_name, content_type, output_json").eq("matter_id", matterId),
  ]);

  if (peopleResult.error || stageResult.error || requestGroupResult.error || requestResult.error || documentResult.error || appointmentResult.error || reviewTaskResult.error || activityResult.error || widgetResult.error || instantiationResult.error) {
    throw new Error(
      peopleResult.error?.message
      || stageResult.error?.message
      || requestGroupResult.error?.message
      || requestResult.error?.message
      || documentResult.error?.message
      || appointmentResult.error?.message
      || reviewTaskResult.error?.message
      || activityResult.error?.message
      || widgetResult.error?.message
      || instantiationResult.error?.message
      || "Failed to load immigration workspace data",
    );
  }

  const rawRequestRows = (requestResult.data ?? []) as RequestRow[];
  const documentRows = (documentResult.data ?? []) as DocumentRow[];
  const peopleRows = (peopleResult.data ?? []) as PersonRow[];
  const stageRows = (stageResult.data ?? []) as StageStateRow[];
  const requestGroupRows = (requestGroupResult.data ?? []) as RequestGroupRow[];
  const appointmentRows = (appointmentResult.data ?? []) as AppointmentRow[];
  const reviewTaskRows = (reviewTaskResult.data ?? []) as ReviewTaskRow[];
  const activityRows = (activityResult.data ?? []) as ActivityRow[];
  const widgetRows = (widgetResult.data ?? []) as WidgetLedgerRow[];
  const instantiation = normalizeImmigrationInstantiationSummary((instantiationResult.data ?? null) as InstantiationRow | null);
  const renderRunRows = renderRunResult.error
    ? (isMissingRelationError(renderRunResult.error.message) ? [] : (() => {
        throw new Error(renderRunResult.error.message || "Failed to load immigration form render runs");
      })())
    : ((renderRunResult.data ?? []) as FormRenderRunRow[]);
  const renderOutputRows = renderOutputResult.error
    ? (isMissingRelationError(renderOutputResult.error.message) ? [] : (() => {
        throw new Error(renderOutputResult.error.message || "Failed to load immigration form render outputs");
      })())
    : ((renderOutputResult.data ?? []) as FormRenderOutputRow[]);

  const workflowRequestRows = rawRequestRows.filter((request) => request.kind !== "booking");
  const bookingRequestRows = rawRequestRows.filter((request) => request.kind === "booking");
  const bookingRequestMetadataById = new Map(
    bookingRequestRows.map((request) => [String(request.id), request.metadata ?? null]),
  );

  const people: ImmigrationWorkspacePersonSummary[] = peopleRows.map((person) => ({
    id: String(person.id),
    roleKey: person.role_key,
    displayName: person.display_name,
    relationshipLabel: readString(person.relationship_label),
    email: readString(person.email),
    citizenship: readString(person.citizenship),
    residenceCountry: readString(person.residence_country),
    accompanying: Boolean(person.accompanying),
    checklistProgress: buildChecklistProgress({
      personId: String(person.id),
      requests: workflowRequestRows,
      documents: documentRows,
    }),
  }));

  const peopleById = new Map(people.map((person) => [person.id, person]));
  const questionnaireCanonicalPaths = workflowRequestRows.flatMap((request) => {
    const questionnaireTemplate = normalizeQuestionnaireTemplate(request.questionnaire_template_json);
    return questionnaireTemplate?.questions
      .map((question) => readString(question.canonicalPath) ?? readString(asRecord(question.metadata)?.canonicalPath))
      .filter((canonicalPath): canonicalPath is string => Boolean(canonicalPath && !canonicalPath.startsWith("supplemental.")))
      ?? [];
  });
  const canonicalAnswerState = questionnaireCanonicalPaths.length > 0
    ? await (async () => {
        try {
          return await loadImmigrationCanonicalAnswerState({
            db: args.db,
            matterId,
            canonicalPaths: questionnaireCanonicalPaths,
          });
        } catch (error) {
          if (error instanceof Error && isMissingRelationError(error.message)) {
            return {
              records: [],
              resolved: [],
              conflicts: [],
            };
          }
          throw error;
        }
      })()
    : {
        records: [],
        resolved: [],
        conflicts: [],
      };
  const scopedCanonicalAnswerStateCache = new Map<string, typeof canonicalAnswerState>();
  const getScopedCanonicalAnswerState = (personId: string | null) => {
    const cacheKey = personId ?? "__matter__";
    const cached = scopedCanonicalAnswerStateCache.get(cacheKey);
    if (cached) {
      return cached;
    }

    const scopedState = scopeImmigrationCanonicalAnswerState({
      state: canonicalAnswerState,
      personId,
    });
    scopedCanonicalAnswerStateCache.set(cacheKey, scopedState);
    return scopedState;
  };

  const requests: ImmigrationWorkspaceRequestSummary[] = workflowRequestRows.map((request) => {
    const requestPersonId = readString(request.person_id);
    const resolvedCanonicalAnswerByPath = new Map(
      getScopedCanonicalAnswerState(requestPersonId).resolved.map((answer) => [answer.canonicalPath, answer]),
    );
    const smartIntake = readSmartIntakeMetadata(request.metadata);
    const questionnaireTemplate = normalizeQuestionnaireTemplate(request.questionnaire_template_json);
    const filteredQuestionnaireTemplate = questionnaireTemplate && (smartIntake?.activeQuestionIds?.length ?? 0) > 0
      ? {
          ...questionnaireTemplate,
          questions: questionnaireTemplate.questions.filter((question) => smartIntake?.activeQuestionIds?.includes(question.id)),
        }
      : questionnaireTemplate;
    const hydratedQuestionnaireTemplate = filteredQuestionnaireTemplate
      ? {
          ...filteredQuestionnaireTemplate,
          questions: filteredQuestionnaireTemplate.questions.map((question) => {
            const canonicalPath = readString(question.canonicalPath) ?? readString(asRecord(question.metadata)?.canonicalPath);
            const smartIntakePrefill = canonicalPath && !canonicalPath.startsWith("supplemental.")
              ? buildQuestionPrefillState({
                  question,
                  resolvedAnswer: resolvedCanonicalAnswerByPath.get(canonicalPath),
                })
              : null;

            return {
              ...question,
              smartIntakePrefill,
            };
          }),
        }
      : null;
    const prefillSummary = hydratedQuestionnaireTemplate
      ? summarizeQuestionPrefills(hydratedQuestionnaireTemplate.questions)
      : null;
    return {
      id: String(request.id),
      requestGroupId: readString(request.request_group_id),
      personId: requestPersonId,
      stageKey: request.stage_key,
      kind: request.kind,
      surfaceType: normalizeRequestSurfaceType(request),
      title: request.title,
      description: readString(request.description),
      priority: request.priority,
      blocking: Boolean(request.blocking),
      status: request.status,
      dueAt: readString(request.due_at),
      questionnaireTemplate: hydratedQuestionnaireTemplate,
      documentClass: readString(request.document_class),
      infoRequest: normalizeInfoRequestSummary(request.metadata),
      documentRequirement: normalizeDocumentRequirementSummary(request.metadata),
      smartIntake: smartIntake?.isSmartIntake
        ? {
            status: deriveSmartIntakeStatus({
              requestStatus: request.status,
              metadata: request.metadata,
            }),
            formGenerationStatus: deriveSmartIntakeFormGenerationStatus({
              metadata: request.metadata,
            }),
            templateId: smartIntake.templateId ?? null,
            templateSlug: smartIntake.templateSlug ?? null,
            formTemplateVersionIds: smartIntake.formTemplateVersionIds ?? [],
            questionCount: smartIntake.questionCount ?? 0,
            latestSubmissionId: smartIntake.latestSubmissionId ?? null,
            latestSubmissionLanguage: smartIntake.latestSubmissionLanguage ?? null,
            latestSubmittedAt: smartIntake.latestSubmittedAt ?? null,
            flaggedCount: smartIntake.flaggedCount ?? 0,
            approvedCount: smartIntake.approvedCount ?? 0,
            prefillSummary: prefillSummary ?? undefined,
            currentGenerationRunId: smartIntake.currentGenerationRunId ?? null,
            latestGenerationRunId: smartIntake.latestGenerationRunId ?? null,
            latestGenerationWarningCount: smartIntake.latestGenerationWarningCount ?? 0,
          }
        : null,
    };
  });

  const effectiveRequestGroups = (requestGroupRows.length > 0 ? requestGroupRows : buildFallbackRequestGroups(requests))
    .filter((group) => requests.some((request) => request.requestGroupId === group.id || (!request.requestGroupId && group.id === `stage:${request.stageKey}`)))
    .sort((left, right) => immigrationStageSortOrder(left.stage_key) - immigrationStageSortOrder(right.stage_key));
  const requestGroups = buildRequirementSummaries({
    groups: effectiveRequestGroups,
    requests: requests.map((request) => (
      request.requestGroupId
        ? request
        : {
            ...request,
            requestGroupId: `stage:${request.stageKey}`,
          }
    )),
  });
  const requestById = new Map(
    requests.map((request) => [request.id, request]),
  );

  const uploadedDocuments: ImmigrationWorkspaceDocumentSummary[] = documentRows
    .filter(isPublishedDocumentRow)
    .map((document) => {
      const personId = readString(document.person_id);
      const requestId = readString(document.request_id);
      const canonicalAnswerPreview = buildDocumentCanonicalPreview({
        documentId: String(document.id),
        documentLabel: document.label,
        documentClassification: document.classification,
        fileName: readString(document.file_name),
        derivedFields: document.derived_fields,
      });

      return {
        id: String(document.id),
        personId,
        requestId,
        personLabel: personId ? peopleById.get(personId)?.displayName ?? null : null,
        requestTitle: requestId ? requestById.get(requestId)?.title ?? null : null,
        label: document.label,
        classification: document.classification,
        uploadStatus: document.upload_status,
        reviewStatus: document.review_status,
        verificationStatus: document.verification_status,
        processingOutcome: document.processing_outcome ?? null,
        fileName: readString(document.file_name),
        storagePath: readString(document.storage_path),
        expiresAt: readString(document.expires_at),
        confidence: typeof document.confidence === "number" ? document.confidence : null,
        uploadedVia: readString(asRecord(document.metadata)?.uploadedVia),
        updatedAt: readString(document.updated_at),
        extractedFieldCount: canonicalAnswerPreview.length,
        canonicalAnswerPreview,
      };
    });

  const generatedPreviewDocuments = buildGeneratedPreviewDocumentSummaries({
    renderRuns: renderRunRows,
    renderOutputs: renderOutputRows,
    requestById,
    peopleById,
  });

  const documents: ImmigrationWorkspaceDocumentSummary[] = [
    ...uploadedDocuments,
    ...generatedPreviewDocuments,
  ];

  const appointments: ImmigrationWorkspaceAppointmentSummary[] = appointmentRows.map((appointment) => {
    const requestId = readString(appointment.request_id);
    const bookingUrl = readString(appointment.booking_url);

    return {
      id: String(appointment.id),
      requestId,
      title: appointment.title,
      appointmentType: appointment.appointment_type,
      status: appointment.status,
      scheduledAt: readString(appointment.scheduled_at),
      locationLabel: readString(appointment.location_label),
      bookingUrl,
      bookingConfig: normalizeAppointmentBookingConfig({
        requestMetadata: requestId ? bookingRequestMetadataById.get(requestId) ?? null : null,
        bookingUrl,
      }),
    };
  });

  const reviewTasks: ImmigrationWorkspaceReviewTaskSummary[] = reviewTaskRows.map((task) => ({
    id: String(task.id),
    title: task.title,
    summary: task.summary,
    priority: task.priority,
    status: task.status,
    requestId: readString(task.request_id),
    documentId: readString(task.document_id),
  }));

  const activity: ImmigrationWorkspaceActivitySummary[] = activityRows.map((event) => ({
    id: String(event.id),
    eventType: event.event_type,
    summary: event.summary,
    actorType: event.actor_type,
    createdAt: readString(event.created_at) ?? descriptor.publishedAt ?? new Date().toISOString(),
  }));

  const notes = await loadImmigrationOperatorNotes({
    db: args.db,
    matterId,
    tenantId: String(matter.tenant_id),
    portalId: args.portalId,
    fallbackActivity: activityRows,
  });

  const currentStage = stageRows.find((stage) => stage.status === "active") ?? stageRows[0] ?? null;
  const completedStageCount = stageRows.filter((stage) => stage.status === "complete").length;
  const openRequestCount = requests.filter((request) => !isDoneRequestStatus(request.status)).length;
  const publishedDocumentSummary = summarizePublishedDocuments(documents);
  const latestNote = notes.find((note) => note.pinned) ?? notes[0] ?? null;
  const nextAppointment = appointments.find((appointment) => appointment.status === "scheduled") ?? appointments[0] ?? null;
  const currentFamilyMemberId = peopleRows.find((person) => person.is_primary_contact)?.id ?? peopleRows[0]?.id ?? null;

  const visibleWidgetRows = widgetRows
    .filter((widget) => {
      const definition = getPortalWidgetDefinition(widget.widget_type);
      if (!definition) {
        return false;
      }

      const status = readString(widget.status) ?? "active";
      if (status !== "active") {
        return false;
      }

      const placement = readString(widget.placement);
      if (placement && !definition.supportedSlots.includes(placement as typeof definition.supportedSlots[number])) {
        return false;
      }
      if (definition.placement && placement && placement !== definition.placement) {
        return false;
      }

      const visibilityScope = readString(widget.visibility_scope) ?? "portal";
      if (!(visibilityScope === "portal" || visibilityScope === "shared")) {
        return false;
      }
      if (definition.visibilityScope && visibilityScope !== definition.visibilityScope && definition.visibilityScope !== "shared") {
        return false;
      }

      return isStageAvailable({
        currentStageKey: matter.current_stage_key,
        widgetStageKey: widget.stage_key ?? null,
        availability: definition.stageRules?.availability ?? "always",
      });
    })
    .sort((left, right) => (left.priority ?? 0) - (right.priority ?? 0));

  if (!visibleWidgetRows.some((widget) => widget.widget_type === "document_list")) {
    const documentLayout = WIDGET_LAYOUT.find((widget) => widget.type === "document_list");
    if (documentLayout) {
      visibleWidgetRows.push({
        id: "synthetic:document_list",
        stage_key: documentLayout.stageKey,
        widget_type: documentLayout.type,
        widget_key: documentLayout.key,
        placement: "canvas",
        visibility_scope: "portal",
        status: "active",
        priority: documentLayout.order,
        summary: documentLayout.summary,
        drill_target: documentLayout.key,
        metadata: {
          columnSpan: documentLayout.span,
        },
      });
      visibleWidgetRows.sort((left, right) => (left.priority ?? 0) - (right.priority ?? 0));
    }
  }

  const drillTargets: Record<string, ImmigrationWorkspaceDrillTarget> = {};

  const stageChildren = stageRows.map((stage) => {
    const targetId = `stage:${stage.stage_key}`;
    drillTargets[targetId] = buildDrillTarget({
      id: targetId,
      layer: 2,
      kind: "stage",
      title: stage.stage_label,
      subtitle: macroStageLabel(stage.macro_stage_key),
      summary: stage.completion_summary,
      rows: [
        { label: "Status", value: stage.status },
        { label: "Target date", value: stage.target_date ? new Date(stage.target_date).toLocaleDateString("en-CA") : "Not set" },
      ],
    });
    return {
      id: stage.id,
      label: stage.stage_label,
      meta: stage.status,
      nextTargetId: targetId,
    };
  });

  const documentChildren = documents.map((document) => {
    const person = people.find((entry) => entry.id === document.personId) ?? null;
    const targetId = `document:${document.id}`;
    drillTargets[targetId] = buildDrillTarget({
      id: targetId,
      layer: 2,
      kind: "document",
      title: document.label,
      subtitle: person?.displayName ?? null,
      summary: document.processingOutcome
        ? `Processing outcome: ${document.processingOutcome.replace(/_/g, " ")}.`
        : "This document is still waiting for upload or review.",
      rows: [
        { label: "Upload", value: document.uploadStatus },
        { label: "Review", value: document.reviewStatus },
        { label: "Verification", value: document.verificationStatus },
      ],
    });
    return {
      id: document.id,
      label: document.label,
      meta: `${document.uploadStatus} · ${document.reviewStatus}`,
      nextTargetId: targetId,
    };
  });

  const requestChildrenByGroup = new Map<string, Array<{
    id: string;
    label: string;
    meta: string | null;
    nextTargetId: string;
  }>>();

  for (const request of requests) {
    const requestTargetId = `request:${request.id}`;
    const person = request.personId ? peopleById.get(request.personId) ?? null : null;
    const rows = [
      { label: "Surface", value: request.surfaceType ?? "info" },
      { label: "Status", value: request.status.replace(/_/g, " ") },
      { label: "Due", value: request.dueAt ? new Date(request.dueAt).toLocaleDateString("en-CA") : "No due date" },
      { label: "Priority", value: request.priority },
      { label: "Blocking", value: request.blocking ? "Yes" : "No" },
    ];

    if (request.documentRequirement) {
      rows.push(
        { label: "Accepted files", value: request.documentRequirement.acceptedTypes.length > 0 ? request.documentRequirement.acceptedTypes.join(", ").toUpperCase() : "Any supported upload" },
        { label: "File limit", value: request.documentRequirement.maxFiles ? `${request.documentRequirement.maxFiles}` : "No limit" },
      );
    }

    if (request.infoRequest?.acknowledgeRequired) {
      rows.push({ label: "Acknowledgement", value: request.infoRequest.acknowledgementLabel ?? "Required" });
    }

    drillTargets[requestTargetId] = buildDrillTarget({
      id: requestTargetId,
      layer: 3,
      kind: "request",
      title: request.title,
      subtitle: person?.displayName ?? null,
      summary: request.infoRequest?.body ?? request.description,
      stats: [
        { label: "Kind", value: request.kind.replace(/_/g, " ") },
      ],
      rows,
      children: request.infoRequest?.attachments.map((attachment) => ({
        id: attachment.id,
        label: attachment.label,
        meta: attachment.meta ?? attachment.href,
        nextTargetId: requestTargetId,
      })) ?? [],
    });

    const groupId = request.requestGroupId ?? `stage:${request.stageKey}`;
    const currentChildren = requestChildrenByGroup.get(groupId) ?? [];
    currentChildren.push({
      id: request.id,
      label: request.title,
      meta: `${request.status.replace(/_/g, " ")}${person ? ` · ${person.displayName}` : ""}`,
      nextTargetId: requestTargetId,
    });
    requestChildrenByGroup.set(groupId, currentChildren);
  }

  const requestGroupChildren = requestGroups.map((group) => {
    const targetId = `request-group:${group.id}`;
    const stage = stageRows.find((entry) => entry.stage_key === group.stageKey) ?? null;
    drillTargets[targetId] = buildDrillTarget({
      id: targetId,
      layer: 2,
      kind: "requirement_group",
      title: group.title,
      subtitle: stage?.stage_label ?? group.stageKey.replace(/_/g, " "),
      summary: group.description,
      stats: [
        { label: "Open", value: String(group.completion.openCount) },
        { label: "Done", value: `${group.completion.doneCount}/${group.completion.totalCount}` },
      ],
      rows: [
        { label: "Stage", value: stage?.stage_label ?? group.stageKey.replace(/_/g, " ") },
        { label: "Blocking", value: String(group.completion.blockingCount) },
      ],
      children: requestChildrenByGroup.get(group.id) ?? [],
    });

    return {
      id: group.id,
      label: group.title,
      meta: `${group.completion.openCount} open · ${group.completion.doneCount}/${group.completion.totalCount} complete`,
      nextTargetId: targetId,
    };
  });

  const familyChildren = people.map((person) => {
    const targetId = `person:${person.id}`;
    const personRequests = requests
      .filter((request) => request.personId === person.id)
      .map((request) => ({
        id: `${person.id}:${request.id}`,
        label: request.title,
        meta: request.status.replace(/_/g, " "),
        nextTargetId: `request:${request.id}`,
      }));
    const personDocuments = documents
      .filter((document) => document.personId === person.id)
      .map((document) => ({
        id: `${person.id}:${document.id}`,
        label: document.label,
        meta: `${document.uploadStatus} · ${document.reviewStatus}`,
        nextTargetId: `document:${document.id}`,
      }));

    drillTargets[targetId] = buildDrillTarget({
      id: targetId,
      layer: 2,
      kind: "person",
      title: person.displayName,
      subtitle: person.relationshipLabel,
      rows: [
        { label: "Citizenship", value: person.citizenship ?? "Not set" },
        { label: "Residence", value: person.residenceCountry ?? "Not set" },
        { label: "Checklist", value: `${person.checklistProgress.uploadedCount}/${person.checklistProgress.requiredCount} uploaded` },
        { label: "Open requests", value: String(person.checklistProgress.openRequestCount) },
      ],
      children: [...personRequests, ...personDocuments],
    });
    return {
      id: person.id,
      label: person.displayName,
      meta: `${person.checklistProgress.uploadedCount}/${person.checklistProgress.requiredCount} uploaded`,
      nextTargetId: targetId,
    };
  });

  const noteChildren = notes.map((note) => {
    const targetId = `note:${note.id}`;
    drillTargets[targetId] = buildDrillTarget({
      id: targetId,
      layer: 2,
      kind: "consultant_note_entry",
      title: note.authorLabel ?? "Consultant update",
      subtitle: new Date(note.createdAt).toLocaleString("en-CA"),
      summary: note.body,
      rows: [
        { label: "Sent", value: new Date(note.createdAt).toLocaleString("en-CA") },
        { label: "Author", value: note.authorLabel ?? note.actorType },
      ],
    });

    return {
      id: note.id,
      label: note.body,
      meta: new Date(note.createdAt).toLocaleDateString("en-CA"),
      nextTargetId: targetId,
    };
  });

  const caseTargetId = "matter:summary";
  const stageTargetId = "matter:stages";
  const documentTargetId = "matter:documents";
  const familyTargetId = "matter:family";
  const actionTargetId = "matter:requests";
  const timelineTargetId = "matter:timeline";
  const activityTargetId = "matter:activity";
  const glanceTargetId = "matter:glance";
  const bookingTargetId = "matter:booking";
  const noteTargetId = "matter:consultant-note";

  drillTargets[noteTargetId] = buildDrillTarget({
    id: noteTargetId,
    layer: 1,
    kind: "consultant_note",
    title: "Note from your consultant",
    summary: latestNote?.body ?? "Your consultant has opened the matter and is preparing the next steps.",
    stats: [
      { label: "Notes", value: String(notes.length) },
      { label: "Last update", value: latestNote ? new Date(latestNote.createdAt).toLocaleDateString("en-CA") : "Today" },
    ],
    children: noteChildren,
  });

  drillTargets[caseTargetId] = buildDrillTarget({
    id: caseTargetId,
    layer: 1,
    kind: "matter",
    title: matter.display_name,
    subtitle: readString(matter.pathway),
    summary: readString(matter.summary),
    stats: [
      { label: "Current stage", value: currentStage?.stage_label ?? "Assessment" },
      { label: "File", value: readString(matter.file_number) ?? "Pending" },
    ],
    rows: [
      { label: "Matter type", value: readString(matter.matter_type) ?? "Immigration matter" },
      { label: "Jurisdiction", value: readString(matter.jurisdiction) ?? "Canada" },
      { label: "Deadline", value: readString(matter.deadline_at) ? new Date(String(matter.deadline_at)).toLocaleDateString("en-CA") : "Not set" },
    ],
    children: [
      { id: "case-summary:stages", label: "Application stages", meta: currentStage?.stage_label ?? null, nextTargetId: stageTargetId },
      { id: "case-summary:documents", label: "Documents", meta: `${documents.length} available`, nextTargetId: documentTargetId },
      { id: "case-summary:family", label: "Family checklist", meta: `${people.length} people`, nextTargetId: familyTargetId },
      { id: "case-summary:booking", label: "Book a call", meta: nextAppointment?.status ?? "Pending", nextTargetId: bookingTargetId },
    ],
  });

  drillTargets[actionTargetId] = buildDrillTarget({
    id: actionTargetId,
    layer: 1,
    kind: "requests",
    title: "For you to do",
    summary: openRequestCount > 0
      ? `${openRequestCount} request${openRequestCount === 1 ? "" : "s"} still need a response.`
      : "No open requests are blocking the case right now.",
    stats: [
      { label: "Blocking", value: String(requests.filter((request) => request.blocking && !isDoneRequestStatus(request.status)).length) },
      { label: "Open", value: String(openRequestCount) },
    ],
    children: requestGroupChildren,
  });

  drillTargets[stageTargetId] = buildDrillTarget({
    id: stageTargetId,
    layer: 1,
    kind: "stages",
    title: "Application stages",
    summary: currentStage?.completion_summary ?? "The case is moving through the mapped immigration workflow.",
    stats: [
      { label: "Complete", value: `${completedStageCount}/${stageRows.length}` },
    ],
    children: stageChildren,
  });

  drillTargets[documentTargetId] = buildDrillTarget({
    id: documentTargetId,
    layer: 1,
    kind: "documents",
    title: "Documents",
    summary: publishedDocumentSummary.summary,
    stats: [
      { label: "Files", value: String(documents.length) },
      { label: "Verified", value: String(publishedDocumentSummary.verifiedCount) },
    ],
    children: documentChildren,
  });

  drillTargets[glanceTargetId] = buildDrillTarget({
    id: glanceTargetId,
    layer: 1,
    kind: "glance",
    title: "At a glance",
    stats: [
      { label: "Requests", value: String(openRequestCount) },
      { label: "Documents", value: String(documents.length) },
      { label: "Reviews", value: String(reviewTasks.filter((task) => task.status !== "resolved").length) },
    ],
    rows: [
      { label: "Risk", value: matter.risk_status },
      { label: "Verification", value: matter.verification_status },
      { label: "Family members", value: String(people.length) },
    ],
  });

  drillTargets[bookingTargetId] = buildDrillTarget({
    id: bookingTargetId,
    layer: 1,
    kind: "appointments",
    title: "Book a call",
    summary: nextAppointment?.bookingConfig?.helperText ?? nextAppointment?.title ?? "No appointment has been booked yet.",
    rows: [
      { label: "Next slot", value: nextAppointment?.scheduledAt ? new Date(nextAppointment.scheduledAt).toLocaleString("en-CA") : "Choose a time" },
      { label: "Format", value: nextAppointment?.locationLabel ?? "Virtual" },
      { label: "Provider", value: nextAppointment?.bookingConfig?.provider ?? (nextAppointment?.bookingUrl ? "custom" : "Calendar") },
    ],
  });

  drillTargets[familyTargetId] = buildDrillTarget({
    id: familyTargetId,
    layer: 1,
    kind: "family",
    title: "Family checklist",
    summary: "Switch between family members and review which uploads or requests are still open.",
    stats: [
      { label: "People", value: String(people.length) },
      { label: "Accompanying", value: String(people.filter((person) => person.accompanying).length) },
    ],
    children: familyChildren,
  });

  drillTargets[activityTargetId] = buildDrillTarget({
    id: activityTargetId,
    layer: 1,
    kind: "activity",
    title: "Recent activity",
    summary: "Latest workspace events across uploads, notes, and stage movement.",
    children: activity.slice(0, 8).map((entry) => {
      const targetId = `activity:${entry.id}`;
      drillTargets[targetId] = buildDrillTarget({
        id: targetId,
        layer: 2,
        kind: "activity_entry",
        title: entry.summary,
        subtitle: entry.actorType,
        rows: [
          { label: "When", value: new Date(entry.createdAt).toLocaleString("en-CA") },
          { label: "Event", value: entry.eventType.replace(/_/g, " ") },
        ],
      });
      return {
        id: entry.id,
        label: entry.summary,
        meta: new Date(entry.createdAt).toLocaleDateString("en-CA"),
        nextTargetId: targetId,
      };
    }),
  });

  drillTargets[timelineTargetId] = buildDrillTarget({
    id: timelineTargetId,
    layer: 1,
    kind: "timeline",
    title: "Journey timeline",
    summary: "This is the durable, case-aware timeline behind the workspace drill stack.",
    children: stageChildren,
  });

  const cards: ImmigrationWorkspaceCard[] = visibleWidgetRows.map((widget) => {
    const columnSpan = (() => {
      const value = readNumber(widget.metadata?.columnSpan);
      return value === 2 || value === 3 || value === 4 || value === 6 ? value : 3;
    })();

    switch (widget.widget_type) {
      case "consultant_note":
        return {
          id: widget.id,
          widgetType: widget.widget_type,
          eyebrow: "Consultant",
          title: "Note from your consultant",
          summary: latestNote?.body ?? widget.summary ?? "Your consultant will keep the most important case note pinned here.",
          span: columnSpan,
          tone: "accent",
          metrics: [
            { label: "Updated", value: latestNote ? new Date(latestNote.createdAt).toLocaleDateString("en-CA") : "Today" },
          ],
          items: [],
          drillTargetId: noteTargetId,
          primaryActionLabel: "Read note",
        };
      case "case_summary":
        return {
          id: widget.id,
          widgetType: widget.widget_type,
          eyebrow: "Matter",
          title: matter.display_name,
          summary: readString(matter.summary) ?? widget.summary ?? "Matter summary unavailable.",
          span: columnSpan,
          tone: "neutral",
          metrics: [
            { label: "Pathway", value: readString(matter.pathway) ?? "TBD" },
            { label: "Stage", value: currentStage?.stage_label ?? "Assessment" },
            { label: "File", value: readString(matter.file_number) ?? "Pending" },
          ],
          items: [
            { id: "case-summary:client", label: "Client", detail: readString(matter.client_name) ?? descriptor.portalSummary.clientName ?? "Not set" },
            { id: "case-summary:jurisdiction", label: "Jurisdiction", detail: readString(matter.jurisdiction) ?? "Canada" },
          ],
          drillTargetId: caseTargetId,
          primaryActionLabel: "Open case",
        };
      case "action_items":
        return {
          id: widget.id,
          widgetType: widget.widget_type,
          eyebrow: "Requests",
          title: "For you to do",
          summary: openRequestCount > 0
            ? `${openRequestCount} request${openRequestCount === 1 ? "" : "s"} still need a response.`
            : "No open requests are blocking the case right now.",
          span: columnSpan,
          tone: openRequestCount > 0 ? "warning" : "success",
          metrics: [
            { label: "Open", value: String(openRequestCount) },
            { label: "Blocking", value: String(requests.filter((request) => request.blocking && !isDoneRequestStatus(request.status)).length) },
          ],
          items: requestGroupChildren.slice(0, 4).map((item) => ({
            id: item.id,
            label: item.label,
            detail: item.meta,
            drillTargetId: item.nextTargetId,
          })),
          drillTargetId: actionTargetId,
          primaryActionLabel: "Review requests",
        };
      case "stage_overview":
        return {
          id: widget.id,
          widgetType: widget.widget_type,
          eyebrow: "Journey",
          title: "Application stages",
          summary: currentStage?.completion_summary ?? "Stage guidance and blockers appear here as the matter progresses.",
          span: columnSpan,
          tone: "neutral",
          metrics: [
            { label: "Current", value: currentStage?.stage_label ?? "Assessment" },
            { label: "Complete", value: `${completedStageCount}/${stageRows.length}` },
          ],
          items: stageChildren.slice(0, 4).map((item) => ({
            id: item.id,
            label: item.label,
            detail: item.meta,
            drillTargetId: item.nextTargetId,
          })),
          drillTargetId: stageTargetId,
          primaryActionLabel: "View stages",
        };
      case "document_list":
        return {
          id: widget.id,
          widgetType: widget.widget_type,
          eyebrow: "Evidence",
          title: "Documents",
          summary: publishedDocumentSummary.summary,
          span: columnSpan,
          tone: documents.length === 0 ? "neutral" : publishedDocumentSummary.reviewPendingCount > 0 ? "warning" : "success",
          metrics: [
            { label: "Files", value: String(documents.length) },
            { label: "Verified", value: String(publishedDocumentSummary.verifiedCount) },
          ],
          items: documentChildren.slice(0, 4).map((item) => ({
            id: item.id,
            label: item.label,
            detail: item.meta,
            drillTargetId: item.nextTargetId,
          })),
          drillTargetId: documentTargetId,
          primaryActionLabel: "Open documents",
        };
      case "glance_metrics":
        return {
          id: widget.id,
          widgetType: widget.widget_type,
          eyebrow: "Signals",
          title: "At a glance",
          summary: "Case health, verification posture, and family coverage.",
          span: columnSpan,
          tone: matter.risk_status === "healthy" ? "success" : "neutral",
          metrics: [
            { label: "Risk", value: matter.risk_status },
            { label: "Verification", value: matter.verification_status },
            { label: "Family", value: String(people.length) },
          ],
          items: [],
          drillTargetId: glanceTargetId,
          primaryActionLabel: "Open metrics",
        };
      case "appointment_scheduler":
        return {
          id: widget.id,
          widgetType: widget.widget_type,
          eyebrow: "Appointments",
          title: "Book a call",
          summary: nextAppointment?.scheduledAt
            ? `Next appointment: ${new Date(nextAppointment.scheduledAt).toLocaleString("en-CA")}.`
            : nextAppointment?.bookingConfig?.helperText ?? "Choose the next consultant call or appointment window.",
          span: columnSpan,
          tone: "accent",
          metrics: [
            { label: "Status", value: nextAppointment?.status ?? "Pending" },
          ],
          items: nextAppointment
            ? [
                {
                  id: nextAppointment.id,
                  label: nextAppointment.title,
                  detail: nextAppointment.bookingConfig?.provider ?? nextAppointment.locationLabel ?? "Virtual",
                },
              ]
            : [],
          drillTargetId: bookingTargetId,
          primaryActionLabel: nextAppointment?.bookingConfig?.embedUrl || nextAppointment?.bookingUrl ? "Open booking" : "Review appointment",
        };
      case "family_checklist":
        return {
          id: widget.id,
          widgetType: widget.widget_type,
          eyebrow: "Family",
          title: "Family checklist",
          summary: "Switch between people and confirm which uploads or declarations are still outstanding.",
          span: columnSpan,
          tone: "neutral",
          metrics: [
            { label: "People", value: String(people.length) },
            { label: "Open requests", value: String(people.reduce((count, person) => count + person.checklistProgress.openRequestCount, 0)) },
          ],
          items: familyChildren.map((item) => ({
            id: item.id,
            label: item.label,
            detail: item.meta,
            drillTargetId: item.nextTargetId,
          })),
          drillTargetId: familyTargetId,
          primaryActionLabel: "Review family",
        };
      case "activity_feed":
        return {
          id: widget.id,
          widgetType: widget.widget_type,
          eyebrow: "Activity",
          title: "Recent activity",
          summary: "Uploads, notes, and state changes land here as the matter moves forward.",
          span: columnSpan,
          tone: "neutral",
          metrics: [
            { label: "Events", value: String(activity.length) },
          ],
          items: activity.slice(0, 4).map((entry) => ({
            id: entry.id,
            label: entry.summary,
            detail: new Date(entry.createdAt).toLocaleDateString("en-CA"),
            drillTargetId: `activity:${entry.id}`,
          })),
          drillTargetId: activityTargetId,
          primaryActionLabel: "Open activity",
        };
      case "journey_timeline":
        return {
          id: widget.id,
          widgetType: widget.widget_type,
          eyebrow: "Timeline",
          title: "Journey timeline",
          summary: "The stage engine stays visible while deeper panels focus on the current object or blocker.",
          span: columnSpan,
          tone: "neutral",
          metrics: [
            { label: "Completed", value: `${completedStageCount}/${stageRows.length}` },
            { label: "Current", value: currentStage?.stage_label ?? "Assessment" },
          ],
          items: stageChildren.map((item) => ({
            id: item.id,
            label: item.label,
            detail: item.meta,
            drillTargetId: item.nextTargetId,
          })),
          drillTargetId: timelineTargetId,
          primaryActionLabel: "Open timeline",
        };
      default:
        return {
          id: widget.id,
          widgetType: widget.widget_type,
          eyebrow: "Workspace",
          title: widget.summary ?? widget.widget_key,
          summary: widget.summary ?? "Immigration workspace card",
          span: columnSpan,
          tone: "neutral",
          metrics: [],
          items: [],
          drillTargetId: caseTargetId,
        };
    }
  });

  const workspace: ImmigrationWorkspacePublicData = {
    matter: {
      id: matterId,
      displayName: matter.display_name,
      clientName: readString(matter.client_name),
      matterType: readString(matter.matter_type),
      pathway: readString(matter.pathway),
      stream: readString(matter.stream),
      fileNumber: readString(matter.file_number),
      jurisdiction: readString(matter.jurisdiction),
      currentMacroStage: matter.current_macro_stage_key,
      currentStage: matter.current_stage_key,
      riskStatus: matter.risk_status,
      verificationStatus: matter.verification_status,
      deadlineAt: readString(matter.deadline_at),
      summary: readString(matter.summary),
    },
    currentFamilyMemberId: currentFamilyMemberId ? String(currentFamilyMemberId) : null,
    people,
    requestGroups,
    requests,
    documents,
    appointments,
    reviewTasks,
    activity,
    notes,
    instantiation,
    cards,
    drillTargets,
    stageCatalog: stageRows.map((stage) => ({
      key: stage.stage_key,
      macroStageKey: stage.macro_stage_key,
      label: stage.stage_label,
      status: stage.status,
      sortOrder: stage.sort_order,
      targetDate: readString(stage.target_date),
    })),
    stageSummary: {
      completedCount: completedStageCount,
      totalCount: stageRows.length,
      activeLabel: currentStage?.stage_label ?? "Assessment",
    },
  };

  return {
    ...descriptor,
    workspace,
  };
}

async function loadImmigrationCaseCanonicalData(args: {
  db: QueryableDb;
  portalId: string;
  detail: ImmigrationWorkspacePublicSnapshot;
}) : Promise<ImmigrationCaseCanonicalData> {
  const matterId = args.detail.workspace.matter.id;
  const [
    requestResult,
    requestGroupResult,
    documentResult,
    appointmentResult,
    reviewTaskResult,
    widgetResult,
    activityCountResult,
    noteCountResult,
    submissionResult,
    profileVersionResult,
    reviewThreadResult,
    reviewCommentResult,
    renderRunResult,
    renderOutputResult,
  ] = await Promise.all([
    args.db
      .from("immigration_requests")
      .select("id, request_group_id, person_id, stage_key, kind, title, description, priority, blocking, status, document_class, questionnaire_template_json, due_at, metadata")
      .eq("matter_id", matterId)
      .order("id", { ascending: true }),
    args.db
      .from("immigration_request_groups")
      .select("id, stage_key, title, description, status")
      .eq("matter_id", matterId)
      .order("id", { ascending: true }),
    args.db
      .from("immigration_documents")
      .select("id, person_id, request_id, label, classification, upload_status, review_status, verification_status, processing_outcome, file_name, storage_path, expires_at")
      .eq("matter_id", matterId)
      .order("label", { ascending: true }),
    args.db
      .from("immigration_appointments")
      .select("id, request_id, title, appointment_type, status, scheduled_at, location_label, booking_url")
      .eq("matter_id", matterId)
      .order("scheduled_at", { ascending: true }),
    args.db
      .from("immigration_review_tasks")
      .select("id, title, summary, priority, status, request_id, document_id")
      .eq("matter_id", matterId)
      .order("id", { ascending: false }),
    args.db
      .from("immigration_widget_ledger_entries")
      .select("id, stage_key, widget_type, widget_key, placement, visibility_scope, status, priority, summary, drill_target, metadata")
      .eq("matter_id", matterId)
      .order("priority", { ascending: true }),
    args.db
      .from("immigration_activity_events")
      .select("id", { count: "exact", head: true })
      .eq("matter_id", matterId),
    args.db
      .from("immigration_operator_notes")
      .select("id", { count: "exact", head: true })
      .eq("matter_id", matterId),
    args.db
      .from("immigration_questionnaire_submissions")
      .select("id, request_id, status, submission_language, translation_status, normalization_version, normalized_at, submitted_at")
      .eq("matter_id", matterId)
      .order("submitted_at", { ascending: false }),
    args.db
      .from("immigration_profile_versions")
      .select("id, source_submission_id, base_version_id, commit_summary, committed_at, field_meta_json")
      .eq("matter_id", matterId)
      .order("committed_at", { ascending: false }),
    args.db
      .from("immigration_question_review_threads")
      .select("id, request_id, submission_id, question_id, canonical_path, thread_status, flagged_at, resolved_at, reshare_count")
      .eq("matter_id", matterId)
      .order("created_at", { ascending: false }),
    args.db
      .from("immigration_question_review_comments")
      .select("question_thread_id")
      .eq("matter_id", matterId),
    args.db
      .from("immigration_form_render_runs")
      .select("id, request_id, profile_version_id, intake_template_id, run_kind, status, form_template_version_ids, warning_count, queued_at, completed_at")
      .eq("matter_id", matterId)
      .order("queued_at", { ascending: false }),
    args.db
      .from("immigration_form_render_outputs")
      .select("id, render_run_id")
      .eq("matter_id", matterId),
  ]);

  if (requestResult.error || requestGroupResult.error || documentResult.error || appointmentResult.error || reviewTaskResult.error || widgetResult.error || activityCountResult.error) {
    throw new Error(
      requestResult.error?.message
      || requestGroupResult.error?.message
      || documentResult.error?.message
      || appointmentResult.error?.message
      || reviewTaskResult.error?.message
      || widgetResult.error?.message
      || activityCountResult.error?.message
      || "Failed to load immigration case canonical data",
    );
  }

  const rawRequestRows = (requestResult.data ?? []) as RequestRow[];
  const requestGroupRows = (requestGroupResult.data ?? []) as RequestGroupRow[];
  const documentRows = (documentResult.data ?? []) as DocumentRow[];
  const appointmentRows = (appointmentResult.data ?? []) as AppointmentRow[];
  const reviewTaskRows = (reviewTaskResult.data ?? []) as ReviewTaskRow[];
  const widgetRows = (widgetResult.data ?? []) as WidgetLedgerRow[];

  const operatorNoteCount = noteCountResult.error
    ? (isMissingRelationError(noteCountResult.error.message) ? (args.detail.workspace.notes?.length ?? 0) : (() => {
        throw new Error(noteCountResult.error.message || "Failed to count immigration operator notes");
      })())
    : (noteCountResult.count ?? 0);

  const submissionRows = submissionResult.error
    ? (isMissingRelationError(submissionResult.error.message) ? [] : (() => {
        throw new Error(submissionResult.error.message || "Failed to load Smart Intake submissions");
      })())
    : ((submissionResult.data ?? []) as QuestionnaireSubmissionRow[]);

  const profileVersionRows = profileVersionResult.error
    ? (isMissingRelationError(profileVersionResult.error.message) ? [] : (() => {
        throw new Error(profileVersionResult.error.message || "Failed to load Smart Intake profile versions");
      })())
    : ((profileVersionResult.data ?? []) as ProfileVersionRow[]);

  const reviewThreadRows = reviewThreadResult.error
    ? (isMissingRelationError(reviewThreadResult.error.message) ? [] : (() => {
        throw new Error(reviewThreadResult.error.message || "Failed to load Smart Intake review threads");
      })())
    : ((reviewThreadResult.data ?? []) as QuestionReviewThreadRow[]);

  const reviewCommentRows = reviewCommentResult.error
    ? (isMissingRelationError(reviewCommentResult.error.message) ? [] : (() => {
        throw new Error(reviewCommentResult.error.message || "Failed to load Smart Intake review comments");
      })())
    : ((reviewCommentResult.data ?? []) as QuestionReviewCommentRow[]);

  const renderRunRows = renderRunResult.error
    ? (isMissingRelationError(renderRunResult.error.message) ? [] : (() => {
        throw new Error(renderRunResult.error.message || "Failed to load Smart Intake render runs");
      })())
    : ((renderRunResult.data ?? []) as FormRenderRunRow[]);

  const renderOutputRows = renderOutputResult.error
    ? (isMissingRelationError(renderOutputResult.error.message) ? [] : (() => {
        throw new Error(renderOutputResult.error.message || "Failed to load Smart Intake render outputs");
      })())
    : ((renderOutputResult.data ?? []) as FormRenderOutputRow[]);

  const workflowRequestRows = rawRequestRows.filter((request) => request.kind !== "booking");
  const workflowRequestCount = workflowRequestRows.length;
  const publishedDocumentCount = documentRows.filter(isPublishedDocumentRow).length;

  const surfaceCounts = workflowRequestRows.reduce(
    (counts, request) => {
      const surfaceType = normalizeRequestSurfaceType(request);
      counts[surfaceType] += 1;
      return counts;
    },
    { form: 0, documents: 0, info: 0 },
  );

  const smartIntakeRequestRows = workflowRequestRows.filter((request) => {
    const metadata = readSmartIntakeMetadata(request.metadata);
    return request.kind === "questionnaire" && Boolean(metadata?.isSmartIntake);
  });

  const requestSummaryById = new Map(
    args.detail.workspace.requests.map((request) => [request.id, request]),
  );

  const threadCommentCountById = new Map<string, number>();
  reviewCommentRows.forEach((comment) => {
    const threadId = String(comment.question_thread_id);
    threadCommentCountById.set(threadId, (threadCommentCountById.get(threadId) ?? 0) + 1);
  });

  const threadCountsByPath = new Map<string, { total: number; open: number; flagged: number }>();
  reviewThreadRows.forEach((thread) => {
    const canonicalPath = readString(thread.canonical_path);
    if (!canonicalPath) {
      return;
    }

    const bucket = threadCountsByPath.get(canonicalPath) ?? { total: 0, open: 0, flagged: 0 };
    bucket.total += 1;
    if (thread.thread_status === "open" || thread.thread_status === "reshared") {
      bucket.open += 1;
    }
    if (thread.thread_status === "flagged" || thread.thread_status === "reshared") {
      bucket.flagged += 1;
    }
    threadCountsByPath.set(canonicalPath, bucket);
  });

  const compilerVersions = new Set<string>();
  const smartIntakeTemplateIds = new Set<string>();
  const formTemplateVersionIds = new Set<string>();
  const canonicalFieldMap = new Map<string, {
    path: string;
    label: string;
    type: string;
    requestIds: Set<string>;
    templateIds: Set<string>;
    formTemplateVersionIds: Set<string>;
  }>();

  smartIntakeRequestRows.forEach((request) => {
    const smartIntakeMetadata = readSmartIntakeMetadata(request.metadata);
    const questionnaireContract = readQuestionnaireSmartIntakeContract(request.questionnaire_template_json);

    const compilerVersion = questionnaireContract.compilerVersion ?? smartIntakeMetadata?.compilerVersion ?? SMART_INTAKE_COMPILER_VERSION;
    if (compilerVersion) {
      compilerVersions.add(compilerVersion);
    }

    if (smartIntakeMetadata?.templateId) {
      smartIntakeTemplateIds.add(smartIntakeMetadata.templateId);
    }

    [
      ...questionnaireContract.formTemplateVersionIds,
      ...(smartIntakeMetadata?.formTemplateVersionIds ?? []),
    ].forEach((versionId) => {
      if (versionId) {
        formTemplateVersionIds.add(versionId);
      }
    });

    questionnaireContract.canonicalQuestions.forEach((question) => {
      const definition = getSmartIntakeCanonicalField(question.canonicalPath);
      const existing = canonicalFieldMap.get(question.canonicalPath) ?? {
        path: question.canonicalPath,
        label: definition?.label ?? question.label,
        type: definition?.type ?? question.type,
        requestIds: new Set<string>(),
        templateIds: new Set<string>(),
        formTemplateVersionIds: new Set<string>(),
      };

      existing.requestIds.add(String(request.id));
      if (smartIntakeMetadata?.templateId) {
        existing.templateIds.add(smartIntakeMetadata.templateId);
      }
      [
        ...questionnaireContract.formTemplateVersionIds,
        ...(smartIntakeMetadata?.formTemplateVersionIds ?? []),
      ].forEach((versionId) => {
        if (versionId) {
          existing.formTemplateVersionIds.add(versionId);
        }
      });
      canonicalFieldMap.set(question.canonicalPath, existing);
    });
  });

  const smartIntakeTemplateIdList = [...smartIntakeTemplateIds];
  const smartIntakeTemplateRows = smartIntakeTemplateIdList.length === 0
    ? []
    : await (async () => {
        const result = await args.db
          .from("immigration_smart_intake_templates")
          .select("id, slug, title, stage_key, default_language, form_template_version_ids, is_active")
          .in("id", smartIntakeTemplateIdList);

        if (result.error) {
          if (isMissingRelationError(result.error.message)) {
            return [] as SmartIntakeTemplateRow[];
          }
          throw new Error(result.error.message || "Failed to load Smart Intake templates");
        }

        return (result.data ?? []) as SmartIntakeTemplateRow[];
      })();

  smartIntakeTemplateRows.forEach((template) => {
    readStringArray(template.form_template_version_ids).forEach((versionId) => {
      if (versionId) {
        formTemplateVersionIds.add(versionId);
      }
    });
  });

  const formTemplateVersionIdList = [...formTemplateVersionIds];
  const formTemplateVersionRows = formTemplateVersionIdList.length === 0
    ? []
    : await (async () => {
        const result = await args.db
          .from("immigration_form_template_versions")
          .select("id, form_template_id, version_label, locale, activation_status")
          .in("id", formTemplateVersionIdList);

        if (result.error) {
          if (isMissingRelationError(result.error.message)) {
            return [] as FormTemplateVersionRow[];
          }
          throw new Error(result.error.message || "Failed to load Smart Intake form template versions");
        }

        return (result.data ?? []) as FormTemplateVersionRow[];
      })();

  const formTemplateIds = [...new Set(formTemplateVersionRows.map((row) => String(row.form_template_id)))];
  const formTemplateRows = formTemplateIds.length === 0
    ? []
    : await (async () => {
        const result = await args.db
          .from("immigration_form_templates")
          .select("id, slug, official_form_code, title")
          .in("id", formTemplateIds);

        if (result.error) {
          if (isMissingRelationError(result.error.message)) {
            return [] as FormTemplateRow[];
          }
          throw new Error(result.error.message || "Failed to load Smart Intake form templates");
        }

        return (result.data ?? []) as FormTemplateRow[];
      })();

  const formTemplateById = new Map(
    formTemplateRows.map((row) => [String(row.id), row]),
  );

  const smartIntakeRequests = smartIntakeRequestRows.map((request) => {
    const smartIntakeMetadata = readSmartIntakeMetadata(request.metadata);
    const questionnaireContract = readQuestionnaireSmartIntakeContract(request.questionnaire_template_json);
    const publicRequest = requestSummaryById.get(String(request.id));
    return {
      requestId: String(request.id),
      requestGroupId: readString(request.request_group_id),
      personId: readString(request.person_id),
      stageKey: request.stage_key,
      title: request.title,
      requestStatus: request.status,
      smartIntakeStatus: publicRequest?.smartIntake?.status
        ?? deriveSmartIntakeStatus({
          requestStatus: request.status,
          metadata: request.metadata,
        }),
      templateId: smartIntakeMetadata?.templateId ?? null,
      templateSlug: smartIntakeMetadata?.templateSlug ?? null,
      compilerVersion: questionnaireContract.compilerVersion ?? smartIntakeMetadata?.compilerVersion ?? SMART_INTAKE_COMPILER_VERSION,
      fieldCatalogVersion: questionnaireContract.fieldCatalogVersion ?? smartIntakeMetadata?.fieldCatalogVersion ?? SMART_INTAKE_FIELD_CATALOG_VERSION,
      formTemplateVersionIds: questionnaireContract.formTemplateVersionIds.length > 0
        ? questionnaireContract.formTemplateVersionIds
        : (smartIntakeMetadata?.formTemplateVersionIds ?? []),
      questionCount: smartIntakeMetadata?.questionCount ?? questionnaireContract.canonicalQuestions.length,
      latestSubmissionId: smartIntakeMetadata?.latestSubmissionId ?? null,
      latestSubmittedAt: smartIntakeMetadata?.latestSubmittedAt ?? null,
      latestSubmissionLanguage: smartIntakeMetadata?.latestSubmissionLanguage ?? null,
      flaggedCount: smartIntakeMetadata?.flaggedCount ?? 0,
      approvedCount: smartIntakeMetadata?.approvedCount ?? 0,
      formGenerationStatus: deriveSmartIntakeFormGenerationStatus({
        metadata: request.metadata,
      }),
      currentGenerationRunId: smartIntakeMetadata?.currentGenerationRunId ?? null,
      latestGenerationRunId: smartIntakeMetadata?.latestGenerationRunId ?? null,
      latestGenerationWarningCount: smartIntakeMetadata?.latestGenerationWarningCount ?? 0,
    };
  });

  const smartIntakeSubmissions = submissionRows
    .map((submission) => ({
      id: String(submission.id),
      requestId: String(submission.request_id),
      status: submission.status,
      submissionLanguage: readString(submission.submission_language),
      translationStatus: readString(submission.translation_status),
      normalizationVersion: readString(submission.normalization_version),
      normalizedAt: readString(submission.normalized_at),
      submittedAt: readString(submission.submitted_at),
    }))
    .sort((left, right) => compareIsoDatesDesc(left.submittedAt, right.submittedAt));

  const smartIntakeTemplates = smartIntakeTemplateRows
    .map((template) => ({
      id: String(template.id),
      slug: template.slug,
      title: template.title,
      stageKey: template.stage_key,
      defaultLanguage: readString(template.default_language),
      isActive: Boolean(template.is_active),
      formTemplateVersionIds: readStringArray(template.form_template_version_ids),
    }))
    .sort((left, right) => left.title.localeCompare(right.title));

  const smartIntakeFormTemplateVersions = formTemplateVersionRows
    .map((version) => {
      const template = formTemplateById.get(String(version.form_template_id));
      return {
        id: String(version.id),
        formTemplateId: String(version.form_template_id),
        slug: template?.slug ?? null,
        title: template?.title ?? null,
        officialFormCode: template?.official_form_code ?? null,
        versionLabel: version.version_label,
        locale: version.locale,
        activationStatus: version.activation_status,
      };
    })
    .sort((left, right) => {
      const leftTitle = left.title ?? left.officialFormCode ?? left.id;
      const rightTitle = right.title ?? right.officialFormCode ?? right.id;
      return leftTitle.localeCompare(rightTitle);
    });

  const smartIntakeCanonicalFields = [...canonicalFieldMap.values()]
    .map((field) => {
      const definition = getSmartIntakeCanonicalField(field.path);
      const threadCounts = threadCountsByPath.get(field.path) ?? { total: 0, open: 0, flagged: 0 };
      return {
        path: field.path,
        label: definition?.label ?? field.label,
        type: definition?.type ?? field.type,
        requestIds: [...field.requestIds].sort(),
        templateIds: [...field.templateIds].sort(),
        formTemplateVersionIds: [...field.formTemplateVersionIds].sort(),
        threadCount: threadCounts.total,
        openThreadCount: threadCounts.open,
        flaggedThreadCount: threadCounts.flagged,
      } satisfies ImmigrationCaseCanonicalFieldSummary;
    })
    .sort((left, right) => {
      const leftDefinition = getSmartIntakeCanonicalField(left.path);
      const rightDefinition = getSmartIntakeCanonicalField(right.path);
      const leftOrder = leftDefinition?.sortOrder ?? Number.MAX_SAFE_INTEGER;
      const rightOrder = rightDefinition?.sortOrder ?? Number.MAX_SAFE_INTEGER;
      if (leftOrder !== rightOrder) {
        return leftOrder - rightOrder;
      }
      return left.path.localeCompare(right.path);
    });

  const smartIntakeProfileVersions = profileVersionRows
    .map((profileVersion) => ({
      id: String(profileVersion.id),
      sourceSubmissionId: readString(profileVersion.source_submission_id),
      baseVersionId: readString(profileVersion.base_version_id),
      commitSummary: readString(profileVersion.commit_summary),
      committedAt: readString(profileVersion.committed_at),
      canonicalFieldCount: Object.keys(asRecord(profileVersion.field_meta_json)).length,
    }))
    .sort((left, right) => compareIsoDatesDesc(left.committedAt, right.committedAt));

  const outputCountByRenderRunId = new Map<string, number>();
  renderOutputRows.forEach((output) => {
    const renderRunId = String(output.render_run_id);
    outputCountByRenderRunId.set(renderRunId, (outputCountByRenderRunId.get(renderRunId) ?? 0) + 1);
  });

  const smartIntakeReviewThreads = reviewThreadRows
    .map((thread) => ({
      id: String(thread.id),
      requestId: String(thread.request_id),
      submissionId: String(thread.submission_id),
      questionId: thread.question_id,
      canonicalPath: readString(thread.canonical_path),
      threadStatus: thread.thread_status,
      flaggedAt: readString(thread.flagged_at),
      resolvedAt: readString(thread.resolved_at),
      reshareCount: readNumber(thread.reshare_count) ?? 0,
      commentCount: threadCommentCountById.get(String(thread.id)) ?? 0,
    }))
    .sort((left, right) => compareIsoDatesDesc(left.flaggedAt ?? left.resolvedAt, right.flaggedAt ?? right.resolvedAt));

  const smartIntakeRenderRuns = renderRunRows
    .map((run) => ({
      id: String(run.id),
      requestId: readString(run.request_id),
      profileVersionId: readString(run.profile_version_id),
      templateId: readString(run.intake_template_id),
      runKind: readString(run.run_kind),
      status: run.status,
      warningCount: readNumber(run.warning_count) ?? 0,
      outputCount: outputCountByRenderRunId.get(String(run.id)) ?? 0,
      formTemplateVersionIds: readStringArray(run.form_template_version_ids),
      queuedAt: readString(run.queued_at),
      completedAt: readString(run.completed_at),
    }))
    .sort((left, right) => compareIsoDatesDesc(left.queuedAt, right.queuedAt));

  return {
    caseIdentity: {
      sourceTables: ["immigration_matters", "immigration_people", "immigration_family_memberships"],
      matterId,
      portalId: args.portalId,
      currentStageKey: args.detail.workspace.matter.currentStage,
      currentMacroStageKey: args.detail.workspace.matter.currentMacroStage,
      primaryPersonId: args.detail.workspace.currentFamilyMemberId,
      people: args.detail.workspace.people.map((person) => ({
        id: person.id,
        roleKey: person.roleKey,
        displayName: person.displayName,
        relationshipLabel: person.relationshipLabel,
        accompanying: person.accompanying,
      })),
    },
    workflow: {
      sourceTables: [
        "immigration_stage_states",
        "immigration_request_groups",
        "immigration_requests",
        "immigration_canonical_answers",
        "immigration_questionnaire_submissions",
      ],
      requestGroupCount: requestGroupRows.length,
      requestCount: workflowRequestCount,
      openRequestCount: workflowRequestRows.filter((request) => !isDoneRequestStatus(request.status)).length,
      requestSurfaceCounts: surfaceCounts,
      questionnaireSubmissionCount: submissionRows.length,
    },
    evidence: {
      sourceTables: [
        "immigration_documents",
        "immigration_review_tasks",
        "immigration_ai_artifacts",
      ],
      publishedDocumentCount,
      documentRecordCount: documentRows.length,
      reviewTaskCount: reviewTaskRows.length,
      openReviewTaskCount: reviewTaskRows.filter((task) => task.status !== "resolved").length,
    },
    operatorExperience: {
      sourceTables: [
        "immigration_operator_notes",
        "immigration_activity_events",
        "immigration_appointments",
        "immigration_widget_ledger_entries",
      ],
      operatorNoteCount,
      appointmentCount: appointmentRows.length,
      activityEventCount: activityCountResult.count ?? args.detail.workspace.activity.length,
      widgetLedgerCount: widgetRows.length,
    },
    smartIntakes: {
      sourceTables: [
        "immigration_requests",
        "immigration_questionnaire_submissions",
        "immigration_smart_intake_templates",
        "immigration_form_templates",
        "immigration_form_template_versions",
        "immigration_profile_versions",
        "immigration_question_review_threads",
        "immigration_question_review_comments",
        "immigration_form_render_runs",
        "immigration_form_render_outputs",
      ],
      fieldCatalogVersion: SMART_INTAKE_FIELD_CATALOG_VERSION,
      compilerVersions: [...compilerVersions].sort(),
      requestCount: smartIntakeRequests.length,
      submissionCount: smartIntakeSubmissions.length,
      templateCount: smartIntakeTemplates.length,
      formTemplateVersionCount: smartIntakeFormTemplateVersions.length,
      fieldCount: smartIntakeCanonicalFields.length,
      profileVersionCount: smartIntakeProfileVersions.length,
      reviewThreadCount: smartIntakeReviewThreads.length,
      openReviewThreadCount: smartIntakeReviewThreads.filter((thread) => thread.threadStatus === "open" || thread.threadStatus === "flagged" || thread.threadStatus === "reshared").length,
      reviewCommentCount: reviewCommentRows.length,
      renderRunCount: smartIntakeRenderRuns.length,
      latestSubmissionAt: smartIntakeSubmissions[0]?.submittedAt ?? null,
      latestProfileCommittedAt: smartIntakeProfileVersions[0]?.committedAt ?? null,
      latestRenderCompletedAt: smartIntakeRenderRuns
        .map((run) => run.completedAt)
        .filter((value): value is string => Boolean(value))
        .sort(compareIsoDatesDesc)[0] ?? null,
      requests: smartIntakeRequests,
      submissions: smartIntakeSubmissions,
      templates: smartIntakeTemplates,
      formTemplateVersions: smartIntakeFormTemplateVersions,
      canonicalFields: smartIntakeCanonicalFields,
      profileVersions: smartIntakeProfileVersions,
      reviewThreads: smartIntakeReviewThreads,
      renderRuns: smartIntakeRenderRuns,
    },
  };
}

export async function loadImmigrationOperatorWorkspaceSnapshot(args: {
  db: QueryableDb;
  tenantId: string;
  initialPortalId?: string | null;
}) : Promise<ImmigrationOperatorWorkspaceSnapshot> {
  if (args.initialPortalId) {
    await ensureImmigrationWorkspaceSeedForPortal({
      db: args.db,
      portalId: args.initialPortalId,
    });
  }

  const [availableBlueprints, { data: matters, error }, { data: tenantRow, error: tenantError }] = await Promise.all([
    listImmigrationCaseBlueprints({
      db: args.db,
      tenantId: args.tenantId,
    }),
    args.db
      .from("immigration_matters")
      .select("id, portal_id, display_name, client_name, current_macro_stage_key, current_stage_key, deadline_at, risk_status, updated_at")
      .eq("tenant_id", args.tenantId)
      .order("updated_at", { ascending: false }),
    args.db
      .from("tenants")
      .select("slug, name")
      .eq("id", args.tenantId)
      .maybeSingle(),
  ]);

  if (error) {
    throw new Error(error.message || "Failed to load immigration operator queue");
  }
  if (tenantError) {
    throw new Error(tenantError.message || "Failed to load immigration tenant context");
  }

  const queue = await Promise.all(((matters ?? []) as MatterRow[]).map(async (matter) => {
    const [requestCountResult, reviewCountResult, stageLabelResult] = await Promise.all([
      args.db.from("immigration_requests").select("id", { count: "exact", head: true }).eq("matter_id", matter.id).neq("status", "done"),
      args.db.from("immigration_review_tasks").select("id", { count: "exact", head: true }).eq("matter_id", matter.id).neq("status", "resolved"),
      args.db.from("immigration_stage_states").select("stage_label").eq("matter_id", matter.id).eq("stage_key", matter.current_stage_key).maybeSingle(),
    ]);

    return {
      portalId: matter.portal_id,
      matterId: matter.id,
      title: matter.display_name,
      clientName: readString(matter.client_name),
      currentStageLabel: readString(stageLabelResult.data?.stage_label) ?? matter.current_stage_key,
      macroStageLabel: macroStageLabel(matter.current_macro_stage_key),
      openRequestCount: requestCountResult.count ?? 0,
      pendingReviewCount: reviewCountResult.count ?? 0,
      nextDeadline: readString(matter.deadline_at),
      lastActivityAt: readString(matter.updated_at),
      riskStatus: matter.risk_status,
    };
  }));

  const detail = args.initialPortalId
    ? await loadImmigrationWorkspacePublicSnapshot({
        db: args.db,
        portalId: args.initialPortalId,
      })
    : null;

  const canonicalData = args.initialPortalId && detail
    ? await loadImmigrationCaseCanonicalData({
        db: args.db,
        portalId: args.initialPortalId,
        detail,
      })
    : null;

  return {
    tenantId: args.tenantId,
    tenantSlug: readString((tenantRow as { slug?: string | null } | null)?.slug),
    tenantName: readString((tenantRow as { name?: string | null } | null)?.name),
    generatedAt: new Date().toISOString(),
    availableBlueprints,
    queue,
    detail,
    canonicalData,
  };
}
