import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";
import { readFounderQuestionnaireBlockTokenKnowledgeLines } from "@/lib/accelerator/questionnaires/block-token-stream";
import type {
  FounderQuestionnaireAnswerValue,
  FounderQuestionnaireDraft,
  FounderQuestionnaireRequestAnswerValue,
  FounderQuestionnaireResponse,
  FounderQuestionnaireSubmissionLogAnswer,
  FounderQuestionnaireUploadRef,
} from "@/lib/accelerator/portfolio/schema";

type QuestionnaireEntryOptions = {
  maxAnswersPerEntry: number;
};

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function truncate(value: string, max = 260) {
  const normalized = value.trim().replace(/\s+/g, " ");
  return normalized.length <= max ? normalized : `${normalized.slice(0, max).trimEnd()}...`;
}

function humanizeKey(value: string) {
  const words = value
    .replace(/[_-]+/g, " ")
    .replace(/\.+/g, " ")
    .trim();

  return words
    ? words.replace(/\b\w/g, (letter) => letter.toUpperCase())
    : "Answer";
}

function formatDateTime(value: string | null | undefined) {
  if (!value) return "Unknown";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toISOString().slice(0, 16).replace("T", " ");
}

function isUploadRef(value: unknown): value is FounderQuestionnaireUploadRef {
  const record = asRecord(value);
  return Boolean(readString(record.fileRef));
}

function isQuestionnaireRequestAnswer(value: unknown): value is FounderQuestionnaireRequestAnswerValue {
  const record = asRecord(value);
  return record.requestPurpose === "founder_help_request" && Boolean(record.answers && typeof record.answers === "object");
}

function formatUploadRef(value: FounderQuestionnaireUploadRef) {
  return [
    value.fileName ?? "Uploaded file",
    value.documentClassificationLabel ?? value.documentClassification ?? null,
    value.savedBucket ? `saved to ${value.savedBucket}` : null,
  ].filter(Boolean).join(" · ");
}

function formatQuestionnaireAnswerValue(value: FounderQuestionnaireAnswerValue): string | null {
  if (value == null) return null;
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : null;
  if (typeof value === "string") return value.trim().length > 0 ? truncate(value) : null;

  if (Array.isArray(value)) {
    const uploads = value.filter(isUploadRef);
    if (uploads.length > 0) {
      return uploads.map(formatUploadRef).join("; ");
    }

    const values = value
      .map((entry) => readString(entry))
      .filter((entry): entry is string => Boolean(entry));
    return values.length > 0 ? truncate(values.join(" · ")) : null;
  }

  if (!isQuestionnaireRequestAnswer(value)) return null;

  const requestAnswer = value;
  const nestedAnswers = Object.entries(requestAnswer.answers ?? {})
    .flatMap(([key, nestedValue]) => {
      const formatted = formatQuestionnaireAnswerValue(nestedValue as FounderQuestionnaireAnswerValue);
      return formatted ? [`${humanizeKey(key)}: ${formatted}`] : [];
    });
  const requestTitle = requestAnswer.requestTitle ?? "Founder help request";
  return [
    requestTitle,
    requestAnswer.requestDescription ? truncate(requestAnswer.requestDescription, 160) : null,
    nestedAnswers.length > 0 ? nestedAnswers.join("; ") : null,
  ].filter(Boolean).join(" · ") || null;
}

function readAnswerSnapshots(metadata: Record<string, unknown>) {
  const rawSnapshots = Array.isArray(metadata.answerSnapshots)
    ? metadata.answerSnapshots
    : Array.isArray(metadata.answer_snapshots)
      ? metadata.answer_snapshots
      : [];

  return rawSnapshots.flatMap((entry) => {
    const record = asRecord(entry);
    const questionLabel = readString(record.questionLabel);
    const answerLabel = readString(record.answerLabel);
    if (!questionLabel || !answerLabel || answerLabel === "(no answer)") return [];
    return [{
      questionId: readString(record.questionId),
      questionLabel,
      answerLabel,
    } satisfies FounderQuestionnaireSubmissionLogAnswer];
  });
}

function formatAnswerLines(args: {
  answers: Record<string, FounderQuestionnaireAnswerValue>;
  customFieldAnswers?: Record<string, FounderQuestionnaireAnswerValue>;
  metadata?: Record<string, unknown>;
  options: QuestionnaireEntryOptions;
}) {
  const blockTokenLines = readFounderQuestionnaireBlockTokenKnowledgeLines(
    args.metadata ?? {},
    args.options.maxAnswersPerEntry,
  );
  if (blockTokenLines.length > 0) return blockTokenLines;

  const snapshots = readAnswerSnapshots(args.metadata ?? {});
  if (snapshots.length > 0) {
    return snapshots
      .slice(0, args.options.maxAnswersPerEntry)
      .map((snapshot) => `- ${snapshot.questionLabel}: ${truncate(snapshot.answerLabel)}`);
  }

  const preferredAnswers = args.customFieldAnswers && Object.keys(args.customFieldAnswers).length > 0
    ? args.customFieldAnswers
    : args.answers;

  return Object.entries(preferredAnswers)
    .flatMap(([key, value]) => {
      const formatted = formatQuestionnaireAnswerValue(value);
      return formatted ? [`- ${humanizeKey(key)}: ${formatted}`] : [];
    })
    .slice(0, args.options.maxAnswersPerEntry);
}

function readResponseTitle(response: FounderQuestionnaireResponse) {
  const metadata = asRecord(response.metadata);
  return readString(metadata.requestTitle)
    ?? readString(metadata.questionnaireTitle)
    ?? humanizeKey(response.questionnaireId);
}

function readDraftTitle(draft: FounderQuestionnaireDraft) {
  const metadata = asRecord(draft.metadata);
  return readString(metadata.requestTitle)
    ?? readString(metadata.questionnaireTitle)
    ?? humanizeKey(draft.questionnaireId);
}

function formatResponse(response: FounderQuestionnaireResponse, index: number, options: QuestionnaireEntryOptions) {
  const answerLines = formatAnswerLines({
    answers: response.answers,
    customFieldAnswers: response.customFieldAnswers,
    metadata: asRecord(response.metadata),
    options,
  });

  return [
    `${index + 1}. ${readResponseTitle(response)}`,
    `Submitted: ${formatDateTime(response.submittedAt)} · Channel: ${response.submissionChannel}`,
    response.campaignId ? `Campaign: ${response.campaignId}` : null,
    answerLines.length > 0 ? answerLines.join("\n") : "- No answer details were stored with this response.",
  ].filter(Boolean).join("\n");
}

function formatDraft(draft: FounderQuestionnaireDraft, index: number, options: QuestionnaireEntryOptions) {
  const answerLines = formatAnswerLines({
    answers: draft.answers,
    metadata: asRecord(draft.metadata),
    options,
  });

  return [
    `${index + 1}. ${readDraftTitle(draft)}`,
    `Updated: ${formatDateTime(draft.updatedAt)}`,
    draft.campaignId ? `Campaign: ${draft.campaignId}` : null,
    answerLines.length > 0 ? answerLines.join("\n") : "- Draft exists but has no answer details yet.",
  ].filter(Boolean).join("\n");
}

export function buildAcceleratorQuestionnaireContext(
  dataPack: AcceleratorDataPack,
  options?: {
    maxResponses?: number;
    maxDrafts?: number;
    maxAnswersPerEntry?: number;
  },
) {
  const questionnaires = dataPack.questionnaires;
  if (!questionnaires) return "";

  const entryOptions = {
    maxAnswersPerEntry: options?.maxAnswersPerEntry ?? 6,
  };
  const responses = [...questionnaires.responses]
    .sort((left, right) => right.submittedAt.localeCompare(left.submittedAt))
    .slice(0, options?.maxResponses ?? 4);
  const drafts = [...questionnaires.drafts]
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
    .slice(0, options?.maxDrafts ?? 3);

  const sections = [
    responses.length > 0
      ? [
          "Recent submitted questionnaire answers:",
          responses.map((response, index) => formatResponse(response, index, entryOptions)).join("\n\n"),
        ].join("\n")
      : null,
    drafts.length > 0
      ? [
          "In-progress questionnaire drafts:",
          drafts.map((draft, index) => formatDraft(draft, index, entryOptions)).join("\n\n"),
        ].join("\n")
      : null,
  ].filter(Boolean);

  return sections.join("\n\n");
}
