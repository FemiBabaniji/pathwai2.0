import type {
  FounderQuestionnaireAnswerValue,
  FounderQuestionnaireDefinition,
  FounderQuestionnaireFieldTemplate,
  FounderQuestionnairePrimitiveAnswerValue,
  FounderQuestionnaireQuestion,
  FounderQuestionnaireRequestAnswerValue,
  FounderQuestionnaireSubmissionLogAnswer,
} from "@/lib/accelerator/portfolio/schema";
import { findFounderQuestionnaireBlockById } from "./definition";
import {
  INVALID_QUESTIONNAIRE_ANSWER,
  asRecord,
  normalizeFounderQuestionnaireUploadRef,
  normalizeFounderQuestionnaireUploadRefs,
  normalizeQuestionLookupKey,
  readString,
} from "./shared";

function normalizeAnswerString(value: unknown) {
  return readString(value);
}

function normalizeAnswerNumber(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const text = readString(value);
  if (!text) return null;
  const parsed = Number(text);
  return Number.isFinite(parsed) ? parsed : null;
}

function buildOptionLookup(question: Pick<FounderQuestionnaireFieldTemplate, "options">) {
  const entries = new Map<string, string>();
  for (const option of question.options) {
    entries.set(option.id.toLowerCase(), option.id);
    entries.set(option.label.toLowerCase(), option.id);
  }
  return entries;
}

function normalizeAnswerList(question: Pick<FounderQuestionnaireFieldTemplate, "options">, value: unknown) {
  const lookup = buildOptionLookup(question);
  const rawValues = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(/\r?\n|[,;]+/g)
      : [];
  return rawValues
    .map((entry) => readString(entry))
    .filter((entry): entry is string => Boolean(entry))
    .map((entry) => lookup.get(entry.toLowerCase()) ?? null)
    .filter((entry, index, collection): entry is string => Boolean(entry) && collection.indexOf(entry) === index);
}

export function normalizeFounderQuestionnaireFieldAnswer(
  field: FounderQuestionnaireFieldTemplate,
  value: unknown,
): FounderQuestionnairePrimitiveAnswerValue {
  switch (field.type) {
    case "number":
      return normalizeAnswerNumber(value);
    case "multi_select":
      return normalizeAnswerList(field, value);
    case "single_select": {
      const normalized = readString(value);
      if (!normalized) return null;
      return buildOptionLookup(field).get(normalized.toLowerCase()) ?? null;
    }
    default:
      return normalizeAnswerString(value);
  }
}

export function normalizeFounderQuestionnaireAnswer(
  question: FounderQuestionnaireQuestion,
  value: unknown,
): FounderQuestionnairePrimitiveAnswerValue {
  return normalizeFounderQuestionnaireFieldAnswer(question, value);
}

function normalizeStoredPrimitiveAnswer(
  value: unknown,
): FounderQuestionnairePrimitiveAnswerValue | typeof INVALID_QUESTIONNAIRE_ANSWER {
  if (value == null) return null;
  if (typeof value === "number") return Number.isFinite(value) ? value : INVALID_QUESTIONNAIRE_ANSWER;
  if (typeof value === "string") return normalizeAnswerString(value);
  if (!Array.isArray(value)) return INVALID_QUESTIONNAIRE_ANSWER;

  const normalized = value
    .map((entry) => readString(entry))
    .filter((entry): entry is string => Boolean(entry));
  return normalized.length > 0 ? normalized : null;
}

function normalizeFounderQuestionnaireStoredRequestAnswer(
  value: unknown,
): FounderQuestionnaireRequestAnswerValue | typeof INVALID_QUESTIONNAIRE_ANSWER {
  const record = asRecord(value);
  const normalizedAnswerEntries = Object.entries(asRecord(record.answers)).flatMap(([key, entry]) => {
    const normalized = normalizeStoredPrimitiveAnswer(entry);
    return normalized === INVALID_QUESTIONNAIRE_ANSWER ? [] : [[key, normalized] as const];
  });
  const answers = Object.fromEntries(normalizedAnswerEntries) as Record<string, FounderQuestionnairePrimitiveAnswerValue>;
  const requestTitle = readString(record.requestTitle) ?? readString(record.title);
  const requestPurpose = record.requestPurpose === "founder_help_request"
    ? "founder_help_request"
    : null;

  if (!requestTitle && Object.keys(answers).length === 0) {
    return INVALID_QUESTIONNAIRE_ANSWER;
  }

  return {
    requestPurpose: requestPurpose ?? "founder_help_request",
    requestTitle: requestTitle ?? "Help request",
    requestDescription: readString(record.requestDescription) ?? readString(record.description),
    answers,
    linkedRequestId: readString(record.linkedRequestId),
    linkedRequestEventId: readString(record.linkedRequestEventId),
    status: record.status === "submitted" || record.status === "review_needed" || record.status === "done"
      ? record.status
      : null,
  };
}

export function founderQuestionnaireAnswerHasValue(value: FounderQuestionnaireAnswerValue): boolean {
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value === "string") return value.trim().length > 0;
  if (!value || typeof value !== "object") return false;

  const requestAnswer = value as FounderQuestionnaireRequestAnswerValue;
  return Object.values(requestAnswer.answers ?? {}).some((entry) => founderQuestionnaireAnswerHasValue(entry))
    || Boolean(readString(requestAnswer.linkedRequestId))
    || Boolean(readString(requestAnswer.requestTitle));
}

function normalizeFounderQuestionnaireStoredAnswerValue(
  value: unknown,
): FounderQuestionnaireAnswerValue | typeof INVALID_QUESTIONNAIRE_ANSWER {
  if (value == null || typeof value === "number" || typeof value === "string") {
    return normalizeStoredPrimitiveAnswer(value);
  }
  if (Array.isArray(value)) {
    return normalizeFounderQuestionnaireUploadRefs(value) ?? normalizeStoredPrimitiveAnswer(value);
  }
  if (typeof value === "object") {
    return normalizeFounderQuestionnaireStoredRequestAnswer(value);
  }
  return INVALID_QUESTIONNAIRE_ANSWER;
}

export function normalizeFounderQuestionnaireAnswerRecord(value: unknown) {
  const normalizedEntries = Object.entries(asRecord(value)).flatMap(([key, entry]) => {
    const normalized = normalizeFounderQuestionnaireStoredAnswerValue(entry);
    return normalized === INVALID_QUESTIONNAIRE_ANSWER ? [] : [[key, normalized] as const];
  });
  return Object.fromEntries(normalizedEntries) as Record<string, FounderQuestionnaireAnswerValue>;
}

export function serializeFounderQuestionnaireAnswerForDraft(answer: FounderQuestionnaireAnswerValue): string {
  if (!Array.isArray(answer)) {
    if (typeof answer === "number") return String(answer);
    return typeof answer === "string" ? answer : "";
  }

  return answer.length > 0 && typeof answer[0] === "string"
    ? answer.join("\n")
    : "";
}

export function formatFounderQuestionnaireAnswerLabel(args: {
  questionnaire: FounderQuestionnaireDefinition | null;
  questionId: string;
  rawValue: unknown;
}): string {
  const fallback = (() => {
    if (Array.isArray(args.rawValue)) {
      const uploadRefs = args.rawValue
        .map((entry) => normalizeFounderQuestionnaireUploadRef(entry))
        .filter((entry): entry is NonNullable<ReturnType<typeof normalizeFounderQuestionnaireUploadRef>> => Boolean(entry));
      if (uploadRefs.length > 0) {
        return uploadRefs.map((entry) => entry.fileName ?? "Uploaded file").join(" · ");
      }

      const values = args.rawValue
        .map((entry) => readString(entry))
        .filter((entry): entry is string => Boolean(entry));
      return values.length > 0 ? values.join(" · ") : "(no answer)";
    }

    if (typeof args.rawValue === "number" && Number.isFinite(args.rawValue)) {
      return String(args.rawValue);
    }

    if (args.rawValue && typeof args.rawValue === "object") {
      const requestAnswer = normalizeFounderQuestionnaireStoredRequestAnswer(args.rawValue);
      if (requestAnswer !== INVALID_QUESTIONNAIRE_ANSWER) {
        const answeredCount = Object.values(requestAnswer.answers).filter((entry) => founderQuestionnaireAnswerHasValue(entry)).length;
        return `${requestAnswer.requestTitle} · ${answeredCount} field${answeredCount === 1 ? "" : "s"} answered`;
      }
    }

    return readString(args.rawValue) ?? "(no answer)";
  })();

  const question = args.questionnaire?.questions.find((entry) => entry.id === args.questionId) ?? null;
  if (question) {
    if (question.type === "multi_select" && Array.isArray(args.rawValue)) {
      const labels = args.rawValue
        .map((entry) => readString(entry))
        .filter((entry): entry is string => Boolean(entry))
        .map((entry) => question.options.find((option) => option.id === entry)?.label ?? entry);
      return labels.length > 0 ? labels.join(" · ") : "(no answer)";
    }

    if (question.type === "single_select") {
      const value = readString(args.rawValue);
      return value ? question.options.find((option) => option.id === value)?.label ?? value : "(no answer)";
    }
  }

  const matchedBlock = findFounderQuestionnaireBlockById({
    questionnaire: args.questionnaire,
    blockId: args.questionId,
  })?.block;
  if (matchedBlock?.kind === "upload" && Array.isArray(args.rawValue)) {
    const uploads = args.rawValue
      .map((entry) => normalizeFounderQuestionnaireUploadRef(entry))
      .filter((entry): entry is NonNullable<ReturnType<typeof normalizeFounderQuestionnaireUploadRef>> => Boolean(entry));
    return uploads.length > 0 ? uploads.map((entry) => entry.fileName ?? "Uploaded file").join(" · ") : fallback;
  }

  if (matchedBlock?.kind === "request" && args.rawValue && typeof args.rawValue === "object") {
    const requestAnswer = normalizeFounderQuestionnaireStoredRequestAnswer(args.rawValue);
    if (requestAnswer !== INVALID_QUESTIONNAIRE_ANSWER) {
      const answeredCount = Object.values(requestAnswer.answers).filter((entry) => founderQuestionnaireAnswerHasValue(entry)).length;
      return `${matchedBlock.title} · ${answeredCount} field${answeredCount === 1 ? "" : "s"} answered`;
    }
  }

  return fallback;
}

export function buildFounderQuestionnaireAnswerSnapshots(args: {
  questionnaire: FounderQuestionnaireDefinition;
  answers: Record<string, FounderQuestionnaireAnswerValue>;
}): FounderQuestionnaireSubmissionLogAnswer[] {
  const snapshots: FounderQuestionnaireSubmissionLogAnswer[] = [];
  const seenQuestionIds = new Set<string>();

  for (const section of args.questionnaire.sections) {
    for (const block of section.blocks) {
      seenQuestionIds.add(block.id);
      snapshots.push({
        questionId: block.id,
        questionLabel: block.kind === "question"
          ? block.field.label
          : block.kind === "upload"
            ? block.label
            : block.title,
        answerLabel: formatFounderQuestionnaireAnswerLabel({
          questionnaire: args.questionnaire,
          questionId: block.id,
          rawValue: args.answers[block.id],
        }),
      });
    }
  }

  for (const [questionId, rawValue] of Object.entries(args.answers)) {
    if (seenQuestionIds.has(questionId)) continue;
    snapshots.push({
      questionId,
      questionLabel: questionId,
      answerLabel: formatFounderQuestionnaireAnswerLabel({
        questionnaire: args.questionnaire,
        questionId,
        rawValue,
      }),
    });
  }

  return snapshots;
}

export function buildFounderQuestionnaireEvidenceText(args: {
  questionnaire: FounderQuestionnaireDefinition;
  answers: Record<string, FounderQuestionnaireAnswerValue>;
  requestTitle?: string | null;
  submittedAt?: string | null;
}) {
  const snapshots = buildFounderQuestionnaireAnswerSnapshots({
    questionnaire: args.questionnaire,
    answers: args.answers,
  }).filter((snapshot) => snapshot.answerLabel !== "(no answer)");

  const lines = [
    args.requestTitle ? `Request: ${args.requestTitle}` : null,
    `Questionnaire: ${args.questionnaire.title}`,
    args.submittedAt ? `Submitted at: ${args.submittedAt}` : null,
    ...snapshots.flatMap((snapshot) => [
      `Question: ${snapshot.questionLabel}`,
      `Answer: ${snapshot.answerLabel}`,
    ]),
  ].filter((line): line is string => Boolean(line));

  return lines.join("\n");
}

export function parseFounderQuestionnaireReply(args: {
  questionnaire: FounderQuestionnaireDefinition;
  content: string;
}) {
  const answers: Record<string, unknown> = {};
  const matchedQuestionIds = new Set<string>();
  const unresolvedLines: string[] = [];
  const questionByLookupKey = new Map<string, FounderQuestionnaireQuestion>();

  for (const question of args.questionnaire.questions) {
    questionByLookupKey.set(normalizeQuestionLookupKey(question.id), question);
    questionByLookupKey.set(normalizeQuestionLookupKey(question.label), question);
  }

  for (const rawLine of args.content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;

    const match = line.match(/^([^:]+):\s*(.+)$/);
    if (!match) {
      unresolvedLines.push(line);
      continue;
    }

    const [, rawLabel, rawValue] = match;
    const question = questionByLookupKey.get(normalizeQuestionLookupKey(rawLabel));
    if (!question) {
      unresolvedLines.push(line);
      continue;
    }

    answers[question.id] = rawValue.trim();
    matchedQuestionIds.add(question.id);
  }

  return {
    answers,
    matchedQuestionIds: [...matchedQuestionIds],
    unresolvedLines,
  };
}
