import type {
  FounderQuestionnaireDraft,
  FounderQuestionnaireResponse,
  FounderQuestionnaireSubmissionChannel,
} from "@/lib/accelerator/portfolio/schema";
import { normalizeFounderQuestionnaireAnswerRecord } from "./answers";
import {
  asRecord,
  normalizeSubmittedByActorType,
  readString,
} from "./shared";

export function normalizeFounderQuestionnaireResponse(value: unknown): FounderQuestionnaireResponse | null {
  const record = asRecord(value);
  const requestId = readString(record.requestId);
  const questionnaireId = readString(record.questionnaireId);
  const submittedAt = readString(record.submittedAt);
  const channel = readString(record.submissionChannel);
  if (!requestId || !questionnaireId || !submittedAt || (channel !== "portal" && channel !== "discord")) {
    return null;
  }

  return {
    id: readString(record.id) ?? crypto.randomUUID(),
    campaignId: readString(record.campaignId),
    requestId,
    questionnaireId,
    submissionChannel: channel as FounderQuestionnaireSubmissionChannel,
    submittedAt,
    answers: normalizeFounderQuestionnaireAnswerRecord(record.answers),
    customFieldAnswers: normalizeFounderQuestionnaireAnswerRecord(record.customFieldAnswers),
    submittedByActorId: readString(record.submittedByActorId),
    submittedByActorType: normalizeSubmittedByActorType(record.submittedByActorType),
    metadata: Object.keys(asRecord(record.metadata)).length > 0 ? asRecord(record.metadata) : undefined,
  };
}

export function normalizeFounderQuestionnaireDraft(value: unknown): FounderQuestionnaireDraft | null {
  const record = asRecord(value);
  const requestId = readString(record.requestId);
  const questionnaireId = readString(record.questionnaireId);
  const updatedAt = readString(record.updatedAt);
  if (!requestId || !questionnaireId || !updatedAt) {
    return null;
  }

  return {
    requestId,
    campaignId: readString(record.campaignId),
    questionnaireId,
    updatedAt,
    answers: normalizeFounderQuestionnaireAnswerRecord(record.answers),
    metadata: Object.keys(asRecord(record.metadata)).length > 0 ? asRecord(record.metadata) : undefined,
  };
}

export function normalizeFounderQuestionnaireDrafts(value: unknown) {
  if (!Array.isArray(value)) return [] as FounderQuestionnaireDraft[];
  return value
    .map((entry) => normalizeFounderQuestionnaireDraft(entry))
    .filter((entry): entry is FounderQuestionnaireDraft => Boolean(entry))
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
}

export function normalizeFounderQuestionnaireResponses(value: unknown) {
  if (!Array.isArray(value)) return [] as FounderQuestionnaireResponse[];
  return value
    .map((entry) => normalizeFounderQuestionnaireResponse(entry))
    .filter((entry): entry is FounderQuestionnaireResponse => Boolean(entry))
    .sort((left, right) => right.submittedAt.localeCompare(left.submittedAt));
}

export function readFounderQuestionnaireProfileFromPortalState(portalState: unknown) {
  const dataPack = asRecord(asRecord(portalState).acceleratorDataPack);
  const questionnaires = asRecord(dataPack.questionnaires);
  return {
    drafts: normalizeFounderQuestionnaireDrafts(questionnaires.drafts),
    responses: normalizeFounderQuestionnaireResponses(questionnaires.responses),
  };
}

export function upsertFounderQuestionnaireResponse(args: {
  responses: readonly FounderQuestionnaireResponse[];
  response: FounderQuestionnaireResponse;
}) {
  return [
    args.response,
    ...args.responses.filter((entry) => (
      entry.requestId !== args.response.requestId
      && !(
        entry.campaignId
        && args.response.campaignId
        && entry.campaignId === args.response.campaignId
        && entry.questionnaireId === args.response.questionnaireId
      )
    )),
  ].sort((left, right) => right.submittedAt.localeCompare(left.submittedAt));
}

export function upsertFounderQuestionnaireDraft(args: {
  drafts: readonly FounderQuestionnaireDraft[];
  draft: FounderQuestionnaireDraft;
}) {
  return [
    args.draft,
    ...args.drafts.filter((entry) => (
      entry.requestId !== args.draft.requestId
      && !(
        entry.campaignId
        && args.draft.campaignId
        && entry.campaignId === args.draft.campaignId
        && entry.questionnaireId === args.draft.questionnaireId
      )
    )),
  ].sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
}

export function removeFounderQuestionnaireDraft(args: {
  drafts: readonly FounderQuestionnaireDraft[];
  requestId?: string | null;
  campaignId?: string | null;
  questionnaireId?: string | null;
}) {
  return args.drafts.filter((draft) => !(
    (args.requestId ? draft.requestId === args.requestId : true)
    && (args.campaignId ? draft.campaignId === args.campaignId : true)
    && (args.questionnaireId ? draft.questionnaireId === args.questionnaireId : true)
  ));
}

export function findFounderQuestionnaireResponse(args: {
  responses: readonly FounderQuestionnaireResponse[];
  requestId?: string | null;
  campaignId?: string | null;
  questionnaireId?: string | null;
}) {
  return args.responses.find((response) => (
    (args.requestId ? response.requestId === args.requestId : true)
    && (args.campaignId ? response.campaignId === args.campaignId : true)
    && (args.questionnaireId ? response.questionnaireId === args.questionnaireId : true)
  )) ?? null;
}

export function findFounderQuestionnaireDraft(args: {
  drafts: readonly FounderQuestionnaireDraft[];
  requestId?: string | null;
  campaignId?: string | null;
  questionnaireId?: string | null;
}) {
  return args.drafts.find((draft) => (
    (args.requestId ? draft.requestId === args.requestId : true)
    && (args.campaignId ? draft.campaignId === args.campaignId : true)
    && (args.questionnaireId ? draft.questionnaireId === args.questionnaireId : true)
  )) ?? null;
}
