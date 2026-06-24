import type {
  FounderQuestionnaireBlock,
  FounderQuestionnaireDefinition,
  FounderQuestionnaireFieldTemplate,
  FounderQuestionnaireQuestion,
  FounderQuestionnaireQuestionBlock,
  FounderQuestionnaireRequestBlock,
  FounderQuestionnaireSection,
  FounderQuestionnaireUploadBlock,
} from "@/lib/accelerator/portfolio/schema";
import {
  normalizeQuestionnaireBlockMetadata,
} from "@/lib/accelerator/questionnaire-block-metadata";
import {
  DEFAULT_UPLOAD_FILE_TYPES,
  asRecord,
  normalizeFieldTemplate,
  normalizeSaveTarget,
  readOptionalBoolean,
  readPositiveInteger,
  readString,
  readStringArray,
  slugify,
} from "./shared";

function normalizeQuestion(value: unknown, fallbackIndex = 0): FounderQuestionnaireQuestion | null {
  const record = asRecord(value);
  const field = normalizeFieldTemplate(record.field ?? value, fallbackIndex);
  const saveTarget = normalizeSaveTarget(record.saveTarget ?? asRecord(record.field).saveTarget);
  return field && saveTarget
    ? {
        ...field,
        saveTarget,
      }
    : null;
}

function normalizeQuestionBlock(value: unknown, fallbackIndex = 0): FounderQuestionnaireQuestionBlock | null {
  const record = asRecord(value);
  const field = normalizeQuestion(record, fallbackIndex);
  return field
    ? {
        id: readString(record.id) ?? field.id,
        kind: "question",
        field,
        metadata: normalizeQuestionnaireBlockMetadata(record.metadata),
      }
    : null;
}

function normalizeUploadBlock(value: unknown, fallbackIndex = 0): FounderQuestionnaireUploadBlock | null {
  const record = asRecord(value);
  const label = readString(record.label) ?? readString(record.title);
  if (!label) return null;

  const acceptedFileTypes = readStringArray(record.acceptedFileTypes ?? record.accept ?? record.fileTypes);
  return {
    id: readString(record.id) ?? (slugify(label) || `upload_${fallbackIndex + 1}`),
    kind: "upload",
    label,
    helpText: readString(record.helpText),
    required: readOptionalBoolean(record.required, false),
    acceptedFileTypes: acceptedFileTypes.length > 0
      ? acceptedFileTypes
      : [...DEFAULT_UPLOAD_FILE_TYPES],
    maxFiles: Math.max(1, readPositiveInteger(record.maxFiles) ?? 1),
    metadata: normalizeQuestionnaireBlockMetadata(record.metadata),
  };
}

function normalizeRequestBlock(value: unknown, fallbackIndex = 0): FounderQuestionnaireRequestBlock | null {
  const record = asRecord(value);
  const title = readString(record.title) ?? readString(record.label);
  if (!title) return null;

  const fields = (Array.isArray(record.fields) ? record.fields : [])
    .map((entry, index) => normalizeFieldTemplate(entry, index))
    .filter((entry): entry is FounderQuestionnaireFieldTemplate => Boolean(entry));

  return fields.length > 0
    ? {
        id: readString(record.id) ?? (slugify(title) || `request_${fallbackIndex + 1}`),
        kind: "request",
        title,
        description: readString(record.description),
        requestPurpose: "founder_help_request",
        required: readOptionalBoolean(record.required, false),
        fields,
        metadata: normalizeQuestionnaireBlockMetadata(record.metadata),
      }
    : null;
}

function normalizeBlock(value: unknown, fallbackIndex = 0): FounderQuestionnaireBlock | null {
  const kind = readString(asRecord(value).kind);
  if (kind === "upload") return normalizeUploadBlock(value, fallbackIndex);
  if (kind === "request") return normalizeRequestBlock(value, fallbackIndex);
  return normalizeQuestionBlock(value, fallbackIndex);
}

function normalizeSection(value: unknown, fallbackIndex = 0): FounderQuestionnaireSection | null {
  const record = asRecord(value);
  const title = readString(record.title);
  if (!title) return null;

  const explicitBlocks = Array.isArray(record.blocks) ? record.blocks : [];
  const legacyQuestions = Array.isArray(record.questions)
    ? record.questions.map((question) => ({ ...asRecord(question), kind: "question" }))
    : [];
  const blocks = (explicitBlocks.length > 0 ? explicitBlocks : legacyQuestions)
    .map((entry, index) => normalizeBlock(entry, index))
    .filter((entry): entry is FounderQuestionnaireBlock => Boolean(entry));

  return {
    id: readString(record.id) ?? (slugify(title) || `section_${fallbackIndex + 1}`),
    title,
    description: readString(record.description),
    blocks,
  };
}

export function flattenFounderQuestionnaireBlocks(questionnaire: FounderQuestionnaireDefinition | null | undefined) {
  return questionnaire?.sections.flatMap((section) => section.blocks) ?? [];
}

function flattenFounderQuestionnaireQuestions(questionnaire: FounderQuestionnaireDefinition | null | undefined) {
  return flattenFounderQuestionnaireBlocks(questionnaire)
    .flatMap((block) => block.kind === "question" ? [block.field] : []);
}

export function findFounderQuestionnaireBlockById(args: {
  questionnaire: FounderQuestionnaireDefinition | null | undefined;
  blockId: string;
}) {
  for (const section of args.questionnaire?.sections ?? []) {
    for (const block of section.blocks) {
      if (block.id === args.blockId) {
        return { section, block };
      }
    }
  }

  return null;
}

export function buildFounderQuestionnaireRequestDefinitionFromBlock(args: {
  block: FounderQuestionnaireRequestBlock;
  parentQuestionnaireId: string;
}): FounderQuestionnaireDefinition {
  const questions = args.block.fields.map((field) => ({
    ...field,
    saveTarget: {
      kind: "custom_questionnaire_field" as const,
      fieldKey: field.id,
    },
  }));

  return {
    id: `${args.parentQuestionnaireId}:${args.block.id}`,
    title: args.block.title,
    description: args.block.description,
    sections: [{
      id: `${args.block.id}:section`,
      title: args.block.title,
      description: args.block.description,
      blocks: questions.map((field) => ({
        id: field.id,
        kind: "question" as const,
        field,
      })),
    }],
    questions,
    portalOnly: false,
  };
}

export function founderQuestionnaireRequiresPortal(questionnaire: FounderQuestionnaireDefinition | null | undefined) {
  return flattenFounderQuestionnaireBlocks(questionnaire).some((block) => block.kind !== "question");
}

export function normalizeFounderQuestionnaireDefinition(value: unknown): FounderQuestionnaireDefinition | null {
  const record = asRecord(value);
  const sections = Array.isArray(record.sections)
    ? record.sections
        .map((entry, index) => normalizeSection(entry, index))
        .filter((entry): entry is FounderQuestionnaireSection => Boolean(entry))
    : [];
  const questions = Array.isArray(record.questions)
    ? record.questions
        .map((entry, index) => normalizeQuestion(entry, index))
        .filter((entry): entry is FounderQuestionnaireQuestion => Boolean(entry))
    : [];
  const normalizedSections = sections.length > 0
    ? sections
    : questions.length > 0
      ? [{
          id: "questionnaire",
          title: readString(record.title) ?? "Questionnaire",
          description: readString(record.description),
          blocks: questions.map((question) => ({
            id: question.id,
            kind: "question" as const,
            field: question,
          })),
        }]
      : [];

  if (normalizedSections.length === 0) return null;

  const questionnaireBase = {
    id: readString(record.id) ?? crypto.randomUUID(),
    title: readString(record.title),
    description: readString(record.description),
    sections: normalizedSections,
    questions: [] as FounderQuestionnaireQuestion[],
  };

  return {
    ...questionnaireBase,
    questions: flattenFounderQuestionnaireQuestions(questionnaireBase),
    portalOnly: founderQuestionnaireRequiresPortal(questionnaireBase),
  };
}
