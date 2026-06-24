import { formatFounderQuestionnaireAnswerLabel } from "@/lib/accelerator/questionnaires";
import {
  asRecord,
  readString,
  type FounderPortalEventRow,
  type FounderQuestionnaireSubmissionLogEntry,
  type PortfolioFounderRequest,
} from "./founder-portal-session-shared";
import { readRequestCampaignId } from "./founder-portal-session-request-descriptors";

function readQuestionnaireAnswerSnapshots(value: unknown): FounderQuestionnaireSubmissionLogEntry["answers"] {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => asRecord(entry))
    .map((entry) => {
      const questionLabel = readString(entry.questionLabel);
      const answerLabel = readString(entry.answerLabel);
      if (!questionLabel || !answerLabel) return null;
      return { questionId: readString(entry.questionId), questionLabel, answerLabel } satisfies FounderQuestionnaireSubmissionLogEntry["answers"][number];
    })
    .filter((entry): entry is FounderQuestionnaireSubmissionLogEntry["answers"][number] => Boolean(entry));
}

function isCurrentQuarter(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  const now = new Date();
  return now.getUTCFullYear() === date.getUTCFullYear() && Math.floor(now.getUTCMonth() / 3) === Math.floor(date.getUTCMonth() / 3);
}

export function buildFounderQuestionnaireSubmissionLog(args: {
  events: readonly FounderPortalEventRow[];
  requestInbox: readonly PortfolioFounderRequest[];
  founderLabel: string;
}): FounderQuestionnaireSubmissionLogEntry[] {
  const requestById = new Map(args.requestInbox.map((request) => [request.id, request] as const));
  const questionnaireById = new Map(args.requestInbox.filter((request) => request.questionnaire).map((request) => [request.questionnaire?.id ?? "", request.questionnaire!] as const));
  return args.events.flatMap((event) => {
    if (event.eventType !== "founder_questionnaire_submitted") return [];
    const submittedAt = readString(event.createdAt);
    if (!submittedAt) return [];
    const payload = asRecord(event.payload);
    const requestId = readString(payload.requestId);
    const questionnaireId = readString(payload.questionnaireId);
    const request = requestId ? requestById.get(requestId) ?? null : null;
    const questionnaire = request?.questionnaire ?? (questionnaireId ? questionnaireById.get(questionnaireId) ?? null : null);
    const answerEntries = readQuestionnaireAnswerSnapshots(payload.answerSnapshots);
    const resolvedAnswerEntries = answerEntries.length > 0 ? answerEntries : (() => {
      const answersRecord = asRecord(payload.answers);
      const fallbackEntries: Array<FounderQuestionnaireSubmissionLogEntry["answers"][number]> = [];
      const seenQuestionIds = new Set<string>();
      for (const question of questionnaire?.questions ?? []) {
        seenQuestionIds.add(question.id);
        fallbackEntries.push({ questionId: question.id, questionLabel: question.label, answerLabel: formatFounderQuestionnaireAnswerLabel({ questionnaire, questionId: question.id, rawValue: answersRecord[question.id] }) });
      }
      for (const [questionId, rawValue] of Object.entries(answersRecord)) {
        if (seenQuestionIds.has(questionId)) continue;
        fallbackEntries.push({ questionId, questionLabel: questionId, answerLabel: formatFounderQuestionnaireAnswerLabel({ questionnaire, questionId, rawValue }) });
      }
      return fallbackEntries;
    })();
    return [{
      id: readString(payload.responseId) ?? event.id,
      eventId: event.id,
      requestId,
      campaignId: readRequestCampaignId(payload),
      questionnaireId,
      requestTitle: readString(payload.requestTitle) ?? request?.title ?? readString(payload.questionnaireTitle) ?? "Questionnaire submission",
      questionnaireTitle: readString(payload.questionnaireTitle) ?? questionnaire?.title ?? null,
      submittedAt,
      submittedByLabel: args.founderLabel,
      answers: resolvedAnswerEntries,
      isCurrentQuarter: isCurrentQuarter(submittedAt),
    } satisfies FounderQuestionnaireSubmissionLogEntry];
  }).sort((left, right) => new Date(right.submittedAt).getTime() - new Date(left.submittedAt).getTime() || left.id.localeCompare(right.id));
}
