import type {
  FounderEditableWidgetId,
  FounderProfileDraft,
} from "@/lib/accelerator/founder-profile-draft";
import type {
  FounderQuestionnaireFieldFormat,
  FounderQuestionnaireFieldTemplate,
  FounderQuestionnaireOption,
  FounderQuestionnaireQuestionType,
  FounderQuestionnaireSaveTarget,
  FounderQuestionnaireUploadRef,
  FounderQuestionnaireValidation,
  PortfolioContextSubmissionActorType,
} from "@/lib/accelerator/portfolio/schema";
import { normalizeQuestionnaireFieldMetadata } from "@/lib/accelerator/questionnaire-block-metadata";

export type JsonRecord = Record<string, unknown>;

export const INVALID_QUESTIONNAIRE_ANSWER = Symbol("invalid_questionnaire_answer");
export const DEFAULT_UPLOAD_FILE_TYPES = ["pdf", "png", "jpg", "jpeg", "webp"] as const;

const FOUNDER_PROFILE_DRAFT_KEYS: readonly (keyof FounderProfileDraft)[] = [
  "founderName",
  "founderRole",
  "founderLocation",
  "founderImageUrl",
  "founderIdentityGradientKey",
  "founderPhone",
  "founderLink",
  "founderEmail",
  "founderBio",
  "startupName",
  "startupLogoUrl",
  "startupStage",
  "revenueStatus",
  "startupOneLiner",
  "startupWebsite",
  "startupBusinessModel",
  "startupIndustries",
  "startupLinkedin",
  "startupInstagram",
  "startupTwitter",
  "pitchSummary",
  "strengths",
  "growthAreas",
  "openToSelections",
  "supportAreas",
  "supportQuestions",
  "mentorExpertise",
  "qualitiesSought",
  "qualitiesContext",
  "personalDevelopmentGoals",
  "programGoals",
  "programMilestones",
  "scheduleUrl",
];

const FOUNDER_PROFILE_DRAFT_KEY_SET = new Set<string>(FOUNDER_PROFILE_DRAFT_KEYS);
const QUESTIONNAIRE_TYPES = new Set<FounderQuestionnaireQuestionType>([
  "text",
  "textarea",
  "number",
  "date",
  "single_select",
  "multi_select",
]);

export function asRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : {};
}

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function readStringArray(value: unknown) {
  if (!Array.isArray(value)) return [] as string[];
  return value
    .map((entry) => readString(entry))
    .filter((entry): entry is string => Boolean(entry));
}

export function readOptionalBoolean(value: unknown, fallback = false) {
  return typeof value === "boolean" ? value : fallback;
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 64);
}

function normalizeOptionId(value: string) {
  return slugify(value) || crypto.randomUUID();
}

export function normalizeQuestionLookupKey(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function normalizeOption(value: unknown): FounderQuestionnaireOption | null {
  const record = asRecord(value);
  const label = readString(record.label) ?? readString(value);
  if (!label) return null;

  return {
    id: readString(record.id) ?? normalizeOptionId(label),
    label,
  };
}

function normalizeOptions(value: unknown): FounderQuestionnaireOption[] {
  if (!Array.isArray(value)) return [];

  const seen = new Set<string>();
  return value
    .map((entry) => normalizeOption(entry))
    .filter((entry): entry is FounderQuestionnaireOption => Boolean(entry))
    .filter((entry) => {
      if (seen.has(entry.id)) return false;
      seen.add(entry.id);
      return true;
    });
}

export function readPositiveInteger(value: unknown) {
  return typeof value === "number" && Number.isInteger(value) && value >= 0
    ? value
    : null;
}

function normalizeValidation(value: unknown): FounderQuestionnaireValidation | null {
  const record = asRecord(value);
  const required = typeof record.required === "boolean" ? record.required : undefined;
  const minLength = readPositiveInteger(record.minLength);
  const maxLength = readPositiveInteger(record.maxLength);
  const format = readString(record.format) as FounderQuestionnaireFieldFormat | null;
  const optionSet = readString(record.optionSet);

  if (
    required === undefined
    && minLength === null
    && maxLength === null
    && !format
    && !optionSet
  ) {
    return null;
  }

  return {
    required,
    minLength,
    maxLength,
    format,
    optionSet,
  };
}

export function readFounderEditableWidgetId(value: unknown): FounderEditableWidgetId | null {
  switch (value) {
    case "founder_identity":
    case "metric_strip":
    case "founder_snapshot":
    case "venture_summary":
    case "program_goals":
    case "open_to":
    case "contact":
      return value;
    default:
      return null;
  }
}

export function normalizeSaveTarget(value: unknown): FounderQuestionnaireSaveTarget | null {
  const record = asRecord(value);
  const kind = readString(record.kind);
  if (kind === "mapped_field") {
    const draftKey = readString(record.draftKey);
    if (!draftKey || !FOUNDER_PROFILE_DRAFT_KEY_SET.has(draftKey)) {
      return null;
    }

    return {
      kind,
      draftKey: draftKey as keyof FounderProfileDraft,
      widgetId: readFounderEditableWidgetId(record.widgetId),
    };
  }

  if (kind === "custom_questionnaire_field") {
    return {
      kind,
      fieldKey: readString(record.fieldKey),
    };
  }

  if (kind === "intake_field") {
    const fieldKey = readString(record.fieldKey);
    return fieldKey
      ? {
          kind,
          fieldKey,
        }
      : null;
  }

  return null;
}

export function normalizeFieldTemplate(
  value: unknown,
  fallbackIndex = 0,
): FounderQuestionnaireFieldTemplate | null {
  const record = asRecord(value);
  const label = readString(record.label);
  const type = readString(record.type);
  if (!label || !type || !QUESTIONNAIRE_TYPES.has(type as FounderQuestionnaireQuestionType)) {
    return null;
  }

  const options = normalizeOptions(record.options);
  if ((type === "single_select" || type === "multi_select") && options.length === 0) {
    return null;
  }

  return {
    id: readString(record.id) ?? (slugify(label) || `field_${fallbackIndex + 1}`),
    label,
    helpText: readString(record.helpText),
    type: type as FounderQuestionnaireQuestionType,
    required: readOptionalBoolean(record.required, false),
    options,
    validation: normalizeValidation(record.validation),
    metadata: normalizeQuestionnaireFieldMetadata(record.metadata),
  };
}

export function normalizeFounderQuestionnaireUploadRef(
  value: unknown,
): FounderQuestionnaireUploadRef | null {
  const record = asRecord(value);
  const fileRef = readString(record.fileRef);
  if (!fileRef) return null;

  return {
    fileRef,
    fileName: readString(record.fileName),
    contentType: readString(record.contentType),
    sizeBytes: typeof record.sizeBytes === "number" && Number.isFinite(record.sizeBytes)
      ? record.sizeBytes
      : null,
    storagePath: readString(record.storagePath),
    thumbnailUrl: readString(record.thumbnailUrl),
    thumbnailStoragePath: readString(record.thumbnailStoragePath),
    documentClassification: readString(record.documentClassification),
    documentClassificationLabel: readString(record.documentClassificationLabel),
    savedBucket: record.savedBucket === "deck" || record.savedBucket === "documents"
      ? record.savedBucket
      : null,
    savedToDocuments: typeof record.savedToDocuments === "boolean"
      ? record.savedToDocuments
      : true,
  };
}

export function normalizeFounderQuestionnaireUploadRefs(
  value: unknown,
): readonly FounderQuestionnaireUploadRef[] | null {
  if (!Array.isArray(value)) return null;
  const uploads = value
    .map((entry) => normalizeFounderQuestionnaireUploadRef(entry))
    .filter((entry): entry is FounderQuestionnaireUploadRef => Boolean(entry));
  return uploads.length > 0 ? uploads : null;
}

export function normalizeSubmittedByActorType(
  value: unknown,
): PortfolioContextSubmissionActorType | "system" {
  switch (value) {
    case "founder":
    case "operator":
    case "system":
      return value;
    default:
      return "founder";
  }
}
