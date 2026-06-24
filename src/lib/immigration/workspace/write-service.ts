import type { User } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";
import { getEngagementFileUrl, uploadEngagementFile } from "@/lib/engagement/storage";
import { resolveImmigrationPublicAccessFromBoundary } from "@/lib/immigration/access";
import { buildPortalDocumentAccessUrl } from "@/lib/immigration/portal-document-access";
import { loadPublishedImmigrationPortalRuntimeByEngagementId } from "@/lib/immigration/published-runtime";
import {
  buildDocumentCanonicalAnswerWrites,
  syncImmigrationDocumentCanonicalAnswers,
  syncImmigrationQuestionnaireCanonicalAnswers,
} from "@/lib/immigration/smart-intakes/canonical-answer-service";
import { applySmartIntakeMetadataPatch, readSmartIntakeMetadata } from "@/lib/immigration/smart-intakes/metadata";
import { enqueueImmigrationQuestionnaireNormalizationJob } from "@/lib/queue/wrappers";
import {
  resolvePortalRouteRuntimeBoundary,
  type PortalServiceRoleDb,
} from "@/lib/public-runtime/shared/boundary";
import { buildPublicPortalPagePath } from "@/lib/public-runtime/shared/routes";
import { buildFounderPortalStateUpdateColumns } from "@/lib/founder/published-runtime-repository";
import {
  createTenantPortal,
} from "@/lib/tenant/crud";
import type { TenantMembershipContext } from "@/lib/tenant/auth";
import {
  buildImmigrationCaseInstantiationPreview,
  listImmigrationCaseBlueprints,
  loadImmigrationCaseBlueprintById,
  resolveImmigrationCaseInstantiationContract,
  toImmigrationCaseInstantiationSummary,
  type ImmigrationCaseContractOverrideInput,
  type ImmigrationCaseInstantiationInput,
  type ImmigrationCaseInstantiationPreview,
  type ImmigrationCaseStarterPackAdjustmentInput,
} from "./instantiation-contract";
import {
  analyzeImmigrationWorkspaceDocument,
  normalizeImmigrationWorkspaceDocumentClassification,
  type ImmigrationDocumentUploadAnalysis,
} from "./document-extraction";
import {
  processImmigrationDocumentContext,
} from "@/lib/immigration/document-context";
import {
  ensureImmigrationWorkspaceSeedForPortal,
  loadImmigrationWorkspacePublicSnapshot,
  seedImmigrationWorkspaceForPortal,
} from "./service";
import {
  parseImmigrationWorkspacePublishedDescriptor,
} from "./published-snapshot";
import type {
  ImmigrationCaseInstantiationSummary,
  ImmigrationWorkspaceDocumentOutcome,
  ImmigrationWorkspaceDocumentSummary,
  ImmigrationWorkspacePublicSnapshot,
  ImmigrationWorkspaceQuestion,
  ImmigrationWorkspaceQuestionnaireTemplate,
  ImmigrationWorkspaceRequestKind,
  ImmigrationWorkspaceRequestSurfaceType,
  ImmigrationWorkspaceRequestStatus,
  ImmigrationWorkspaceStageKey,
} from "./types";

type JsonRecord = Record<string, unknown>;

type ImmigrationDocumentAnalysisResult = {
  analysis: ImmigrationDocumentUploadAnalysis;
  processingFileRef: string | null;
  error: string | null;
};

type ImmigrationWorkspaceEditSession = {
  engagementId: string;
  matterId: string;
  tenantId: string;
  ownerUserId: string | null;
  descriptor: NonNullable<ReturnType<typeof parseImmigrationWorkspacePublishedDescriptor>>;
};

type QuestionnaireMutationMode = "draft" | "submit" | "opened";

type QuestionnaireMutationResult =
  | {
      kind: "opened";
      openedAt: string;
    }
  | {
      kind: "draft";
      draft: {
        requestId: string;
        updatedAt: string;
        answers: Record<string, unknown>;
      };
      portalState: ImmigrationWorkspacePublicSnapshot | null;
    }
  | {
      kind: "submit";
      response: {
        id: string;
        requestId: string;
        submittedAt: string;
        answers: Record<string, unknown>;
      };
      portalState: ImmigrationWorkspacePublicSnapshot | null;
    };

type DocumentUploadResult = {
  documentId: string;
  fileRef: string;
  fileName: string;
  requestId: string;
  processingOutcome: ImmigrationWorkspaceDocumentOutcome;
  requestStatus: ImmigrationWorkspaceRequestStatus;
  portalState: ImmigrationWorkspacePublicSnapshot | null;
};

type DocumentProcessResult = {
  document: ImmigrationWorkspaceDocumentSummary | null;
  portalState: ImmigrationWorkspacePublicSnapshot | null;
};

function isMissingRelationError(message: string | null | undefined) {
  return typeof message === "string" && (
    message.includes("does not exist")
    || message.includes("schema cache")
  );
}

type OperatorDocumentUploadResult = {
  documentId: string;
  document: ImmigrationWorkspaceDocumentSummary | null;
  requestId: string | null;
  portalState: ImmigrationWorkspacePublicSnapshot | null;
};

type OperatorDocumentReviewAction =
  | "approve"
  | "needs_follow_up"
  | "reject";

type OperatorDocumentEditedCanonicalAnswer = {
  canonicalPath: string;
  value: string;
};

type OperatorDocumentReviewResult = {
  document: ImmigrationWorkspaceDocumentSummary | null;
  canonicalAnswerCount: number;
  portalState: ImmigrationWorkspacePublicSnapshot | null;
};

type OperatorDocumentReprocessResult = {
  documentCount: number;
  contextDocumentCount: number;
  contextChunkCount: number;
  portalState: ImmigrationWorkspacePublicSnapshot | null;
};

type RequestAcknowledgementResult = {
  requestId: string;
  status: ImmigrationWorkspaceRequestStatus;
  acknowledgedAt: string;
  portalState: ImmigrationWorkspacePublicSnapshot | null;
};

type BookingMutationStatus =
  | "confirmed"
  | "reschedule_requested";

type BookingMutationResult = {
  appointmentId: string;
  requestId: string | null;
  status: BookingMutationStatus;
  scheduledAt: string | null;
  portalState: ImmigrationWorkspacePublicSnapshot | null;
};

type ImmigrationOperatorWorkspaceMutationSession = {
  engagementId: string;
  matterId: string;
  tenantId: string;
  ownerUserId: string | null;
};

type PreviewImmigrationOperatorWorkspaceIntakeResult = {
  blueprint: ImmigrationCaseInstantiationPreview["contract"]["blueprintTitle"];
  preview: ImmigrationCaseInstantiationPreview;
};

type OperatorWorkspaceQuestionInput = {
  id?: string | null;
  label: string;
  type: ImmigrationWorkspaceQuestion["type"];
  required: boolean;
  helpText?: string | null;
  canonicalPath?: string | null;
  metadata?: JsonRecord | null;
  options?: Array<{ id?: string | null; label: string }>;
};

type OperatorWorkspaceAttachmentInput = {
  id?: string | null;
  label: string;
  href?: string | null;
  meta?: string | null;
};

type CreateImmigrationOperatorWorkspaceRequestInput = {
  stageKey: ImmigrationWorkspaceStageKey;
  requestGroupId?: string | null;
  requestGroupTitle?: string | null;
  requestGroupDescription?: string | null;
  personId?: string | null;
  title: string;
  description?: string | null;
  priority?: string | null;
  blocking?: boolean;
  dueAt?: string | null;
  surfaceType: ImmigrationWorkspaceRequestSurfaceType;
  infoKind?: Exclude<ImmigrationWorkspaceRequestKind, "questionnaire" | "document_upload" | "booking"> | null;
  questionnaireTemplate?: {
    id?: string | null;
    title?: string | null;
    description?: string | null;
    metadata?: JsonRecord | null;
    questions: OperatorWorkspaceQuestionInput[];
  } | null;
  documentRequirement?: {
    label?: string | null;
    acceptedTypes?: string[] | null;
    maxFiles?: number | null;
    documentClass?: string | null;
  } | null;
  infoRequest?: {
    body?: string | null;
    acknowledgementLabel?: string | null;
    acknowledgeRequired?: boolean;
    attachments?: OperatorWorkspaceAttachmentInput[] | null;
  } | null;
};

type CreateImmigrationOperatorWorkspaceRequestResult = {
  requestId: string;
  requestGroupId: string;
  portalState: ImmigrationWorkspacePublicSnapshot | null;
};

type CreateImmigrationOperatorWorkspaceNoteResult = {
  noteId: string;
  portalState: ImmigrationWorkspacePublicSnapshot | null;
};

export type CreateImmigrationOperatorWorkspaceIntakeInput = {
  blueprintId?: string | null;
  clientName: string;
  portalName?: string | null;
  principalApplicant: {
    displayName: string;
    email?: string | null;
    citizenship?: string | null;
    residenceCountry?: string | null;
    dateOfBirth?: string | null;
  };
  familyMembers?: Array<{
    roleKey: "spouse" | "child" | "dependent" | "sponsor";
    displayName: string;
    email?: string | null;
    relationshipLabel?: string | null;
    citizenship?: string | null;
    residenceCountry?: string | null;
    dateOfBirth?: string | null;
    accompanying?: boolean;
  }> | null;
  matterType?: string | null;
  pathway?: string | null;
  stream?: string | null;
  jurisdiction?: string | null;
  currentStageKey?: ImmigrationWorkspaceStageKey | null;
  riskStatus?: "watching" | "needs_attention" | "blocked" | "healthy" | null;
  verificationStatus?: "pending" | "in_review" | "verified" | null;
  deadlineAt?: string | null;
  summary?: string | null;
  contractOverrides?: ImmigrationCaseContractOverrideInput | null;
  starterPackAdjustments?: ImmigrationCaseStarterPackAdjustmentInput[] | null;
  starterSetup?: {
    requestGroupTitle?: string | null;
    requestGroupDescription?: string | null;
    launchQuestionnaire?: boolean;
    requestPrincipalPassport?: boolean;
    requestFamilyPassports?: boolean;
    requestProofOfFunds?: boolean;
    sendIdentityConfirmation?: boolean;
    offerBookingCall?: boolean;
    booking?: {
      provider?: "calendly" | "google_calendar" | "outlook_calendar" | "custom" | null;
      embedUrl?: string | null;
      eventTypeId?: string | null;
      hostName?: string | null;
      helperText?: string | null;
      bookingUrl?: string | null;
    } | null;
    initialConsultantNote?: string | null;
  } | null;
};

type CreateImmigrationOperatorWorkspaceIntakeResult = {
  portalId: string;
  portalSlug: string | null;
  matterId: string;
  operatorWorkspaceHref: string;
  publicPortalPath: string | null;
  portalState: ImmigrationWorkspacePublicSnapshot | null;
  instantiation: ImmigrationCaseInstantiationSummary | null;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : null;
}

function readPortalDescriptorSnapshot(value: unknown) {
  return readRecord(value);
}

function normalizeAnswers(value: Record<string, unknown> | null | undefined) {
  return value ?? {};
}

function slugifyIdentifier(value: string, fallback: string) {
  const normalized = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 48);
  return normalized || fallback;
}

function buildLegacyStarterPackAdjustments(args: {
  input: CreateImmigrationOperatorWorkspaceIntakeInput;
}) {
  const starterSetup = args.input.starterSetup;
  if (!starterSetup) {
    return [] as ImmigrationCaseStarterPackAdjustmentInput[];
  }

  const maybePush = (
    packSlug: string,
    enabled: boolean | undefined,
  ): ImmigrationCaseStarterPackAdjustmentInput | null => {
    if (typeof enabled !== "boolean") {
      return null;
    }
    return {
      packSlug,
      enabled,
    };
  };

  return [
    maybePush("assessment-intake-questionnaire", starterSetup.launchQuestionnaire),
    maybePush("family-intake-questionnaire", starterSetup.launchQuestionnaire),
    maybePush("assessment-principal-passport", starterSetup.requestPrincipalPassport),
    maybePush("family-principal-passport", starterSetup.requestPrincipalPassport),
    maybePush("assessment-family-passports", starterSetup.requestFamilyPassports),
    maybePush("assessment-proof-of-funds", starterSetup.requestProofOfFunds),
    maybePush("assessment-identity-confirmation", starterSetup.sendIdentityConfirmation),
    maybePush("family-identity-confirmation", starterSetup.sendIdentityConfirmation),
    maybePush("assessment-booking-call", starterSetup.offerBookingCall),
    maybePush("family-booking-call", starterSetup.offerBookingCall),
  ].filter((entry): entry is ImmigrationCaseStarterPackAdjustmentInput => entry !== null);
}

function buildContractOverrideInput(input: CreateImmigrationOperatorWorkspaceIntakeInput): ImmigrationCaseContractOverrideInput {
  return {
    matterType: readString(input.contractOverrides?.matterType) ?? readString(input.matterType),
    pathway: readString(input.contractOverrides?.pathway) ?? readString(input.pathway),
    stream: readString(input.contractOverrides?.stream) ?? readString(input.stream),
    jurisdiction: readString(input.contractOverrides?.jurisdiction) ?? readString(input.jurisdiction),
    currentStageKey: input.contractOverrides?.currentStageKey ?? input.currentStageKey ?? null,
    riskStatus: input.contractOverrides?.riskStatus ?? input.riskStatus ?? null,
    verificationStatus: input.contractOverrides?.verificationStatus ?? input.verificationStatus ?? null,
    deadlineAt: readString(input.contractOverrides?.deadlineAt) ?? readString(input.deadlineAt),
    summary: readString(input.contractOverrides?.summary) ?? readString(input.summary),
  };
}

function buildInstantiationInput(args: {
  input: CreateImmigrationOperatorWorkspaceIntakeInput;
  blueprintId: string;
  portalName: string;
  claimEmail: string | null;
}) : ImmigrationCaseInstantiationInput {
  return {
    blueprintId: args.blueprintId,
    clientName: args.input.clientName,
    portalName: args.portalName,
    claimEmail: args.claimEmail,
    principalApplicant: args.input.principalApplicant,
    familyMembers: args.input.familyMembers ?? [],
    contractOverrides: buildContractOverrideInput(args.input),
    starterPackAdjustments: args.input.starterPackAdjustments?.length
      ? args.input.starterPackAdjustments
      : buildLegacyStarterPackAdjustments({ input: args.input }),
    initialConsultantNote: readString(args.input.starterSetup?.initialConsultantNote),
  };
}

async function resolveBlueprintAndContract(args: {
  db: PortalServiceRoleDb;
  tenantId: string;
  input: CreateImmigrationOperatorWorkspaceIntakeInput;
  portalName: string;
  claimEmail: string | null;
}) {
  const requestedBlueprintId = readString(args.input.blueprintId);
  let blueprint = requestedBlueprintId
    ? await loadImmigrationCaseBlueprintById({
        db: args.db,
        tenantId: args.tenantId,
        blueprintId: requestedBlueprintId,
      })
    : null;

  if (requestedBlueprintId && !blueprint) {
    return {
      ok: false as const,
      status: 404,
      error: "The selected immigration case blueprint could not be found.",
    };
  }

  if (!blueprint) {
    const blueprints = await listImmigrationCaseBlueprints({
      db: args.db,
      tenantId: args.tenantId,
    });
    const fallbackBlueprintId = blueprints[0]?.id ?? null;
    blueprint = fallbackBlueprintId
      ? await loadImmigrationCaseBlueprintById({
          db: args.db,
          tenantId: args.tenantId,
          blueprintId: fallbackBlueprintId,
        })
      : null;
  }

  if (!blueprint) {
    return {
      ok: false as const,
      status: 409,
      error: "No active immigration case blueprint is available for this tenant.",
    };
  }

  const instantiationInput = buildInstantiationInput({
    input: args.input,
    blueprintId: blueprint.id,
    portalName: args.portalName,
    claimEmail: args.claimEmail,
  });
  const contract = resolveImmigrationCaseInstantiationContract({
    blueprint,
    input: instantiationInput,
  });

  return {
    ok: true as const,
    blueprint,
    contract,
    instantiationInput,
  };
}

function normalizeRequestSurfaceType(args: {
  kind: string;
  metadata?: JsonRecord | null;
}): ImmigrationWorkspaceRequestSurfaceType {
  const explicit = readString(args.metadata?.surfaceType);
  if (explicit === "form" || explicit === "documents" || explicit === "info") {
    return explicit;
  }

  if (args.kind === "questionnaire") {
    return "form";
  }

  if (args.kind === "document_upload") {
    return "documents";
  }

  return "info";
}

function isSupportedDocumentType(file: {
  name: string;
  type?: string | null;
}) {
  const mimeType = (file.type ?? "").toLowerCase();
  const fileName = file.name.toLowerCase();
  return mimeType.includes("pdf")
    || mimeType.startsWith("image/")
    || fileName.endsWith(".pdf")
    || fileName.endsWith(".jpg")
    || fileName.endsWith(".jpeg")
    || fileName.endsWith(".png");
}

function requiresHumanReview(documentClass: string | null) {
  const normalized = normalizeImmigrationWorkspaceDocumentClassification(documentClass);
  return normalized === "passport"
    || normalized === "id_document"
    || normalized === "police_certificate"
    || normalized === "financial_proof"
    || normalized === "immigration_form";
}

function buildFallbackImmigrationDocumentAnalysis(args: {
  fileName: string;
  classificationHint?: string | null;
}) : ImmigrationDocumentUploadAnalysis {
  const classification = normalizeImmigrationWorkspaceDocumentClassification(args.classificationHint) ?? "supporting_document";
  return {
    classification,
    classificationHint: normalizeImmigrationWorkspaceDocumentClassification(args.classificationHint),
    inferredClassification: classification === "supporting_document" ? null : classification,
    sourceKind: "unsupported",
    extractionMethod: "none",
    extractedTitle: args.fileName,
    extractedText: null,
    derivedFields: {
      classification,
      classificationHint: normalizeImmigrationWorkspaceDocumentClassification(args.classificationHint),
      inferredClassification: classification === "supporting_document" ? null : classification,
      sourceKind: "unsupported",
      extractionMethod: "none",
      canonicalAnswers: [],
      structuredFields: {},
    },
    confidence: classification === "supporting_document" ? 0.34 : 0.58,
    issuingCountry: null,
    issuedAt: null,
    expiresAt: null,
    canonicalAnswerCount: 0,
  };
}

async function analyzeStoredImmigrationDocument(args: {
  db: PortalServiceRoleDb;
  storagePath?: string | null;
  fileName: string;
  mimeType?: string | null;
  classificationHint?: string | null;
}) : Promise<ImmigrationDocumentAnalysisResult> {
  const processingFileRef = readString(args.storagePath)
    ? await getEngagementFileUrl(args.db, String(args.storagePath)).catch(() => null)
    : null;

  try {
    const analysis = await analyzeImmigrationWorkspaceDocument({
      fileName: args.fileName,
      mimeType: args.mimeType ?? null,
      classificationHint: args.classificationHint ?? null,
      processingFileRef,
    });

    return {
      analysis,
      processingFileRef,
      error: null,
    };
  } catch (error) {
    return {
      analysis: buildFallbackImmigrationDocumentAnalysis({
        fileName: args.fileName,
        classificationHint: args.classificationHint,
      }),
      processingFileRef,
      error: error instanceof Error ? error.message : "Document extraction failed.",
    };
  }
}

function buildImmigrationDocumentMetadata(args: {
  existingMetadata?: JsonRecord | null;
  uploadedVia?: "portal" | "operator";
  fileRef?: string | null;
  uploadedByUserId?: string | null;
  uploadedByLabel?: string | null;
  uploadedAt?: string | null;
  analysis: ImmigrationDocumentUploadAnalysis;
  analysisError?: string | null;
  processedAt: string;
}) {
  return {
    ...(args.existingMetadata ?? {}),
    ...(args.fileRef ? { fileRef: args.fileRef } : {}),
    ...(args.uploadedVia ? { uploadedVia: args.uploadedVia } : {}),
    ...(args.uploadedByUserId ? { uploadedByUserId: args.uploadedByUserId } : {}),
    ...(args.uploadedByLabel ? { uploadedByLabel: args.uploadedByLabel } : {}),
    ...(args.uploadedAt ? { uploadedAt: args.uploadedAt } : {}),
    extraction: {
      processedAt: args.processedAt,
      classification: args.analysis.classification,
      classificationHint: args.analysis.classificationHint,
      inferredClassification: args.analysis.inferredClassification,
      extractionMethod: args.analysis.extractionMethod,
      sourceKind: args.analysis.sourceKind,
      extractedTitle: args.analysis.extractedTitle,
      canonicalAnswerCount: args.analysis.canonicalAnswerCount,
      confidence: args.analysis.confidence,
      error: readString(args.analysisError),
    },
  } satisfies JsonRecord;
}

function applyEditedCanonicalAnswersToDerivedFields(args: {
  derivedFields: unknown;
  editedCanonicalAnswers?: readonly OperatorDocumentEditedCanonicalAnswer[] | null;
  actorUserId: string;
  actorLabel?: string | null;
  reviewedAt: string;
}) {
  const edits = (args.editedCanonicalAnswers ?? [])
    .map((entry) => {
      const canonicalPath = readString(entry.canonicalPath);
      if (!canonicalPath) {
        return null;
      }

      return {
        canonicalPath,
        value: typeof entry.value === "string" ? entry.value : "",
      };
    })
    .filter((entry): entry is OperatorDocumentEditedCanonicalAnswer => Boolean(entry));

  if (edits.length === 0) {
    return readRecord(args.derivedFields) ?? {};
  }

  const currentDerivedFields = readRecord(args.derivedFields) ?? {};
  const nextDerivedFields: JsonRecord = { ...currentDerivedFields };
  const existingCanonicalAnswers = Array.isArray(currentDerivedFields.canonicalAnswers)
    ? currentDerivedFields.canonicalAnswers
    : [];
  const canonicalAnswers = existingCanonicalAnswers.map((entry) => {
    const record = readRecord(entry);
    return record ? { ...record } : entry;
  });
  const canonicalAnswerIndexByPath = new Map<string, number>();

  canonicalAnswers.forEach((entry, index) => {
    const record = readRecord(entry);
    const canonicalPath = readString(record?.canonicalPath);
    if (canonicalPath) {
      canonicalAnswerIndexByPath.set(canonicalPath, index);
    }
  });

  const editMetadata = {
    consultantEdited: true,
    consultantEditedAt: args.reviewedAt,
    consultantEditedByUserId: args.actorUserId,
    consultantEditedByLabel: readString(args.actorLabel),
  } satisfies JsonRecord;

  edits.forEach((edit) => {
    const existingIndex = canonicalAnswerIndexByPath.get(edit.canonicalPath);
    if (typeof existingIndex === "number") {
      const existingRecord = readRecord(canonicalAnswers[existingIndex]) ?? {};
      canonicalAnswers[existingIndex] = {
        ...existingRecord,
        canonicalPath: edit.canonicalPath,
        value: edit.value,
        confidence: null,
        metadata: {
          ...(readRecord(existingRecord.metadata) ?? {}),
          ...editMetadata,
        },
      };
    } else {
      canonicalAnswers.push({
        canonicalPath: edit.canonicalPath,
        value: edit.value,
        confidence: null,
        metadata: editMetadata,
      });
    }

    const existingFlatRecord = readRecord(nextDerivedFields[edit.canonicalPath]);
    nextDerivedFields[edit.canonicalPath] = existingFlatRecord
      ? {
          ...existingFlatRecord,
          value: edit.value,
          confidence: null,
          metadata: {
            ...(readRecord(existingFlatRecord.metadata) ?? {}),
            ...editMetadata,
          },
        }
      : {
          value: edit.value,
          confidence: null,
          metadata: editMetadata,
        };
  });

  nextDerivedFields.canonicalAnswers = canonicalAnswers;
  nextDerivedFields.consultantReviewEdits = {
    editedAt: args.reviewedAt,
    editedByUserId: args.actorUserId,
    editedByLabel: readString(args.actorLabel),
    editedCanonicalPaths: edits.map((entry) => entry.canonicalPath),
  };

  return nextDerivedFields;
}

async function resolveImmigrationOperatorWorkspaceMutationSession(args: {
  db: PortalServiceRoleDb;
  portalId: string;
  tenantId: string;
}) : Promise<
  | { ok: true; session: ImmigrationOperatorWorkspaceMutationSession }
  | { ok: false; status: number; error: string }
> {
  const ensured = await ensureImmigrationWorkspaceSeedForPortal({
    db: args.db,
    portalId: args.portalId,
  });

  if (!ensured) {
    return {
      ok: false,
      status: 409,
      error: "This portal does not use the immigration workspace runtime.",
    };
  }

  const { data: matter, error: matterError } = await args.db
    .from("immigration_matters")
    .select("id, tenant_id, owner_user_id")
    .eq("portal_id", args.portalId)
    .maybeSingle();

  if (matterError || !matter?.id || !matter?.tenant_id) {
    return {
      ok: false,
      status: 500,
      error: matterError?.message || "Failed to resolve immigration matter",
    };
  }

  if (String(matter.tenant_id) !== args.tenantId) {
    return {
      ok: false,
      status: 403,
      error: "This matter does not belong to the authenticated tenant.",
    };
  }

  return {
    ok: true,
    session: {
      engagementId: args.portalId,
      matterId: String(matter.id),
      tenantId: String(matter.tenant_id),
      ownerUserId: readString(matter.owner_user_id),
    },
  };
}

async function resolveImmigrationWorkspaceEditSession(args: {
  db: PortalServiceRoleDb;
  request: NextRequest;
  slug: string;
  token?: string | null;
  invite?: string | null;
  user: Pick<User, "id" | "email">;
}) : Promise<
  | { ok: true; session: ImmigrationWorkspaceEditSession }
  | { ok: false; status: number; error: string }
> {
  const boundaryResult = await resolvePortalRouteRuntimeBoundary({
    db: args.db,
    request: args.request,
    slug: args.slug,
    token: args.token,
    invite: args.invite,
    expectedRuntimeFamily: "immigration",
    errorMessage: "This endpoint only serves immigration portals.",
    failClosedOnLookup: true,
  });

  if (!boundaryResult.ok) {
    return {
      ok: false,
      status: boundaryResult.response?.status ?? 404,
      error: "Portal not found",
    };
  }

  const access = await resolveImmigrationPublicAccessFromBoundary({
    boundary: boundaryResult.boundary,
    token: args.token,
    inviteToken: args.invite,
    pathname: args.request.nextUrl.pathname,
    expectedRuntimeFamily: "immigration",
  });

  if (!access.ok) {
    return {
      ok: false,
      status: access.status,
      error: access.error,
    };
  }

  const runtimeResult = await loadPublishedImmigrationPortalRuntimeByEngagementId({
    db: args.db,
    engagementId: access.engagement.id,
  });

  if (runtimeResult.error) {
    return {
      ok: false,
      status: 500,
      error: runtimeResult.error.message,
    };
  }

  if (!runtimeResult.data) {
    return {
      ok: false,
      status: 404,
      error: "Portal not published",
    };
  }

  const descriptor = parseImmigrationWorkspacePublishedDescriptor(runtimeResult.data.publishedSnapshot);
  if (!descriptor) {
    return {
      ok: false,
      status: 409,
      error: "This action is only available on immigration workspace v2 portals.",
    };
  }

  await ensureImmigrationWorkspaceSeedForPortal({
    db: args.db,
    portalId: access.engagement.id,
  });

  const { data: matter, error: matterError } = await args.db
    .from("immigration_matters")
    .select("id, tenant_id")
    .eq("portal_id", access.engagement.id)
    .maybeSingle();

  if (matterError || !matter?.id || !matter?.tenant_id) {
    return {
      ok: false,
      status: 500,
      error: matterError?.message || "Failed to resolve immigration matter",
    };
  }

  return {
    ok: true,
    session: {
      engagementId: access.engagement.id,
      matterId: String(matter.id),
      tenantId: String(matter.tenant_id),
      ownerUserId: readString(access.engagement.owner_id),
      descriptor,
    },
  };
}

async function createActivityEvent(args: {
  db: PortalServiceRoleDb;
  session: Pick<ImmigrationWorkspaceEditSession, "tenantId" | "engagementId" | "matterId">;
  actorId?: string | null;
  actorType: string;
  eventType: string;
  summary: string;
  personId?: string | null;
  requestId?: string | null;
  documentId?: string | null;
  payload?: JsonRecord | null;
}) {
  await args.db.from("immigration_activity_events").insert({
    tenant_id: args.session.tenantId,
    portal_id: args.session.engagementId,
    matter_id: args.session.matterId,
    person_id: args.personId ?? null,
    request_id: args.requestId ?? null,
    document_id: args.documentId ?? null,
    actor_id: args.actorId ?? null,
    actor_type: args.actorType,
    event_type: args.eventType,
    summary: args.summary,
    payload_json: args.payload ?? {},
  });
}

async function maybeCreateReviewTask(args: {
  db: PortalServiceRoleDb;
  session: Pick<ImmigrationWorkspaceEditSession, "tenantId" | "engagementId" | "matterId">;
  title: string;
  summary: string;
  priority: "normal" | "high";
  requestId?: string | null;
  documentId?: string | null;
  personId?: string | null;
  taskType: string;
}) {
  const existingTask = await args.db
    .from("immigration_review_tasks")
    .select("id")
    .eq("matter_id", args.session.matterId)
    .eq("task_type", args.taskType)
    .eq("request_id", args.requestId ?? null)
    .eq("document_id", args.documentId ?? null)
    .in("status", ["open", "in_review"])
    .maybeSingle();

  if (existingTask.data?.id || existingTask.error) {
    return existingTask.data?.id ? String(existingTask.data.id) : null;
  }

  const { data: createdTask } = await args.db
    .from("immigration_review_tasks")
    .insert({
      tenant_id: args.session.tenantId,
      matter_id: args.session.matterId,
      request_id: args.requestId ?? null,
      document_id: args.documentId ?? null,
      person_id: args.personId ?? null,
      task_type: args.taskType,
      title: args.title,
      summary: args.summary,
      priority: args.priority,
      status: "open",
    })
    .select("id")
    .single();

  return createdTask?.id ? String(createdTask.id) : null;
}

function deriveOperatorDocumentReviewState(action: OperatorDocumentReviewAction): {
  scanStatus: string;
  reviewStatus: string;
  verificationStatus: string;
  processingOutcome: ImmigrationWorkspaceDocumentOutcome;
  requestStatus: ImmigrationWorkspaceRequestStatus;
  reviewTaskStatus: "resolved" | "dismissed" | "open";
} {
  if (action === "approve") {
    return {
      scanStatus: "accepted",
      reviewStatus: "approved",
      verificationStatus: "verified",
      processingOutcome: "accepted",
      requestStatus: "done",
      reviewTaskStatus: "resolved",
    };
  }

  if (action === "reject") {
    return {
      scanStatus: "unsupported_document",
      reviewStatus: "rejected",
      verificationStatus: "rejected",
      processingOutcome: "needs_clarification",
      requestStatus: "rejected",
      reviewTaskStatus: "dismissed",
    };
  }

  return {
    scanStatus: "needs_review",
    reviewStatus: "review_needed",
    verificationStatus: "review_needed",
    processingOutcome: "needs_review",
    requestStatus: "review_needed",
    reviewTaskStatus: "open",
  };
}

async function updateDocumentReviewTasks(args: {
  db: PortalServiceRoleDb;
  session: Pick<ImmigrationWorkspaceEditSession, "tenantId" | "engagementId" | "matterId">;
  documentId: string;
  requestId?: string | null;
  personId?: string | null;
  label: string;
  action: OperatorDocumentReviewAction;
  note?: string | null;
}) {
  const now = new Date().toISOString();
  const status = deriveOperatorDocumentReviewState(args.action).reviewTaskStatus;

  if (status === "open") {
    return maybeCreateReviewTask({
      db: args.db,
      session: args.session,
      requestId: args.requestId,
      documentId: args.documentId,
      personId: args.personId,
      taskType: "document_review",
      title: `Review ${args.label}`,
      summary: "A consultant-uploaded document still needs follow-up before the matter can advance.",
      priority: "high",
    });
  }

  await args.db
    .from("immigration_review_tasks")
    .update({
      status,
      resolution_note: readString(args.note) ?? (status === "resolved"
        ? "Consultant approved the uploaded document."
        : "Consultant rejected the uploaded document."),
      updated_at: now,
    })
    .eq("matter_id", args.session.matterId)
    .eq("task_type", "document_review")
    .eq("document_id", args.documentId)
    .in("status", ["open", "in_review"]);

  return null;
}

function extractRequestIdFromTarget(targetId: string | null | undefined) {
  if (!targetId?.startsWith("request:")) {
    return null;
  }
  return targetId.slice("request:".length);
}

function normalizeQuestionnaireTemplate(
  value: unknown,
): ImmigrationWorkspaceQuestionnaireTemplate | null {
  const record = readRecord(value);
  const id = readString(record?.id);
  const title = readString(record?.title);
  if (!record || !id || !title || !Array.isArray(record.questions)) {
    return null;
  }

  return {
    id,
    title,
    description: readString(record.description),
    questions: record.questions
      .map((question) => {
        const questionRecord = readRecord(question);
        const questionId = readString(questionRecord?.id);
        const label = readString(questionRecord?.label);
        const type = readString(questionRecord?.type);
        if (!questionRecord || !questionId || !label) {
          return null;
        }
        if (type !== "text" && type !== "textarea" && type !== "date" && type !== "single_select") {
          return null;
        }
        return {
          id: questionId,
          label,
          type,
          required: Boolean(questionRecord.required),
          helpText: readString(questionRecord.helpText),
          canonicalPath: readString(questionRecord.canonicalPath),
          metadata: readRecord(questionRecord.metadata),
          options: Array.isArray(questionRecord.options)
            ? questionRecord.options
                .map((option) => {
                  const optionRecord = readRecord(option);
                  const optionId = readString(optionRecord?.id);
                  const optionLabel = readString(optionRecord?.label);
                  return optionId && optionLabel
                    ? { id: optionId, label: optionLabel }
                    : null;
                })
                .filter((option): option is { id: string; label: string } => Boolean(option))
            : [],
        };
      })
      .filter(Boolean) as ImmigrationWorkspaceQuestionnaireTemplate["questions"],
  };
}

export async function submitImmigrationWorkspaceQuestionnaire(args: {
  db: PortalServiceRoleDb;
  request: NextRequest;
  slug: string;
  token?: string | null;
  invite?: string | null;
  user: Pick<User, "id" | "email">;
  requestId: string;
  answers?: Record<string, unknown> | null;
  submissionLanguage?: string | null;
  mode: QuestionnaireMutationMode;
}) : Promise<
  | { ok: true; result: QuestionnaireMutationResult }
  | { ok: false; status: number; error: string }
> {
  const sessionResult = await resolveImmigrationWorkspaceEditSession(args);
  if (!sessionResult.ok) {
    return sessionResult;
  }

  const session = sessionResult.session;
  const { data: requestRow, error: requestError } = await args.db
    .from("immigration_requests")
    .select("id, person_id, kind, title, stage_key, blocking, priority, status, questionnaire_template_json, metadata")
    .eq("matter_id", session.matterId)
    .eq("id", args.requestId)
    .maybeSingle();

  if (requestError || !requestRow?.id || requestRow.kind !== "questionnaire") {
    return {
      ok: false,
      status: 404,
      error: "Questionnaire request not found",
    };
  }

  const now = new Date().toISOString();
  const answers = normalizeAnswers(args.answers);
  const questionnaireTemplate = normalizeQuestionnaireTemplate(requestRow.questionnaire_template_json);
  const smartIntakeMetadata = readSmartIntakeMetadata(requestRow.metadata);
  const submissionLanguage = readString(args.submissionLanguage) ?? "en";

  if (args.mode === "opened") {
    const nextStatus = requestRow.status === "requested" ? "viewed" : requestRow.status;
    await args.db
      .from("immigration_requests")
      .update({
        status: nextStatus,
        updated_at: now,
      })
      .eq("id", args.requestId);

    await createActivityEvent({
      db: args.db,
      session,
      actorId: args.user.id,
      actorType: "user",
      eventType: "request_opened",
      summary: `Opened request: ${requestRow.title}.`,
      personId: readString(requestRow.person_id),
      requestId: args.requestId,
      payload: {
        mode: "opened",
      },
    });

    return {
      ok: true,
      result: {
        kind: "opened",
        openedAt: now,
      },
    };
  }

  const submissionStatus = args.mode === "draft" ? "draft" : "submitted";
  const { data: submission } = await args.db
    .from("immigration_questionnaire_submissions")
    .insert({
      tenant_id: session.tenantId,
      matter_id: session.matterId,
      request_id: args.requestId,
      person_id: requestRow.person_id ?? null,
      status: submissionStatus,
      answers_json: answers,
      submission_language: submissionLanguage,
      submitted_by_actor_id: args.user.id,
      submitted_by_actor_type: "user",
      submitted_at: now,
      metadata: {
        source: "immigration_workspace_portal",
      },
    })
    .select("id")
    .single();

  if (submission?.id) {
    await syncImmigrationQuestionnaireCanonicalAnswers({
      db: args.db,
      tenantId: session.tenantId,
      matterId: session.matterId,
      personId: readString(requestRow.person_id),
      requestId: args.requestId,
      submissionId: String(submission.id),
      questionnaireTemplate: questionnaireTemplate,
      answers,
      submissionLanguage,
      submissionStatus,
      actorId: args.user.id,
      actorType: "user",
    });
  }

  if (args.mode === "draft") {
    const nextMetadata = smartIntakeMetadata?.isSmartIntake
      ? applySmartIntakeMetadataPatch({
          metadata: requestRow.metadata,
          patch: {
            status: "progress",
            lastActivityAt: now,
          },
        })
      : requestRow.metadata ?? {};

    await args.db
      .from("immigration_requests")
      .update({
        status: requestRow.status === "requested" || requestRow.status === "viewed"
          ? "in_progress"
          : requestRow.status,
        metadata: nextMetadata,
        last_client_response_at: now,
        updated_at: now,
      })
      .eq("id", args.requestId);

    await createActivityEvent({
      db: args.db,
      session,
      actorId: args.user.id,
      actorType: "user",
      eventType: "questionnaire_drafted",
      summary: `Saved a draft for ${requestRow.title}.`,
      personId: readString(requestRow.person_id),
      requestId: args.requestId,
      payload: {
        questionCount: questionnaireTemplate?.questions.length ?? 0,
      },
    });

    return {
      ok: true,
      result: {
        kind: "draft",
        draft: {
          requestId: args.requestId,
          updatedAt: now,
          answers,
        },
        portalState: await loadImmigrationWorkspacePublicSnapshot({
          db: args.db,
          portalId: session.engagementId,
        }),
      },
    };
  }

  const answeredCount = Object.values(answers).filter((value) => {
    if (typeof value === "string") return value.trim().length > 0;
    return value !== null && value !== undefined;
  }).length;
  if (smartIntakeMetadata?.isSmartIntake) {
    const nextMetadata = applySmartIntakeMetadataPatch({
      metadata: requestRow.metadata,
      patch: {
        status: "submitted",
        latestSubmissionId: String(submission?.id ?? ""),
        latestSubmissionLanguage: submissionLanguage,
        latestSubmittedAt: now,
        translationStatus: "pending",
        lastActivityAt: now,
      },
    });

    await args.db
      .from("immigration_requests")
      .update({
        status: "processing",
        metadata: nextMetadata,
        submitted_at: now,
        last_client_response_at: now,
        reviewed_at: null,
        updated_at: now,
      })
      .eq("id", args.requestId);

    await createActivityEvent({
      db: args.db,
      session,
      actorId: args.user.id,
      actorType: "user",
      eventType: "smart_intake_submitted",
      summary: `Submitted ${requestRow.title}.`,
      personId: readString(requestRow.person_id),
      requestId: args.requestId,
      payload: {
        answeredCount,
        submissionLanguage,
      },
    });

    await enqueueImmigrationQuestionnaireNormalizationJob(args.db, {
      tenantId: session.tenantId,
      submissionId: String(submission?.id ?? ""),
      idempotencyKey: `immigration.questionnaire.normalize:${String(submission?.id ?? "")}`,
    });

    return {
      ok: true,
      result: {
        kind: "submit",
        response: {
          id: String(submission?.id ?? `submission:${args.requestId}`),
          requestId: args.requestId,
          submittedAt: now,
          answers,
        },
        portalState: await loadImmigrationWorkspacePublicSnapshot({
          db: args.db,
          portalId: session.engagementId,
        }),
      },
    };
  }

  const requiresReview = Boolean(requestRow.blocking);
  const nextStatus: ImmigrationWorkspaceRequestStatus = requiresReview ? "review_needed" : "done";

  await args.db
    .from("immigration_requests")
    .update({
      status: nextStatus,
      submitted_at: now,
      last_client_response_at: now,
      reviewed_at: requiresReview ? null : now,
      updated_at: now,
    })
    .eq("id", args.requestId);

  await args.db.from("immigration_ai_artifacts").insert({
    tenant_id: session.tenantId,
    matter_id: session.matterId,
    request_id: args.requestId,
    artifact_type: "questionnaire_summary",
    input_refs: [`request:${args.requestId}`],
    output_json: {
      questionCount: questionnaireTemplate?.questions.length ?? 0,
      answeredCount,
      answerKeys: Object.keys(answers),
    },
    confidence: requiresReview ? 0.81 : 0.95,
    requires_review: requiresReview,
  });

  let reviewTaskId: string | null = null;
  if (requiresReview) {
    reviewTaskId = await maybeCreateReviewTask({
      db: args.db,
      session,
      requestId: args.requestId,
      personId: readString(requestRow.person_id),
      taskType: "questionnaire_review",
      title: `Review ${requestRow.title}`,
      summary: "A blocking questionnaire was submitted and needs consultant review before the case can advance.",
      priority: requestRow.priority === "high" ? "high" : "normal",
    });
  }

  await createActivityEvent({
    db: args.db,
    session,
    actorId: args.user.id,
    actorType: "user",
    eventType: "questionnaire_submitted",
    summary: `Submitted ${requestRow.title}.`,
    personId: readString(requestRow.person_id),
    requestId: args.requestId,
    payload: {
      answeredCount,
      reviewTaskId,
    },
  });

  return {
    ok: true,
    result: {
      kind: "submit",
      response: {
        id: String(submission?.id ?? `submission:${args.requestId}`),
        requestId: args.requestId,
        submittedAt: now,
        answers,
      },
      portalState: await loadImmigrationWorkspacePublicSnapshot({
        db: args.db,
        portalId: session.engagementId,
      }),
    },
  };
}

export async function uploadImmigrationWorkspaceDocument(args: {
  db: PortalServiceRoleDb;
  request: NextRequest;
  slug: string;
  token?: string | null;
  invite?: string | null;
  user: Pick<User, "id" | "email">;
  requestId: string;
  file: File;
}) : Promise<
  | { ok: true; result: DocumentUploadResult }
  | { ok: false; status: number; error: string }
> {
  const sessionResult = await resolveImmigrationWorkspaceEditSession(args);
  if (!sessionResult.ok) {
    return sessionResult;
  }

  const session = sessionResult.session;
  const { data: requestRow, error: requestError } = await args.db
    .from("immigration_requests")
    .select("id, person_id, title, document_class, kind, blocking")
    .eq("matter_id", session.matterId)
    .eq("id", args.requestId)
    .maybeSingle();

  if (requestError || !requestRow?.id || requestRow.kind !== "document_upload") {
    return {
      ok: false,
      status: 404,
      error: "Document request not found",
    };
  }

  const upload = await uploadEngagementFile(
    args.db,
    args.file,
    session.engagementId,
    "documents",
  ).catch(() => null);

  if (!upload) {
    return {
      ok: false,
      status: 500,
      error: "Failed to upload document",
    };
  }

  const now = new Date().toISOString();
  const fileRef = buildPortalDocumentAccessUrl({
    slug: args.slug,
    storagePath: upload.storagePath,
    runtimeFamily: "immigration",
  });
  const analysisResult = await analyzeStoredImmigrationDocument({
    db: args.db,
    storagePath: upload.storagePath,
    fileName: upload.fileName,
    mimeType: upload.mimeType ?? null,
    classificationHint: readString(requestRow.document_class),
  });
  const documentClassification = analysisResult.analysis.classification;
  const supportedDocument = isSupportedDocumentType({
    name: upload.fileName,
    type: upload.mimeType ?? null,
  });
  const needsReview = supportedDocument && requiresHumanReview(documentClassification);
  const processingOutcome: ImmigrationWorkspaceDocumentOutcome = !supportedDocument
    ? "unsupported_document"
    : needsReview
      ? "needs_review"
      : "accepted";
  const requestStatus: ImmigrationWorkspaceRequestStatus = !supportedDocument
    ? "rejected"
    : needsReview || Boolean(requestRow.blocking)
      ? "review_needed"
      : "done";

  const existingDocumentResult = await args.db
    .from("immigration_documents")
    .select("id")
    .eq("matter_id", session.matterId)
    .eq("request_id", args.requestId)
    .maybeSingle();

  const documentPayload = {
    tenant_id: session.tenantId,
    matter_id: session.matterId,
    person_id: requestRow.person_id ?? null,
    request_id: args.requestId,
    stage_key: "profile_preparation",
    classification: documentClassification,
    label: requestRow.title,
    storage_path: upload.storagePath,
    file_name: upload.fileName,
    content_type: upload.mimeType ?? null,
    upload_status: "uploaded",
    issuing_country: analysisResult.analysis.issuingCountry,
    issued_at: analysisResult.analysis.issuedAt,
    expires_at: analysisResult.analysis.expiresAt,
    derived_fields: analysisResult.analysis.derivedFields,
    scan_status: !supportedDocument
      ? "unsupported_document"
      : needsReview
        ? "needs_review"
        : "accepted",
    verification_status: !supportedDocument
      ? "rejected"
      : needsReview
        ? "review_needed"
        : "verified",
    review_status: !supportedDocument
      ? "rejected"
      : needsReview
        ? "review_needed"
        : "approved",
    processing_outcome: processingOutcome,
    confidence: analysisResult.analysis.confidence,
    metadata: buildImmigrationDocumentMetadata({
      fileRef,
      uploadedVia: "portal",
      uploadedAt: now,
      analysis: analysisResult.analysis,
      analysisError: analysisResult.error,
      processedAt: now,
    }),
    updated_at: now,
  };

  const documentWriteResult = existingDocumentResult.data?.id
    ? await args.db
        .from("immigration_documents")
        .update(documentPayload)
        .eq("id", existingDocumentResult.data.id)
        .select("id")
        .single()
    : await args.db
        .from("immigration_documents")
        .insert(documentPayload)
        .select("id")
        .single();

  const documentId = readString(documentWriteResult.data?.id);
  if (!documentId) {
    return {
      ok: false,
      status: 500,
      error: documentWriteResult.error?.message || "Failed to persist immigration document",
    };
  }

  await args.db
    .from("immigration_requests")
    .update({
      status: requestStatus,
      submitted_at: now,
      last_client_response_at: now,
      updated_at: now,
    })
    .eq("id", args.requestId);

  const canonicalAnswers = await syncImmigrationDocumentCanonicalAnswers({
    db: args.db,
    tenantId: session.tenantId,
    matterId: session.matterId,
    personId: readString(requestRow.person_id),
    requestId: args.requestId,
    documentId,
    derivedFields: analysisResult.analysis.derivedFields,
    documentLabel: requestRow.title,
    documentClassification,
    fileName: upload.fileName,
    confirmationState: "unconfirmed",
    actorId: args.user.id,
    actorType: "user",
  });

  await args.db.from("immigration_ai_artifacts").insert({
    tenant_id: session.tenantId,
    matter_id: session.matterId,
    request_id: args.requestId,
    document_id: documentId,
    artifact_type: "document_intake",
    input_refs: [fileRef],
    output_json: {
      classification: documentClassification,
      fileName: upload.fileName,
      contentType: upload.mimeType ?? null,
      processingOutcome,
      canonicalAnswerCount: canonicalAnswers.length,
      extraction: {
        extractionMethod: analysisResult.analysis.extractionMethod,
        sourceKind: analysisResult.analysis.sourceKind,
        extractedTitle: analysisResult.analysis.extractedTitle,
        issuingCountry: analysisResult.analysis.issuingCountry,
        issuedAt: analysisResult.analysis.issuedAt,
        expiresAt: analysisResult.analysis.expiresAt,
        inferredClassification: analysisResult.analysis.inferredClassification,
        classificationHint: analysisResult.analysis.classificationHint,
        analysisError: readString(analysisResult.error),
      },
    },
    confidence: analysisResult.analysis.confidence,
    requires_review: needsReview || !supportedDocument,
  });

  let reviewTaskId: string | null = null;
  if (needsReview || !supportedDocument) {
    reviewTaskId = await maybeCreateReviewTask({
      db: args.db,
      session,
      requestId: args.requestId,
      documentId,
      personId: readString(requestRow.person_id),
      taskType: "document_review",
      title: `Review ${requestRow.title}`,
      summary: !supportedDocument
        ? "The uploaded file is unsupported and needs manual follow-up."
        : "The uploaded document passed intake but needs consultant review before case progression.",
      priority: "high",
    });
  }

  await createActivityEvent({
    db: args.db,
    session,
    actorId: args.user.id,
    actorType: "user",
    eventType: "document_uploaded",
    summary: `Uploaded ${requestRow.title}.`,
    personId: readString(requestRow.person_id),
    requestId: args.requestId,
    documentId,
    payload: {
      processingOutcome,
      classification: documentClassification,
      canonicalAnswerCount: canonicalAnswers.length,
      fileName: upload.fileName,
      reviewTaskId,
    },
  });

  return {
    ok: true,
    result: {
      documentId,
      fileRef,
      fileName: upload.fileName,
      requestId: args.requestId,
      processingOutcome,
      requestStatus,
      portalState: await loadImmigrationWorkspacePublicSnapshot({
        db: args.db,
        portalId: session.engagementId,
      }),
    },
  };
}

export async function uploadImmigrationOperatorWorkspaceDocument(args: {
  db: PortalServiceRoleDb;
  portalId: string;
  tenantId: string;
  actorUserId: string;
  actorLabel?: string | null;
  file: File;
  requestId?: string | null;
  personId?: string | null;
  stageKey?: ImmigrationWorkspaceStageKey | null;
  label?: string | null;
  classification?: string | null;
}) : Promise<
  | { ok: true; result: OperatorDocumentUploadResult }
  | { ok: false; status: number; error: string }
> {
  const sessionResult = await resolveImmigrationOperatorWorkspaceMutationSession({
    db: args.db,
    portalId: args.portalId,
    tenantId: args.tenantId,
  });
  if (!sessionResult.ok) {
    return sessionResult;
  }

  const session = sessionResult.session;
  const linkedRequestId = readString(args.requestId);
  const requestLookup = linkedRequestId
    ? await args.db
        .from("immigration_requests")
        .select("id, person_id, stage_key, title, document_class, kind")
        .eq("matter_id", session.matterId)
        .eq("id", linkedRequestId)
        .maybeSingle()
    : { data: null, error: null };

  if (requestLookup.error) {
    return {
      ok: false,
      status: 500,
      error: requestLookup.error.message || "Failed to load the linked request.",
    };
  }

  if (linkedRequestId && (!requestLookup.data?.id || requestLookup.data.kind !== "document_upload")) {
    return {
      ok: false,
      status: 404,
      error: "Document request not found.",
    };
  }

  const upload = await uploadEngagementFile(
    args.db,
    args.file,
    session.engagementId,
    "documents",
  ).catch(() => null);

  if (!upload) {
    return {
      ok: false,
      status: 500,
      error: "Failed to upload document.",
    };
  }

  const now = new Date().toISOString();
  const analysisResult = await analyzeStoredImmigrationDocument({
    db: args.db,
    storagePath: upload.storagePath,
    fileName: upload.fileName,
    mimeType: upload.mimeType ?? null,
    classificationHint: readString(requestLookup.data?.document_class) ?? readString(args.classification),
  });
  const supportedDocument = isSupportedDocumentType({
    name: upload.fileName,
    type: upload.mimeType ?? null,
  });
  const documentLabel = readString(requestLookup.data?.title) ?? readString(args.label) ?? upload.fileName;
  const documentClassification = analysisResult.analysis.classification;
  const personId = readString(requestLookup.data?.person_id) ?? readString(args.personId);
  const stageKey = readString(requestLookup.data?.stage_key) ?? readString(args.stageKey) ?? "profile_preparation";
  const processingOutcome: ImmigrationWorkspaceDocumentOutcome = supportedDocument ? "needs_review" : "unsupported_document";
  const reviewStatus = supportedDocument ? "review_needed" : "rejected";
  const verificationStatus = supportedDocument ? "review_needed" : "rejected";
  const requestStatus: ImmigrationWorkspaceRequestStatus = supportedDocument ? "review_needed" : "rejected";

  const existingDocumentResult = linkedRequestId
    ? await args.db
        .from("immigration_documents")
        .select("id")
        .eq("matter_id", session.matterId)
        .eq("request_id", linkedRequestId)
        .maybeSingle()
    : { data: null, error: null };

  const documentPayload = {
    tenant_id: session.tenantId,
    matter_id: session.matterId,
    person_id: personId,
    request_id: linkedRequestId,
    stage_key: stageKey,
    classification: documentClassification,
    label: documentLabel,
    storage_path: upload.storagePath,
    file_name: upload.fileName,
    content_type: upload.mimeType ?? null,
    upload_status: "uploaded",
    issuing_country: analysisResult.analysis.issuingCountry,
    issued_at: analysisResult.analysis.issuedAt,
    expires_at: analysisResult.analysis.expiresAt,
    derived_fields: analysisResult.analysis.derivedFields,
    scan_status: supportedDocument ? "needs_review" : "unsupported_document",
    verification_status: verificationStatus,
    review_status: reviewStatus,
    processing_outcome: processingOutcome,
    confidence: analysisResult.analysis.confidence,
    metadata: buildImmigrationDocumentMetadata({
      uploadedVia: "operator",
      uploadedByUserId: args.actorUserId,
      uploadedByLabel: readString(args.actorLabel),
      uploadedAt: now,
      analysis: analysisResult.analysis,
      analysisError: analysisResult.error,
      processedAt: now,
    }),
    updated_at: now,
  };

  const documentWriteResult = existingDocumentResult.data?.id
    ? await args.db
        .from("immigration_documents")
        .update(documentPayload)
        .eq("id", existingDocumentResult.data.id)
        .select("id")
        .single()
    : await args.db
        .from("immigration_documents")
        .insert(documentPayload)
        .select("id")
        .single();

  const documentId = readString(documentWriteResult.data?.id);
  if (!documentId) {
    return {
      ok: false,
      status: 500,
      error: documentWriteResult.error?.message || "Failed to persist immigration document.",
    };
  }

  if (linkedRequestId) {
    await args.db
      .from("immigration_requests")
      .update({
        status: requestStatus,
        submitted_at: now,
        reviewed_at: null,
        updated_at: now,
      })
      .eq("id", linkedRequestId);
  }

  const canonicalAnswers = await syncImmigrationDocumentCanonicalAnswers({
    db: args.db,
    tenantId: session.tenantId,
    matterId: session.matterId,
    personId,
    requestId: linkedRequestId,
    documentId,
    derivedFields: analysisResult.analysis.derivedFields,
    documentLabel,
    documentClassification,
    fileName: upload.fileName,
    confirmationState: "unconfirmed",
    actorId: args.actorUserId,
    actorType: "consultant",
  });
  let contextChunkCount = 0;
  if (analysisResult.processingFileRef) {
    try {
      const contextResult = await processImmigrationDocumentContext({
        db: args.db,
        tenantId: session.tenantId,
        portalId: session.engagementId,
        matterId: session.matterId,
        personId,
        sourceDocumentId: documentId,
        fileRef: analysisResult.processingFileRef,
        label: documentLabel,
        contentType: upload.mimeType ?? null,
        documentClassification,
        portalGroup: null,
        contentOrigin: "upload",
        uploadedAt: now,
        actorType: "consultant",
      });
      contextChunkCount = contextResult.chunkCount ?? 0;
    } catch {
      // Retrieval indexing is additive for consultant uploads and should not block the document intake path.
    }
  }

  await args.db.from("immigration_ai_artifacts").insert({
    tenant_id: session.tenantId,
    matter_id: session.matterId,
    request_id: linkedRequestId,
    document_id: documentId,
    artifact_type: "document_intake",
    input_refs: [upload.storagePath],
    output_json: {
      classification: documentClassification,
      fileName: upload.fileName,
      contentType: upload.mimeType ?? null,
      processingOutcome,
      uploadedVia: "operator",
      canonicalAnswerCount: canonicalAnswers.length,
      contextChunkCount,
      contextDocumentIndexed: contextChunkCount > 0,
      extraction: {
        extractionMethod: analysisResult.analysis.extractionMethod,
        sourceKind: analysisResult.analysis.sourceKind,
        extractedTitle: analysisResult.analysis.extractedTitle,
        issuingCountry: analysisResult.analysis.issuingCountry,
        issuedAt: analysisResult.analysis.issuedAt,
        expiresAt: analysisResult.analysis.expiresAt,
        inferredClassification: analysisResult.analysis.inferredClassification,
        classificationHint: analysisResult.analysis.classificationHint,
        analysisError: readString(analysisResult.error),
      },
    },
    confidence: analysisResult.analysis.confidence,
    requires_review: true,
  });

  await maybeCreateReviewTask({
    db: args.db,
    session,
    requestId: linkedRequestId,
    documentId,
    personId,
    taskType: "document_review",
    title: `Review ${documentLabel}`,
    summary: supportedDocument
      ? "A consultant-uploaded document is ready for extraction review and canonical confirmation."
      : "The consultant-uploaded document is unsupported and needs manual follow-up.",
    priority: "high",
  });

  await createActivityEvent({
    db: args.db,
    session,
    actorId: args.actorUserId,
    actorType: "consultant",
    eventType: "operator_document_uploaded",
    summary: `Uploaded ${documentLabel}.`,
    personId,
    requestId: linkedRequestId,
    documentId,
    payload: {
      classification: documentClassification,
      processingOutcome,
      canonicalAnswerCount: canonicalAnswers.length,
      contextChunkCount,
      fileName: upload.fileName,
      actorLabel: readString(args.actorLabel),
    },
  });

  const portalState = await loadImmigrationWorkspacePublicSnapshot({
    db: args.db,
    portalId: session.engagementId,
  });
  const document = portalState?.workspace.documents.find(
    (entry: ImmigrationWorkspaceDocumentSummary) => entry.id === documentId,
  ) ?? null;

  return {
    ok: true,
    result: {
      documentId,
      document,
      requestId: linkedRequestId,
      portalState,
    },
  };
}

export async function reviewImmigrationOperatorWorkspaceDocument(args: {
  db: PortalServiceRoleDb;
  portalId: string;
  tenantId: string;
  actorUserId: string;
  actorLabel?: string | null;
  documentId: string;
  action: OperatorDocumentReviewAction;
  note?: string | null;
  editedCanonicalAnswers?: readonly OperatorDocumentEditedCanonicalAnswer[] | null;
}) : Promise<
  | { ok: true; result: OperatorDocumentReviewResult }
  | { ok: false; status: number; error: string }
> {
  const sessionResult = await resolveImmigrationOperatorWorkspaceMutationSession({
    db: args.db,
    portalId: args.portalId,
    tenantId: args.tenantId,
  });
  if (!sessionResult.ok) {
    return sessionResult;
  }

  const session = sessionResult.session;
  const { data: documentRow, error: documentError } = await args.db
    .from("immigration_documents")
    .select("id, request_id, person_id, label, classification, upload_status, file_name, derived_fields, confidence, metadata")
    .eq("matter_id", session.matterId)
    .eq("id", args.documentId)
    .maybeSingle();

  if (documentError || !documentRow?.id) {
    return {
      ok: false,
      status: 404,
      error: documentError?.message || "Document not found.",
    };
  }

  if (documentRow.upload_status !== "uploaded") {
    return {
      ok: false,
      status: 400,
      error: "Only uploaded documents can be reviewed.",
    };
  }

  const nextState = deriveOperatorDocumentReviewState(args.action);
  const now = new Date().toISOString();
  const nextDerivedFields = applyEditedCanonicalAnswersToDerivedFields({
    derivedFields: documentRow.derived_fields,
    editedCanonicalAnswers: args.editedCanonicalAnswers,
    actorUserId: args.actorUserId,
    actorLabel: args.actorLabel,
    reviewedAt: now,
  });
  const nextMetadata = {
    ...(readRecord(documentRow.metadata) ?? {}),
    review: {
      action: args.action,
      note: readString(args.note),
      reviewedAt: now,
      reviewedByUserId: args.actorUserId,
      reviewedByLabel: readString(args.actorLabel),
      editedCanonicalPaths: (args.editedCanonicalAnswers ?? []).map((entry) => entry.canonicalPath),
    },
  };

  await args.db
    .from("immigration_documents")
    .update({
      scan_status: nextState.scanStatus,
      review_status: nextState.reviewStatus,
      verification_status: nextState.verificationStatus,
      processing_outcome: nextState.processingOutcome,
      confidence: args.action === "approve"
        ? Math.max(typeof documentRow.confidence === "number" ? documentRow.confidence : 0, 0.97)
        : documentRow.confidence ?? null,
      derived_fields: nextDerivedFields,
      metadata: nextMetadata,
      updated_at: now,
    })
    .eq("id", args.documentId);

  const requestId = readString(documentRow.request_id);
  if (requestId) {
    await args.db
      .from("immigration_requests")
      .update({
        status: nextState.requestStatus,
        reviewed_at: args.action === "approve" ? now : null,
        updated_at: now,
      })
      .eq("id", requestId);
  }

  const canonicalAnswers = await syncImmigrationDocumentCanonicalAnswers({
    db: args.db,
    tenantId: session.tenantId,
    matterId: session.matterId,
    personId: readString(documentRow.person_id),
    requestId,
    documentId: String(documentRow.id),
    derivedFields: nextDerivedFields,
    documentLabel: documentRow.label,
    documentClassification: documentRow.classification,
    fileName: readString(documentRow.file_name),
    confirmationState: args.action === "approve" ? "confirmed_by_rcic" : "unconfirmed",
    actorId: args.actorUserId,
    actorType: "consultant",
  });

  await updateDocumentReviewTasks({
    db: args.db,
    session,
    documentId: String(documentRow.id),
    requestId,
    personId: readString(documentRow.person_id),
    label: documentRow.label,
    action: args.action,
    note: args.note,
  });

  await args.db.from("immigration_ai_artifacts").insert({
    tenant_id: session.tenantId,
    matter_id: session.matterId,
    request_id: requestId,
    document_id: String(documentRow.id),
    artifact_type: "document_review",
    input_refs: [`document:${documentRow.id}`],
    output_json: {
      action: args.action,
      reviewStatus: nextState.reviewStatus,
      verificationStatus: nextState.verificationStatus,
      processingOutcome: nextState.processingOutcome,
      canonicalAnswerCount: canonicalAnswers.length,
      note: readString(args.note),
      editedCanonicalPaths: (args.editedCanonicalAnswers ?? []).map((entry) => entry.canonicalPath),
    },
    confidence: args.action === "approve" ? 0.98 : 0.8,
    requires_review: args.action !== "approve",
  });

  await createActivityEvent({
    db: args.db,
    session,
    actorId: args.actorUserId,
    actorType: "consultant",
    eventType: "operator_document_reviewed",
    summary: args.action === "approve"
      ? `Approved ${documentRow.label}.`
      : args.action === "reject"
        ? `Rejected ${documentRow.label}.`
        : `Marked ${documentRow.label} for follow-up.`,
    personId: readString(documentRow.person_id),
    requestId,
    documentId: String(documentRow.id),
    payload: {
      action: args.action,
      note: readString(args.note),
      actorLabel: readString(args.actorLabel),
      canonicalAnswerCount: canonicalAnswers.length,
      editedCanonicalPaths: (args.editedCanonicalAnswers ?? []).map((entry) => entry.canonicalPath),
    },
  });

  const portalState = await loadImmigrationWorkspacePublicSnapshot({
    db: args.db,
    portalId: session.engagementId,
  });
  const document = portalState?.workspace.documents.find(
    (entry: ImmigrationWorkspaceDocumentSummary) => entry.id === String(documentRow.id),
  ) ?? null;

  return {
    ok: true,
    result: {
      document,
      canonicalAnswerCount: canonicalAnswers.length,
      portalState,
    },
  };
}

export async function reprocessImmigrationOperatorWorkspaceDocuments(args: {
  db: PortalServiceRoleDb;
  portalId: string;
  tenantId: string;
  actorUserId: string;
  actorLabel?: string | null;
  canonicalPaths?: readonly string[] | null;
}) : Promise<
  | { ok: true; result: OperatorDocumentReprocessResult }
  | { ok: false; status: number; error: string }
> {
  const sessionResult = await resolveImmigrationOperatorWorkspaceMutationSession({
    db: args.db,
    portalId: args.portalId,
    tenantId: args.tenantId,
  });
  if (!sessionResult.ok) {
    return sessionResult;
  }

  const session = sessionResult.session;
  const { data, error } = await args.db
    .from("immigration_documents")
    .select("id, request_id, person_id, label, classification, upload_status, review_status, verification_status, processing_outcome, file_name, storage_path, content_type, derived_fields, metadata")
    .eq("matter_id", session.matterId)
    .eq("upload_status", "uploaded")
    .order("updated_at", { ascending: false });

  if (error) {
    return {
      ok: false,
      status: 500,
      error: error.message || "Failed to load matter documents.",
    };
  }

  const canonicalPathFilter = new Set(
    (args.canonicalPaths ?? [])
      .map((entry) => readString(entry))
      .filter((entry): entry is string => Boolean(entry)),
  );

  const uploadedDocuments = ((data ?? []) as Array<{
    id: string;
    request_id?: string | null;
    person_id?: string | null;
    label: string;
    classification: string;
    upload_status: string;
    review_status?: string | null;
    verification_status?: string | null;
    processing_outcome?: ImmigrationWorkspaceDocumentOutcome | null;
    file_name?: string | null;
    storage_path?: string | null;
    content_type?: string | null;
    derived_fields?: unknown;
    metadata?: JsonRecord | null;
  }>).filter((document) => document.upload_status === "uploaded");

  const relevantDocuments = canonicalPathFilter.size > 0
    ? uploadedDocuments.filter((document) => (
        buildDocumentCanonicalAnswerWrites({
          documentId: String(document.id),
          documentLabel: document.label,
          documentClassification: document.classification,
          fileName: readString(document.file_name),
          derivedFields: document.derived_fields,
        }).some((write) => canonicalPathFilter.has(write.canonicalPath))
      ))
    : uploadedDocuments;

  const documentsToProcess = relevantDocuments.length > 0 ? relevantDocuments : uploadedDocuments;
  const processedDocumentIds: string[] = [];
  let contextDocumentCount = 0;
  let contextChunkCount = 0;
  const now = new Date().toISOString();

  for (const documentRow of documentsToProcess) {
    const fileName = readString(documentRow.file_name) ?? documentRow.label;
    const analysisResult = await analyzeStoredImmigrationDocument({
      db: args.db,
      storagePath: readString(documentRow.storage_path),
      fileName,
      mimeType: readString(documentRow.content_type),
      classificationHint: readString(documentRow.classification),
    });

    await args.db
      .from("immigration_documents")
      .update({
        classification: analysisResult.analysis.classification,
        issuing_country: analysisResult.analysis.issuingCountry,
        issued_at: analysisResult.analysis.issuedAt,
        expires_at: analysisResult.analysis.expiresAt,
        derived_fields: analysisResult.analysis.derivedFields,
        confidence: analysisResult.analysis.confidence,
        metadata: buildImmigrationDocumentMetadata({
          existingMetadata: readRecord(documentRow.metadata),
          analysis: analysisResult.analysis,
          analysisError: analysisResult.error,
          processedAt: now,
        }),
        updated_at: now,
      })
      .eq("id", documentRow.id);

    await syncImmigrationDocumentCanonicalAnswers({
      db: args.db,
      tenantId: session.tenantId,
      matterId: session.matterId,
      personId: readString(documentRow.person_id),
      requestId: readString(documentRow.request_id),
      documentId: String(documentRow.id),
      derivedFields: analysisResult.analysis.derivedFields,
      documentLabel: documentRow.label,
      documentClassification: analysisResult.analysis.classification,
      fileName,
      confirmationState: documentRow.review_status === "approved" ? "confirmed_by_rcic" : "unconfirmed",
      actorId: args.actorUserId,
      actorType: "consultant",
    });

    if (analysisResult.processingFileRef) {
      try {
        const contextResult = await processImmigrationDocumentContext({
          db: args.db,
          tenantId: session.tenantId,
          portalId: session.engagementId,
          matterId: session.matterId,
          personId: readString(documentRow.person_id),
          sourceDocumentId: String(documentRow.id),
          fileRef: analysisResult.processingFileRef,
          label: documentRow.label,
          contentType: readString(documentRow.content_type),
          documentClassification: analysisResult.analysis.classification,
          portalGroup: null,
          contentOrigin: "upload",
          uploadedAt: readString(readRecord(documentRow.metadata)?.uploadedAt) ?? now,
          actorType: "consultant",
        });

        contextDocumentCount += 1;
        contextChunkCount += contextResult.chunkCount ?? 0;
      } catch {
        // Context indexing is additive for retrieval and should not block canonical-bank refresh.
      }
    }

    await args.db.from("immigration_ai_artifacts").insert({
      tenant_id: session.tenantId,
      matter_id: session.matterId,
      request_id: readString(documentRow.request_id),
      document_id: String(documentRow.id),
      artifact_type: "document_reprocess",
      input_refs: [`document:${documentRow.id}`],
      output_json: {
        classification: analysisResult.analysis.classification,
        canonicalAnswerCount: analysisResult.analysis.canonicalAnswerCount,
        contextDocumentIndexed: Boolean(analysisResult.processingFileRef),
        actorLabel: readString(args.actorLabel),
      },
      confidence: analysisResult.analysis.confidence,
      requires_review: documentRow.review_status !== "approved",
    });

    processedDocumentIds.push(String(documentRow.id));
  }

  await createActivityEvent({
    db: args.db,
    session,
    actorId: args.actorUserId,
    actorType: "consultant",
    eventType: "operator_documents_reprocessed",
    summary: processedDocumentIds.length > 0
      ? `Reprocessed ${processedDocumentIds.length} matter document${processedDocumentIds.length === 1 ? "" : "s"} for form generation.`
      : "Attempted to reprocess matter documents for form generation.",
    payload: {
      documentIds: processedDocumentIds,
      canonicalPathCount: canonicalPathFilter.size,
      actorLabel: readString(args.actorLabel),
    },
  });

  return {
    ok: true,
    result: {
      documentCount: processedDocumentIds.length,
      contextDocumentCount,
      contextChunkCount,
      portalState: await loadImmigrationWorkspacePublicSnapshot({
        db: args.db,
        portalId: session.engagementId,
      }),
    },
  };
}

export async function processImmigrationWorkspaceDocument(args: {
  db: PortalServiceRoleDb;
  request: NextRequest;
  slug: string;
  token?: string | null;
  invite?: string | null;
  user: Pick<User, "id" | "email">;
  requestId?: string | null;
  documentId?: string | null;
}) : Promise<
  | { ok: true; result: DocumentProcessResult }
  | { ok: false; status: number; error: string }
> {
  const sessionResult = await resolveImmigrationWorkspaceEditSession(args);
  if (!sessionResult.ok) {
    return sessionResult;
  }

  const session = sessionResult.session;
  const documentLookup = args.documentId
    ? await args.db
        .from("immigration_documents")
        .select("id, request_id, person_id, label, classification, upload_status, review_status, verification_status, processing_outcome, file_name, storage_path, expires_at, content_type, derived_fields, metadata")
        .eq("matter_id", session.matterId)
        .eq("id", args.documentId)
        .maybeSingle()
    : args.requestId
      ? await args.db
          .from("immigration_documents")
          .select("id, request_id, person_id, label, classification, upload_status, review_status, verification_status, processing_outcome, file_name, storage_path, expires_at, content_type, derived_fields, metadata")
          .eq("matter_id", session.matterId)
          .eq("request_id", args.requestId)
          .maybeSingle()
      : { data: null, error: { message: "A documentId or requestId is required." } };

  if (documentLookup.error || !documentLookup.data?.id) {
    return {
      ok: false,
      status: 404,
      error: documentLookup.error?.message || "Document not found",
    };
  }

  const documentRow = documentLookup.data;
  if (documentRow.upload_status !== "uploaded") {
    return {
      ok: false,
      status: 400,
      error: "This document has not been uploaded yet.",
    };
  }

  const now = new Date().toISOString();
  const analysisResult = await analyzeStoredImmigrationDocument({
    db: args.db,
    storagePath: readString(documentRow.storage_path),
    fileName: readString(documentRow.file_name) ?? documentRow.label,
    mimeType: readString(documentRow.content_type),
    classificationHint: readString(documentRow.classification),
  });
  const documentClassification = analysisResult.analysis.classification;
  const supportedDocument = isSupportedDocumentType({
    name: readString(documentRow.file_name) ?? documentRow.label,
    type: readString(documentRow.content_type),
  });
  const needsReview = supportedDocument && requiresHumanReview(documentClassification);
  const processingOutcome: ImmigrationWorkspaceDocumentOutcome = !supportedDocument
    ? "unsupported_document"
    : needsReview
      ? "needs_review"
      : "accepted";

  await args.db
    .from("immigration_documents")
    .update({
      classification: documentClassification,
      processing_outcome: processingOutcome,
      issuing_country: analysisResult.analysis.issuingCountry,
      issued_at: analysisResult.analysis.issuedAt,
      expires_at: analysisResult.analysis.expiresAt,
      derived_fields: analysisResult.analysis.derivedFields,
      scan_status: !supportedDocument
        ? "unsupported_document"
        : needsReview
          ? "needs_review"
          : "accepted",
      verification_status: !supportedDocument
        ? "rejected"
        : needsReview
          ? "review_needed"
          : "verified",
      review_status: !supportedDocument
        ? "rejected"
        : needsReview
          ? "review_needed"
          : "approved",
      confidence: analysisResult.analysis.confidence,
      metadata: buildImmigrationDocumentMetadata({
        existingMetadata: readRecord(documentRow.metadata),
        analysis: analysisResult.analysis,
        analysisError: analysisResult.error,
        processedAt: now,
      }),
      updated_at: now,
    })
    .eq("id", documentRow.id);

  if (documentRow.request_id) {
    await args.db
      .from("immigration_requests")
      .update({
        status: !supportedDocument
          ? "rejected"
          : needsReview
            ? "review_needed"
            : "done",
        updated_at: now,
        reviewed_at: !needsReview && supportedDocument ? now : null,
      })
      .eq("id", documentRow.request_id);
  }

  const canonicalAnswers = await syncImmigrationDocumentCanonicalAnswers({
    db: args.db,
    tenantId: session.tenantId,
    matterId: session.matterId,
    personId: readString(documentRow.person_id),
    requestId: readString(documentRow.request_id),
    documentId: String(documentRow.id),
    derivedFields: analysisResult.analysis.derivedFields,
    documentLabel: documentRow.label,
    documentClassification,
    fileName: readString(documentRow.file_name),
    actorId: args.user.id,
    actorType: "user",
  });

  let contextChunkCount = 0;
  if (analysisResult.processingFileRef) {
    try {
      const contextResult = await processImmigrationDocumentContext({
        db: args.db,
        tenantId: session.tenantId,
        portalId: session.engagementId,
        matterId: session.matterId,
        personId: readString(documentRow.person_id),
        sourceDocumentId: String(documentRow.id),
        fileRef: analysisResult.processingFileRef,
        label: documentRow.label,
        contentType: readString(documentRow.content_type),
        documentClassification,
        portalGroup: null,
        contentOrigin: "upload",
        uploadedAt: readString(readRecord(documentRow.metadata)?.uploadedAt) ?? now,
        actorType: "user",
      });
      contextChunkCount = contextResult.chunkCount ?? 0;
    } catch {
      contextChunkCount = 0;
    }
  }

  await args.db.from("immigration_ai_artifacts").insert({
    tenant_id: session.tenantId,
    matter_id: session.matterId,
    request_id: documentRow.request_id ?? null,
    document_id: documentRow.id,
    artifact_type: "document_processing",
    input_refs: [
      readString(documentRow.storage_path)
        ? buildPortalDocumentAccessUrl({
            slug: args.slug,
            storagePath: String(documentRow.storage_path),
            runtimeFamily: "immigration",
          })
        : `document:${documentRow.id}`,
    ],
    output_json: {
      classification: documentClassification,
      processingOutcome,
      canonicalAnswerCount: canonicalAnswers.length,
      contextChunkCount,
      extraction: {
        extractionMethod: analysisResult.analysis.extractionMethod,
        sourceKind: analysisResult.analysis.sourceKind,
        extractedTitle: analysisResult.analysis.extractedTitle,
        issuingCountry: analysisResult.analysis.issuingCountry,
        issuedAt: analysisResult.analysis.issuedAt,
        expiresAt: analysisResult.analysis.expiresAt,
        inferredClassification: analysisResult.analysis.inferredClassification,
        classificationHint: analysisResult.analysis.classificationHint,
        analysisError: readString(analysisResult.error),
      },
    },
    confidence: analysisResult.analysis.confidence,
    requires_review: needsReview || !supportedDocument,
  });

  if (needsReview || !supportedDocument) {
    await maybeCreateReviewTask({
      db: args.db,
      session,
      requestId: readString(documentRow.request_id),
      documentId: String(documentRow.id),
      personId: readString(documentRow.person_id),
      taskType: "document_review",
      title: `Review ${documentRow.label}`,
      summary: "A processed immigration document needs operator confirmation before the matter can continue.",
      priority: "high",
    });
  }

  await createActivityEvent({
    db: args.db,
    session,
    actorId: args.user.id,
    actorType: "user",
    eventType: "document_processed",
    summary: `Processed ${documentRow.label}.`,
    personId: readString(documentRow.person_id),
    requestId: readString(documentRow.request_id),
    documentId: String(documentRow.id),
    payload: {
      processingOutcome,
      classification: documentClassification,
      canonicalAnswerCount: canonicalAnswers.length,
    },
  });

  const portalState = await loadImmigrationWorkspacePublicSnapshot({
    db: args.db,
    portalId: session.engagementId,
  });
  const updatedDocument = portalState?.workspace.documents.find(
    (document: ImmigrationWorkspaceDocumentSummary) => document.id === String(documentRow.id),
  ) ?? null;

  return {
    ok: true,
    result: {
      document: updatedDocument,
      portalState,
    },
  };
}

export async function acknowledgeImmigrationWorkspaceRequest(args: {
  db: PortalServiceRoleDb;
  request: NextRequest;
  slug: string;
  token?: string | null;
  invite?: string | null;
  user: Pick<User, "id" | "email">;
  requestId: string;
}) : Promise<
  | { ok: true; result: RequestAcknowledgementResult }
  | { ok: false; status: number; error: string }
> {
  const sessionResult = await resolveImmigrationWorkspaceEditSession(args);
  if (!sessionResult.ok) {
    return sessionResult;
  }

  const session = sessionResult.session;
  const { data: requestRow, error: requestError } = await args.db
    .from("immigration_requests")
    .select("id, person_id, kind, title, status, metadata")
    .eq("matter_id", session.matterId)
    .eq("id", args.requestId)
    .maybeSingle();

  if (requestError || !requestRow?.id) {
    return {
      ok: false,
      status: 404,
      error: "Request not found",
    };
  }

  const surfaceType = normalizeRequestSurfaceType({
    kind: requestRow.kind,
    metadata: readRecord(requestRow.metadata),
  });
  if (surfaceType !== "info" || requestRow.kind === "booking") {
    return {
      ok: false,
      status: 400,
      error: "Only info requests can be acknowledged from this surface.",
    };
  }

  const now = new Date().toISOString();
  const updatePayload: Record<string, unknown> = {
    status: "done",
    submitted_at: now,
    reviewed_at: now,
    last_client_response_at: now,
    updated_at: now,
  };

  await args.db
    .from("immigration_requests")
    .update(updatePayload)
    .eq("id", args.requestId);

  await createActivityEvent({
    db: args.db,
    session,
    actorId: args.user.id,
    actorType: "user",
    eventType: "request_acknowledged",
    summary: `Acknowledged ${requestRow.title}.`,
    personId: readString(requestRow.person_id),
    requestId: args.requestId,
    payload: {
      previousStatus: requestRow.status,
      surfaceType,
    },
  });

  return {
    ok: true,
    result: {
      requestId: args.requestId,
      status: "done",
      acknowledgedAt: now,
      portalState: await loadImmigrationWorkspacePublicSnapshot({
        db: args.db,
        portalId: session.engagementId,
      }),
    },
  };
}

export async function recordImmigrationWorkspaceBookingAction(args: {
  db: PortalServiceRoleDb;
  request: NextRequest;
  slug: string;
  token?: string | null;
  invite?: string | null;
  user: Pick<User, "id" | "email">;
  appointmentId?: string | null;
  requestId?: string | null;
  status: BookingMutationStatus;
  startsAt?: string | null;
  locationLabel?: string | null;
  hostName?: string | null;
  bookingUrl?: string | null;
}) : Promise<
  | { ok: true; result: BookingMutationResult }
  | { ok: false; status: number; error: string }
> {
  const sessionResult = await resolveImmigrationWorkspaceEditSession(args);
  if (!sessionResult.ok) {
    return sessionResult;
  }

  const session = sessionResult.session;
  const appointmentLookup = args.appointmentId
    ? await args.db
        .from("immigration_appointments")
        .select("id, request_id, title, appointment_type, status, scheduled_at, location_label, booking_url")
        .eq("matter_id", session.matterId)
        .eq("id", args.appointmentId)
        .maybeSingle()
    : args.requestId
      ? await args.db
          .from("immigration_appointments")
          .select("id, request_id, title, appointment_type, status, scheduled_at, location_label, booking_url")
          .eq("matter_id", session.matterId)
          .eq("request_id", args.requestId)
          .maybeSingle()
      : { data: null, error: null };

  if (appointmentLookup.error) {
    return {
      ok: false,
      status: 500,
      error: appointmentLookup.error.message || "Failed to load booking state",
    };
  }

  const resolvedRequestId = readString(appointmentLookup.data?.request_id) ?? readString(args.requestId);
  const requestLookup = resolvedRequestId
    ? await args.db
        .from("immigration_requests")
        .select("id, person_id, title, metadata")
        .eq("matter_id", session.matterId)
        .eq("id", resolvedRequestId)
        .maybeSingle()
    : { data: null, error: null };

  if (requestLookup.error) {
    return {
      ok: false,
      status: 500,
      error: requestLookup.error.message || "Failed to load booking request",
    };
  }

  const appointmentStatus = args.status === "confirmed" ? "scheduled" : "reschedule_requested";
  const now = new Date().toISOString();
  const scheduledAt = readString(args.startsAt) ?? readString(appointmentLookup.data?.scheduled_at);
  const locationLabel = readString(args.locationLabel) ?? readString(appointmentLookup.data?.location_label) ?? "Virtual";
  const bookingUrl = readString(args.bookingUrl) ?? readString(appointmentLookup.data?.booking_url);
  const title = readString(appointmentLookup.data?.title) ?? readString(requestLookup.data?.title) ?? "Case consultation";
  const appointmentType = readString(appointmentLookup.data?.appointment_type) ?? "consultation";

  const appointmentWritePayload = {
    tenant_id: session.tenantId,
    matter_id: session.matterId,
    request_id: resolvedRequestId ?? null,
    title,
    appointment_type: appointmentType,
    status: appointmentStatus,
    scheduled_at: scheduledAt,
    location_label: locationLabel,
    booking_url: bookingUrl,
  };

  const appointmentWriteResult = appointmentLookup.data?.id
    ? await args.db
        .from("immigration_appointments")
        .update({
          status: appointmentStatus,
          scheduled_at: scheduledAt,
          location_label: locationLabel,
          booking_url: bookingUrl,
        })
        .eq("id", appointmentLookup.data.id)
        .select("id")
        .single()
    : await args.db
        .from("immigration_appointments")
        .insert(appointmentWritePayload)
        .select("id")
        .single();

  const appointmentId = readString(appointmentWriteResult.data?.id);
  if (!appointmentId) {
    return {
      ok: false,
      status: 500,
      error: appointmentWriteResult.error?.message || "Failed to persist appointment",
    };
  }

  if (resolvedRequestId) {
    await args.db
      .from("immigration_requests")
      .update({
        status: args.status === "confirmed" ? "done" : "in_progress",
        submitted_at: args.status === "confirmed" ? now : null,
        reviewed_at: args.status === "confirmed" ? now : null,
        last_client_response_at: now,
        updated_at: now,
      })
      .eq("id", resolvedRequestId);
  }

  await createActivityEvent({
    db: args.db,
    session,
    actorId: args.user.id,
    actorType: "user",
    eventType: args.status === "confirmed" ? "booking_confirmed" : "booking_rescheduled",
    summary: args.status === "confirmed"
      ? `Confirmed ${title}.`
      : `Requested a new time for ${title}.`,
    personId: readString(requestLookup.data?.person_id),
    requestId: resolvedRequestId,
    payload: {
      appointmentId,
      startsAt: scheduledAt,
      locationLabel,
      hostName: readString(args.hostName),
      bookingUrl,
      provider: readString(readRecord(readRecord(requestLookup.data?.metadata)?.booking)?.provider),
    },
  });

  return {
    ok: true,
    result: {
      appointmentId,
      requestId: resolvedRequestId ?? null,
      status: args.status,
      scheduledAt,
      portalState: await loadImmigrationWorkspacePublicSnapshot({
        db: args.db,
        portalId: session.engagementId,
      }),
    },
  };
}

export async function previewImmigrationOperatorWorkspaceIntake(args: {
  db: PortalServiceRoleDb;
  context: Pick<TenantMembershipContext, "tenant" | "user">;
  input: CreateImmigrationOperatorWorkspaceIntakeInput;
}) : Promise<
  | { ok: true; result: PreviewImmigrationOperatorWorkspaceIntakeResult }
  | { ok: false; status: number; error: string }
> {
  const clientName = readString(args.input.clientName);
  const principalName = readString(args.input.principalApplicant.displayName);

  if (!clientName) {
    return {
      ok: false,
      status: 400,
      error: "Client name is required.",
    };
  }

  if (!principalName) {
    return {
      ok: false,
      status: 400,
      error: "Principal applicant name is required.",
    };
  }

  const portalName = readString(args.input.portalName) ?? `${clientName} Immigration Workspace`;
  const claimEmail = readString(args.input.principalApplicant.email);
  const contractResult = await resolveBlueprintAndContract({
    db: args.db,
    tenantId: args.context.tenant.id,
    input: args.input,
    portalName,
    claimEmail,
  });

  if (!contractResult.ok) {
    return contractResult;
  }

  return {
    ok: true,
    result: {
      blueprint: contractResult.blueprint.title,
      preview: buildImmigrationCaseInstantiationPreview(contractResult.contract),
    },
  };
}

export async function createImmigrationOperatorWorkspaceIntake(args: {
  db: PortalServiceRoleDb;
  context: Pick<TenantMembershipContext, "tenant" | "user">;
  input: CreateImmigrationOperatorWorkspaceIntakeInput;
}) : Promise<
  | { ok: true; result: CreateImmigrationOperatorWorkspaceIntakeResult }
  | { ok: false; status: number; error: string }
> {
  const clientName = readString(args.input.clientName);
  const principalName = readString(args.input.principalApplicant.displayName);
  if (!clientName) {
    return {
      ok: false,
      status: 400,
      error: "Client name is required.",
    };
  }

  if (!principalName) {
    return {
      ok: false,
      status: 400,
      error: "Principal applicant name is required.",
    };
  }

  const { data: templateRow, error: templateError } = await args.db
    .from("portal_templates")
    .select("id, active_published_version_id")
    .eq("tenant_id", args.context.tenant.id)
    .eq("slug", "startup_portfolio")
    .maybeSingle();

  if (templateError) {
    return {
      ok: false,
      status: 500,
      error: templateError.message || "Failed to load the immigration workspace template.",
    };
  }

  const portalTemplateId = readString(templateRow?.id);
  const portalTemplateVersionId = readString(templateRow?.active_published_version_id);
  if (!portalTemplateId || !portalTemplateVersionId) {
    return {
      ok: false,
      status: 409,
      error: "No published immigration workspace template is available for this tenant.",
    };
  }

  const { data: operatorProfile } = await args.db
    .from("profiles")
    .select("full_name")
    .eq("id", args.context.user.id)
    .maybeSingle();

  const operatorDisplayName = readString(operatorProfile?.full_name)
    ?? readString(args.context.user.email)
    ?? "Consultant";
  const portalName = readString(args.input.portalName) ?? `${clientName} Immigration Workspace`;
  const claimEmail = readString(args.input.principalApplicant.email);

  const portal = await createTenantPortal({
    db: args.db,
    context: args.context,
    name: portalName,
    clientName,
    initialPhase: "intake",
    source: "immigration_operator_intake",
    portalTemplateId,
    portalTemplateVersionId,
    ownerName: operatorDisplayName,
    ownerEmail: readString(args.context.user.email),
  });

  const portalRecord = portal as Record<string, unknown>;
  const portalId = readString(portalRecord.id);
  if (!portalId) {
    return {
      ok: false,
      status: 500,
      error: "Portal was created but its identifier could not be resolved.",
    };
  }

  const baseDescriptor = parseImmigrationWorkspacePublishedDescriptor(
    readPortalDescriptorSnapshot(portalRecord.published_runtime_json)
      ?? readPortalDescriptorSnapshot(portalRecord.portal_state),
  );

  if (!baseDescriptor) {
    return {
      ok: false,
      status: 500,
      error: "Portal was created without a valid immigration runtime descriptor.",
    };
  }

  const publishedDescriptor = {
    ...baseDescriptor,
    publishedAt: new Date().toISOString(),
    claimEmail,
    portalSummary: {
      portalName,
      clientName,
      ownerName: operatorDisplayName,
    },
  };

  const { error: descriptorUpdateError } = await args.db
    .from("engagements")
    .update(buildFounderPortalStateUpdateColumns({
      portalState: publishedDescriptor,
      portalName,
    }))
    .eq("tenant_id", args.context.tenant.id)
    .eq("id", portalId);

  if (descriptorUpdateError) {
    return {
      ok: false,
      status: 500,
      error: descriptorUpdateError.message || "Failed to update the immigration runtime descriptor.",
    };
  }

  const contractResult = await resolveBlueprintAndContract({
    db: args.db,
    tenantId: args.context.tenant.id,
    input: args.input,
    portalName,
    claimEmail,
  });
  if (!contractResult.ok) {
    return contractResult;
  }

  const instantiationInsert = await args.db
    .from("immigration_case_instantiations")
    .insert({
      tenant_id: args.context.tenant.id,
      portal_id: portalId,
      blueprint_id: contractResult.blueprint.id,
      blueprint_version: contractResult.blueprint.version,
      operator_user_id: args.context.user.id,
      resolved_contract_json: contractResult.contract,
      public_contract_json: {},
    })
    .select("id, created_at")
    .single();

  if (instantiationInsert.error || !instantiationInsert.data?.id) {
    return {
      ok: false,
      status: 500,
      error: instantiationInsert.error?.message || "Failed to persist the immigration case instantiation contract.",
    };
  }

  const instantiationSummary = toImmigrationCaseInstantiationSummary({
    instantiationId: String(instantiationInsert.data.id),
    instantiatedAt: readString(instantiationInsert.data.created_at) ?? new Date().toISOString(),
    contract: contractResult.contract,
  });

  await args.db
    .from("immigration_case_instantiations")
    .update({
      public_contract_json: instantiationSummary,
    })
    .eq("id", instantiationSummary.instantiationId);

  const matterId = await seedImmigrationWorkspaceForPortal({
    db: args.db,
    tenantId: args.context.tenant.id,
    portalId,
    instantiationId: instantiationSummary.instantiationId,
    instantiationContract: contractResult.contract,
    portalName,
    clientName,
    claimEmail,
    ownerUserId: args.context.user.id,
    ownerName: operatorDisplayName,
    matterType: readString(args.input.matterType),
    pathway: readString(args.input.pathway),
    stream: readString(args.input.stream),
    jurisdiction: readString(args.input.jurisdiction),
    currentStageKey: args.input.currentStageKey ?? null,
    riskStatus: args.input.riskStatus ?? null,
    verificationStatus: args.input.verificationStatus ?? null,
    deadlineAt: readString(args.input.deadlineAt),
    summary: readString(args.input.summary),
    people: [
      {
        roleKey: "principal_applicant",
        displayName: principalName,
        email: claimEmail,
        citizenship: readString(args.input.principalApplicant.citizenship),
        residenceCountry: readString(args.input.principalApplicant.residenceCountry),
        dateOfBirth: readString(args.input.principalApplicant.dateOfBirth),
        relationshipLabel: "Principal applicant",
        accompanying: true,
        isPrimaryContact: true,
        caseRoleKey: "principal_applicant",
      },
      ...((args.input.familyMembers ?? [])
        .map((member) => {
          const displayName = readString(member.displayName);
          if (!displayName) {
            return null;
          }

          return {
            roleKey: member.roleKey,
            displayName,
            email: readString(member.email),
            relationshipLabel: readString(member.relationshipLabel),
            citizenship: readString(member.citizenship),
            residenceCountry: readString(member.residenceCountry),
            dateOfBirth: readString(member.dateOfBirth),
            accompanying: member.accompanying !== false,
            isPrimaryContact: false,
            caseRoleKey: member.roleKey,
          };
        })
        .filter((member): member is NonNullable<typeof member> => Boolean(member))),
    ],
    starterSetup: args.input.starterSetup ?? null,
  });

  const portalSlug = readString(portalRecord.slug);
  const publicPortalPath = portalSlug
    ? buildPublicPortalPagePath({
        runtimeFamily: "immigration",
        slug: portalSlug,
      })
    : null;

  return {
    ok: true,
    result: {
      portalId,
      portalSlug,
      matterId,
      operatorWorkspaceHref: `/dashboard/portal-preview/${portalId}`,
      publicPortalPath,
      portalState: await loadImmigrationWorkspacePublicSnapshot({
        db: args.db,
        portalId,
      }),
      instantiation: instantiationSummary,
    },
  };
}

export async function createImmigrationOperatorWorkspaceRequest(args: {
  db: PortalServiceRoleDb;
  portalId: string;
  tenantId: string;
  actorUserId: string;
  actorLabel?: string | null;
  input: CreateImmigrationOperatorWorkspaceRequestInput;
}) : Promise<
  | { ok: true; result: CreateImmigrationOperatorWorkspaceRequestResult }
  | { ok: false; status: number; error: string }
> {
  const sessionResult = await resolveImmigrationOperatorWorkspaceMutationSession({
    db: args.db,
    portalId: args.portalId,
    tenantId: args.tenantId,
  });
  if (!sessionResult.ok) {
    return sessionResult;
  }

  const session = sessionResult.session;
  const stageKey = args.input.stageKey;
  const title = readString(args.input.title);
  if (!title) {
    return {
      ok: false,
      status: 400,
      error: "Request title is required.",
    };
  }

  let requestGroupId = readString(args.input.requestGroupId);
  if (requestGroupId) {
    const existingGroup = await args.db
      .from("immigration_request_groups")
      .select("id")
      .eq("matter_id", session.matterId)
      .eq("id", requestGroupId)
      .maybeSingle();

    if (!existingGroup.data?.id) {
      requestGroupId = null;
    }
  }

  if (!requestGroupId) {
    const groupTitle = readString(args.input.requestGroupTitle)
      ?? `${stageKey.replace(/_/g, " ").replace(/\b\w/g, (character) => character.toUpperCase())} requirements`;
    const groupInsert = await args.db
      .from("immigration_request_groups")
      .insert({
        tenant_id: session.tenantId,
        matter_id: session.matterId,
        stage_key: stageKey,
        title: groupTitle,
        description: readString(args.input.requestGroupDescription),
        status: "open",
      })
      .select("id")
      .single();

    if (groupInsert.error || !groupInsert.data?.id) {
      return {
        ok: false,
        status: 500,
        error: groupInsert.error?.message || "Failed to create request group.",
      };
    }

    requestGroupId = String(groupInsert.data.id);
  }

  const questionnaireTemplateSource = readRecord(args.input.questionnaireTemplate as unknown);
  const questionnaireTemplate = args.input.surfaceType === "form"
    ? {
        id: readString(args.input.questionnaireTemplate?.id) ?? `questionnaire_${slugifyIdentifier(title, "request")}`,
        title: readString(args.input.questionnaireTemplate?.title) ?? title,
        description: readString(args.input.questionnaireTemplate?.description) ?? readString(args.input.description),
        metadata: readRecord(questionnaireTemplateSource?.metadata),
        questions: (() => {
          const normalizedQuestions: ImmigrationWorkspaceQuestionnaireTemplate["questions"][number][] = [];

          (args.input.questionnaireTemplate?.questions ?? []).forEach((question, index) => {
            const label = readString(question.label);
            if (!label) {
              return;
            }

            const options: Array<{ id: string; label: string }> = [];
            if (question.type === "single_select") {
              (question.options ?? []).forEach((option, optionIndex) => {
                const optionLabel = readString(option.label);
                if (!optionLabel) {
                  return;
                }

                options.push({
                  id: readString(option.id) ?? `option_${index + 1}_${optionIndex + 1}`,
                  label: optionLabel,
                });
              });
            }

            normalizedQuestions.push({
              id: readString(question.id) ?? `question_${slugifyIdentifier(label, `${index + 1}`)}`,
              label,
              type: question.type,
              required: Boolean(question.required),
              helpText: readString(question.helpText),
              canonicalPath: readString(question.canonicalPath),
              metadata: readRecord(question.metadata),
              options,
            });
          });

          return normalizedQuestions;
        })(),
      }
    : null;

  if (args.input.surfaceType === "form" && (!questionnaireTemplate || questionnaireTemplate.questions.length === 0)) {
    return {
      ok: false,
      status: 400,
      error: "Form requests need at least one question.",
    };
  }

  const metadata: JsonRecord = {
    surfaceType: args.input.surfaceType,
  };
  let kind: ImmigrationWorkspaceRequestKind = "clarification";
  let documentClass: string | null = null;

  if (args.input.surfaceType === "form") {
    kind = "questionnaire";
  } else if (args.input.surfaceType === "documents") {
    kind = "document_upload";
    documentClass = readString(args.input.documentRequirement?.documentClass) ?? "supporting_document";
    metadata.documentRequirement = {
      label: readString(args.input.documentRequirement?.label),
      acceptedTypes: (args.input.documentRequirement?.acceptedTypes ?? []).filter((entry) => typeof entry === "string" && entry.trim().length > 0),
      maxFiles: typeof args.input.documentRequirement?.maxFiles === "number" && Number.isFinite(args.input.documentRequirement.maxFiles)
        ? args.input.documentRequirement.maxFiles
        : null,
    };
  } else {
    kind = args.input.infoKind ?? "clarification";
    const normalizedAttachments: JsonRecord[] = [];
    (args.input.infoRequest?.attachments ?? []).forEach((attachment, index) => {
      const label = readString(attachment.label);
      if (!label) {
        return;
      }

      normalizedAttachments.push({
        id: readString(attachment.id) ?? `attachment_${index + 1}`,
        label,
        href: readString(attachment.href),
        meta: readString(attachment.meta),
      });
    });
    metadata.infoRequest = {
      body: readString(args.input.infoRequest?.body) ?? readString(args.input.description),
      acknowledgementLabel: readString(args.input.infoRequest?.acknowledgementLabel) ?? "Acknowledge",
      acknowledgeRequired: args.input.infoRequest?.acknowledgeRequired !== false,
      attachments: normalizedAttachments,
    };
  }

  const insertResult = await args.db
    .from("immigration_requests")
    .insert({
      tenant_id: session.tenantId,
      matter_id: session.matterId,
      request_group_id: requestGroupId,
      person_id: readString(args.input.personId),
      stage_key: stageKey,
      kind,
      title,
      description: readString(args.input.description),
      priority: readString(args.input.priority) ?? "normal",
      blocking: Boolean(args.input.blocking),
      status: "requested",
      document_class: documentClass,
      due_at: readString(args.input.dueAt),
      questionnaire_template_json: questionnaireTemplate,
      metadata,
    })
    .select("id")
    .single();

  if (insertResult.error || !insertResult.data?.id) {
    return {
      ok: false,
      status: 500,
      error: insertResult.error?.message || "Failed to create request.",
    };
  }

  const requestId = String(insertResult.data.id);
  await createActivityEvent({
    db: args.db,
    session,
    actorId: args.actorUserId,
    actorType: "consultant",
    eventType: "operator_request_created",
    summary: `Created request: ${title}.`,
    personId: readString(args.input.personId),
    requestId,
    payload: {
      requestGroupId,
      stageKey,
      surfaceType: args.input.surfaceType,
      actorLabel: readString(args.actorLabel),
    },
  });

  return {
    ok: true,
    result: {
      requestId,
      requestGroupId,
      portalState: await loadImmigrationWorkspacePublicSnapshot({
        db: args.db,
        portalId: session.engagementId,
      }),
    },
  };
}

export async function createImmigrationOperatorWorkspaceNote(args: {
  db: PortalServiceRoleDb;
  portalId: string;
  tenantId: string;
  actorUserId: string;
  actorLabel?: string | null;
  body: string;
  pinned?: boolean;
}) : Promise<
  | { ok: true; result: CreateImmigrationOperatorWorkspaceNoteResult }
  | { ok: false; status: number; error: string }
> {
  const sessionResult = await resolveImmigrationOperatorWorkspaceMutationSession({
    db: args.db,
    portalId: args.portalId,
    tenantId: args.tenantId,
  });
  if (!sessionResult.ok) {
    return sessionResult;
  }

  const session = sessionResult.session;
  const body = readString(args.body);
  if (!body) {
    return {
      ok: false,
      status: 400,
      error: "Note body is required.",
    };
  }

  const pinned = Boolean(args.pinned);
  if (pinned) {
    const noteResetResult = await args.db
      .from("immigration_operator_notes")
      .update({
        metadata: {
          pinned: false,
        },
      })
      .eq("matter_id", session.matterId);
    const errorMessage = noteResetResult.error?.message ?? "";
    if (noteResetResult.error && !isMissingRelationError(errorMessage)) {
      return {
        ok: false,
        status: 500,
        error: noteResetResult.error.message || "Failed to update pinned consultant note state.",
      };
    }
  }

  const noteInsert = await args.db
    .from("immigration_operator_notes")
    .insert({
      tenant_id: session.tenantId,
      portal_id: session.engagementId,
      matter_id: session.matterId,
      note_body: body,
      actor_type: "consultant",
      actor_label: readString(args.actorLabel),
      metadata: {
        pinned,
        actorUserId: args.actorUserId,
      },
    })
    .select("id")
    .single();

  const errorMessage = noteInsert.error?.message ?? "";
  if (noteInsert.error && !isMissingRelationError(errorMessage)) {
    return {
      ok: false,
      status: 500,
      error: noteInsert.error.message || "Failed to save consultant note.",
    };
  }

  const noteId = readString(noteInsert.data?.id) ?? `activity_note_${Date.now()}`;
  await createActivityEvent({
    db: args.db,
    session,
    actorId: args.actorUserId,
    actorType: "consultant",
    eventType: "consultant_note",
    summary: body,
    payload: {
      pinned,
      actorLabel: readString(args.actorLabel),
    },
  });

  return {
    ok: true,
    result: {
      noteId,
      portalState: await loadImmigrationWorkspacePublicSnapshot({
        db: args.db,
        portalId: session.engagementId,
      }),
    },
  };
}

export function resolveQuestionnaireRequestFromDrillTarget(args: {
  targetId: string | null | undefined;
  requests: readonly {
    id: string;
    questionnaireTemplate: ImmigrationWorkspaceQuestionnaireTemplate | null;
  }[];
}) {
  const requestId = extractRequestIdFromTarget(args.targetId);
  if (!requestId) {
    return null;
  }

  return args.requests.find((request) => request.id === requestId && request.questionnaireTemplate) ?? null;
}
