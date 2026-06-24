import type {
  AcceleratorFormFieldTemplate,
  AcceleratorQuestionnaireBlock,
  AcceleratorQuestionnaireQuestion,
  AcceleratorQuestionnaireRequestBlock,
  AcceleratorQuestionnaireTemplateRecord,
} from "@/lib/accelerator/questionnaire-templates";
import { founderQuestionnaireAnswerHasValue } from "@/lib/accelerator/questionnaires";
import type {
  FounderQuestionnaireAnswerValue,
  FounderQuestionnaireDraft,
  FounderQuestionnairePrimitiveAnswerValue,
  FounderQuestionnaireRequestAnswerValue,
  FounderQuestionnaireResponse,
} from "@/lib/accelerator/portfolio/schema";
import { readTemplateBlocks } from "./request-workspace-template-blocks";

export type AcceleratorRequestAnswerPreview = {
  preview: string;
  prompt: string;
  source: "response" | "draft";
};

export function buildAcceleratorRequestAnswerPreview(args: {
  draft: Pick<FounderQuestionnaireDraft, "answers"> | null;
  response: Pick<FounderQuestionnaireResponse, "answers"> | null;
  template: AcceleratorQuestionnaireTemplateRecord;
}) {
  const blocks = readTemplateBlocks(args.template);
  const responsePreview = args.response ? readAnswerPreview(blocks, args.response.answers) : null;
  if (responsePreview) return { ...responsePreview, source: "response" as const };
  const draftPreview = args.draft ? readAnswerPreview(blocks, args.draft.answers) : null;
  return draftPreview ? { ...draftPreview, source: "draft" as const } : null;
}

function readAnswerPreview(
  blocks: readonly AcceleratorQuestionnaireBlock[],
  answers: Record<string, FounderQuestionnaireAnswerValue>,
) {
  for (const block of blocks) {
    const rawValue = readBlockAnswer(block, answers);
    if (!founderQuestionnaireAnswerHasValue(rawValue ?? null)) continue;
    const preview = block.kind === "question"
      ? formatQuestionAnswer(block.field, rawValue)
      : block.kind === "upload"
        ? formatUploadAnswer(rawValue)
        : formatRequestAnswer(block, rawValue);
    if (!preview) continue;
    return {
      preview,
      prompt: block.kind === "question" ? block.field.label : block.kind === "upload" ? block.label : block.title,
    };
  }

  return null;
}

function readBlockAnswer(
  block: AcceleratorQuestionnaireBlock,
  answers: Record<string, FounderQuestionnaireAnswerValue>,
) {
  if (block.kind === "question") {
    return answers[block.id] ?? answers[block.field.id] ?? null;
  }

  return answers[block.id] ?? null;
}

function formatQuestionAnswer(
  question: AcceleratorQuestionnaireQuestion,
  rawValue: FounderQuestionnaireAnswerValue | null,
) {
  if (typeof rawValue === "number") return String(rawValue);
  if (typeof rawValue === "string") return normalizeText(rawValue);
  if (!Array.isArray(rawValue)) return null;
  const labels = rawValue
    .map((entry) => typeof entry === "string" ? question.options.find((option) => option.id === entry)?.label ?? entry : readUploadName(entry))
    .filter((entry): entry is string => Boolean(entry));
  return labels.length > 0 ? labels.join(" · ") : null;
}

function formatUploadAnswer(rawValue: FounderQuestionnaireAnswerValue | null) {
  if (!Array.isArray(rawValue)) return null;
  const labels = rawValue
    .map((entry) => typeof entry === "string" ? normalizeText(entry) : readUploadName(entry))
    .filter((entry): entry is string => Boolean(entry));
  return labels.length > 0 ? labels.join(" · ") : null;
}

function formatRequestAnswer(
  block: AcceleratorQuestionnaireRequestBlock,
  rawValue: FounderQuestionnaireAnswerValue | null,
) {
  if (!rawValue || typeof rawValue !== "object" || Array.isArray(rawValue)) return null;
  const requestAnswer = rawValue as FounderQuestionnaireRequestAnswerValue;

  for (const field of block.fields) {
    const fieldValue = requestAnswer.answers[field.id] ?? null;
    if (!founderQuestionnaireAnswerHasValue(fieldValue)) continue;
    const preview = formatRequestFieldAnswer(field, fieldValue);
    return preview ? `${field.label}: ${preview}` : field.label;
  }

  return normalizeText(requestAnswer.requestDescription) ?? normalizeText(requestAnswer.requestTitle);
}

function formatRequestFieldAnswer(
  field: AcceleratorFormFieldTemplate,
  value: FounderQuestionnairePrimitiveAnswerValue,
) {
  if (typeof value === "number") return String(value);
  if (typeof value === "string") return normalizeText(value);
  if (!Array.isArray(value)) return null;
  const labels = value
    .map((entry) => field.options.find((option) => option.id === entry)?.label ?? normalizeText(entry))
    .filter((entry): entry is string => Boolean(entry));
  return labels.length > 0 ? labels.join(" · ") : null;
}

function readUploadName(value: unknown) {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  return normalizeText(record.fileName) ?? normalizeText(record.fileId) ?? normalizeText(record.storagePath) ?? "Uploaded file";
}

function normalizeText(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}
