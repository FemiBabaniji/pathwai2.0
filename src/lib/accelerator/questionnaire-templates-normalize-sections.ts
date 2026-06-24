import type { FounderEditableWidgetId, FounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import type {
  FounderQuestionnaireOption,
  FounderQuestionnaireValidation,
} from "@/lib/accelerator/portfolio/schema";
import type {
  AcceleratorFormFieldTemplate,
  AcceleratorQuestionnaireBlock,
  AcceleratorQuestionnaireQuestion,
  AcceleratorQuestionnaireQuestionBlock,
  AcceleratorQuestionnaireQuestionSaveTarget,
  AcceleratorQuestionnaireRequestBlock,
  AcceleratorQuestionnaireSection,
  AcceleratorQuestionnaireUploadBlock,
} from "./questionnaire-templates-shared";
import {
  normalizeQuestionnaireBlockMetadata,
  normalizeQuestionnaireFieldMetadata,
} from "./questionnaire-block-metadata";
import {
  KNOWN_FOUNDER_DRAFT_KEYS,
  KNOWN_FOUNDER_WIDGET_IDS,
} from "./questionnaire-templates-shared";
import {
  asRecord,
  asRecordArray,
  normalizeQuestionType,
  readBoolean,
  readNumber,
  readString,
  slugify,
} from "./questionnaire-templates-normalize-shared";

const DEFAULT_UPLOAD_FILE_TYPES = ["pdf", "png", "jpg", "jpeg", "webp"] as const;

function readStringArray(value: unknown) {
  if (!Array.isArray(value)) return [] as string[];
  return value
    .map((entry) => readString(entry))
    .filter((entry): entry is string => Boolean(entry));
}

export function normalizeOption(value: unknown, fallbackIndex = 0): FounderQuestionnaireOption | null {
  const record = asRecord(value);
  const label = readString(record.label) ?? readString(value);
  if (!label) return null;
  return {
    id: readString(record.id) ?? `${slugify(label) || "option"}-${fallbackIndex + 1}`,
    label,
  };
}

export function normalizeSaveTarget(value: unknown): AcceleratorQuestionnaireQuestionSaveTarget | null {
  const record = asRecord(value);
  const kind = readString(record.kind);
  if (kind === "mapped_field") {
    const draftKey = readString(record.draftKey);
    if (!draftKey || !KNOWN_FOUNDER_DRAFT_KEYS.has(draftKey as never)) return null;
    const widgetId = readString(record.widgetId);
    return {
      kind,
      draftKey: draftKey as keyof FounderProfileDraft,
      widgetId: widgetId && KNOWN_FOUNDER_WIDGET_IDS.has(widgetId as never)
        ? widgetId as FounderEditableWidgetId
        : null,
    };
  }

  if (kind === "custom_questionnaire_field") {
    return { kind, fieldKey: readString(record.fieldKey) };
  }

  if (kind === "intake_field") {
    const fieldKey = readString(record.fieldKey);
    return fieldKey ? { kind, fieldKey } : null;
  }

  return null;
}

export function normalizeValidation(value: unknown): FounderQuestionnaireValidation | null {
  const record = asRecord(value);
  const required = typeof record.required === "boolean" ? record.required : undefined;
  const minLength = readNumber(record.minLength);
  const maxLength = readNumber(record.maxLength);
  const format = readString(record.format);
  const optionSet = readString(record.optionSet);
  if (required === undefined && minLength === null && maxLength === null && !format && !optionSet) {
    return null;
  }
  return {
    required,
    minLength,
    maxLength,
    format: (format ?? null) as FounderQuestionnaireValidation["format"],
    optionSet,
  };
}

export function normalizeFieldTemplate(value: unknown, fallbackIndex = 0): AcceleratorFormFieldTemplate | null {
  const record = asRecord(value);
  const label = readString(record.label);
  if (!label) return null;
  const options = asRecordArray(record.options)
    .map((option, index) => normalizeOption(option, index))
    .filter((option): option is FounderQuestionnaireOption => Boolean(option));
  return {
    id: readString(record.id) ?? `${slugify(label) || "field"}-${fallbackIndex + 1}`,
    label,
    helpText: readString(record.helpText),
    type: normalizeQuestionType(record.type),
    required: readBoolean(record.required, false),
    options,
    validation: normalizeValidation(record.validation),
    metadata: normalizeQuestionnaireFieldMetadata(record.metadata),
  };
}

export function normalizeQuestion(value: unknown, fallbackIndex = 0): AcceleratorQuestionnaireQuestion | null {
  const record = asRecord(value);
  const field = normalizeFieldTemplate(record.field ?? value, fallbackIndex);
  if (!field) return null;
  const saveTarget = normalizeSaveTarget(record.saveTarget ?? asRecord(record.field).saveTarget);
  if (!saveTarget) return null;
  return {
    ...field,
    saveTarget,
  };
}

function normalizeQuestionBlock(value: unknown, fallbackIndex = 0): AcceleratorQuestionnaireQuestionBlock | null {
  const record = asRecord(value);
  const field = normalizeQuestion(record, fallbackIndex);
  if (!field) return null;
  return {
    id: readString(record.id) ?? field.id,
    kind: "question",
    field,
    metadata: normalizeQuestionnaireBlockMetadata(record.metadata),
  };
}

function normalizeUploadBlock(value: unknown, fallbackIndex = 0): AcceleratorQuestionnaireUploadBlock | null {
  const record = asRecord(value);
  const label = readString(record.label) ?? readString(record.title);
  if (!label) return null;

  const acceptedFileTypes = readStringArray(
    record.acceptedFileTypes
      ?? record.accept
      ?? record.fileTypes,
  );
  const maxFiles = readNumber(record.maxFiles);

  return {
    id: readString(record.id) ?? `${slugify(label) || "upload"}-${fallbackIndex + 1}`,
    kind: "upload",
    label,
    helpText: readString(record.helpText),
    required: readBoolean(record.required, false),
    acceptedFileTypes: acceptedFileTypes.length > 0
      ? acceptedFileTypes
      : [...DEFAULT_UPLOAD_FILE_TYPES],
    maxFiles: Math.max(1, maxFiles ?? 1),
    metadata: normalizeQuestionnaireBlockMetadata(record.metadata),
  };
}

function normalizeRequestBlock(value: unknown, fallbackIndex = 0): AcceleratorQuestionnaireRequestBlock | null {
  const record = asRecord(value);
  const title = readString(record.title) ?? readString(record.label);
  if (!title) return null;

  const fields = asRecordArray(record.fields)
    .map((field, index) => normalizeFieldTemplate(field, index))
    .filter((field): field is AcceleratorFormFieldTemplate => Boolean(field));

  if (fields.length === 0) return null;

  return {
    id: readString(record.id) ?? `${slugify(title) || "request"}-${fallbackIndex + 1}`,
    kind: "request",
    title,
    description: readString(record.description),
    requestPurpose: "founder_help_request",
    required: readBoolean(record.required, false),
    fields,
    metadata: normalizeQuestionnaireBlockMetadata(record.metadata),
  };
}

export function normalizeBlock(value: unknown, fallbackIndex = 0): AcceleratorQuestionnaireBlock | null {
  const record = asRecord(value);
  const kind = readString(record.kind);
  if (kind === "upload") {
    return normalizeUploadBlock(record, fallbackIndex);
  }
  if (kind === "request") {
    return normalizeRequestBlock(record, fallbackIndex);
  }
  if (kind === "question") {
    return normalizeQuestionBlock(record, fallbackIndex);
  }

  return normalizeQuestionBlock(record, fallbackIndex);
}

export function normalizeSection(value: unknown, fallbackIndex = 0): AcceleratorQuestionnaireSection | null {
  const record = asRecord(value);
  const title = readString(record.title);
  if (!title) return null;

  const explicitBlocks = asRecordArray(record.blocks);
  const legacyQuestions = asRecordArray(record.questions).map((question) => ({
    ...asRecord(question),
    kind: "question",
  }));
  const blocks = (explicitBlocks.length > 0 ? explicitBlocks : legacyQuestions)
    .map((block, index) => normalizeBlock(block, index))
    .filter((block): block is AcceleratorQuestionnaireBlock => Boolean(block));

  return {
    id: readString(record.id) ?? `${slugify(title) || "section"}-${fallbackIndex + 1}`,
    title,
    description: readString(record.description),
    blocks,
  };
}
