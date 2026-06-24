import type {
  FounderEditableWidgetId,
  FounderProfileDraft,
} from "@/lib/accelerator/founder-profile-draft";
import type {
  FounderQuestionnaireAnswerValue,
  FounderQuestionnaireBlock,
  FounderQuestionnaireDefinition,
  FounderQuestionnairePrimitiveAnswerValue,
  FounderQuestionnaireQuestion,
  FounderQuestionnaireRequestAnswerValue,
  FounderQuestionnaireRequestBlock,
} from "@/lib/accelerator/portfolio/schema";
import { resolveProposalWidgetIdsForDraftKeys } from "@/lib/accelerator/portfolio/contextualization";
import {
  founderQuestionnaireAnswerHasValue,
  normalizeFounderQuestionnaireAnswer,
  normalizeFounderQuestionnaireFieldAnswer,
  serializeFounderQuestionnaireAnswerForDraft,
} from "./answers";
import { normalizeFounderQuestionnaireUploadRefs } from "./shared";

function listQuestionnaireBlocks(questionnaire: FounderQuestionnaireDefinition) {
  const record = questionnaire as FounderQuestionnaireDefinition & {
    sections?: readonly { blocks: readonly FounderQuestionnaireBlock[] }[];
    questions?: readonly FounderQuestionnaireQuestion[];
  };
  const sections = Array.isArray(record.sections) ? record.sections : [];
  if (sections.length > 0) return sections.flatMap((section) => section.blocks);

  const questions = Array.isArray(record.questions) ? record.questions : [];
  return questions.map((question) => ({
    id: question.id,
    kind: "question" as const,
    field: question,
  } satisfies FounderQuestionnaireBlock));
}

function prepareFounderQuestionnaireRequestAnswer(args: {
  block: FounderQuestionnaireRequestBlock;
  value: unknown;
}) {
  const rawRecord = args.value && typeof args.value === "object" && !Array.isArray(args.value)
    ? args.value as Record<string, unknown>
    : {};
  const rawAnswers = rawRecord.answers && typeof rawRecord.answers === "object" && !Array.isArray(rawRecord.answers)
    ? rawRecord.answers as Record<string, unknown>
    : rawRecord;
  const answers: Record<string, FounderQuestionnairePrimitiveAnswerValue> = {};
  const validationErrors: string[] = [];
  let hasAnyAnswer = false;

  for (const field of args.block.fields) {
    const answer = normalizeFounderQuestionnaireFieldAnswer(field, rawAnswers[field.id]);
    answers[field.id] = answer;
    const hasValue = founderQuestionnaireAnswerHasValue(answer);
    if (hasValue) hasAnyAnswer = true;
    if (field.required && !hasValue && (args.block.required || Object.keys(rawAnswers).length > 0)) {
      validationErrors.push(`${args.block.title}: ${field.label} is required.`);
    }
  }

  if (args.block.required && !hasAnyAnswer) {
    validationErrors.push(`${args.block.title} is required.`);
  }

  return {
    answer: hasAnyAnswer
      ? {
          requestPurpose: args.block.requestPurpose,
          requestTitle: args.block.title,
          requestDescription: args.block.description,
          answers,
        } satisfies FounderQuestionnaireRequestAnswerValue
      : null,
    validationErrors,
  };
}

export function prepareFounderQuestionnaireSubmission(args: {
  questionnaire: FounderQuestionnaireDefinition;
  answers: Record<string, unknown>;
}) {
  const normalizedAnswers: Record<string, FounderQuestionnaireAnswerValue> = {};
  const customFieldAnswers: Record<string, FounderQuestionnaireAnswerValue> = {};
  const mappedDraftUpdates: Partial<FounderProfileDraft> = {};
  const mappedDraftKeys: Array<keyof FounderProfileDraft> = [];
  const validationErrors: string[] = [];
  const widgetIds = new Set<FounderEditableWidgetId>();
  const requestBlockAnswers: Array<{
    block: FounderQuestionnaireRequestBlock;
    answer: FounderQuestionnaireRequestAnswerValue;
  }> = [];

  for (const block of listQuestionnaireBlocks(args.questionnaire)) {
    if (block.kind === "question") {
      const answer = normalizeFounderQuestionnaireAnswer(block.field, args.answers[block.id] ?? args.answers[block.field.id]);
      normalizedAnswers[block.id] = answer;

      if (block.field.required && !founderQuestionnaireAnswerHasValue(answer)) {
        validationErrors.push(`${block.field.label} is required.`);
        continue;
      }

      if (!founderQuestionnaireAnswerHasValue(answer)) continue;
      if (block.field.saveTarget.kind === "mapped_field") {
        const draftKey = block.field.saveTarget.draftKey as keyof FounderProfileDraft;
        (mappedDraftUpdates as Record<string, unknown>)[draftKey] = serializeFounderQuestionnaireAnswerForDraft(answer);
        mappedDraftKeys.push(draftKey);
        if (block.field.saveTarget.widgetId) widgetIds.add(block.field.saveTarget.widgetId);
        continue;
      }

      if (block.field.saveTarget.kind === "custom_questionnaire_field") {
        customFieldAnswers[block.field.saveTarget.fieldKey ?? block.id] = answer;
        continue;
      }

      customFieldAnswers[block.field.saveTarget.fieldKey] = answer;
      continue;
    }

    if (block.kind === "upload") {
      const answer = normalizeFounderQuestionnaireUploadRefs(args.answers[block.id]);
      normalizedAnswers[block.id] = answer;
      if (block.required && !founderQuestionnaireAnswerHasValue(answer)) {
        validationErrors.push(`${block.label} is required.`);
        continue;
      }
      if (answer) customFieldAnswers[block.id] = answer;
      continue;
    }

    const preparedRequest = prepareFounderQuestionnaireRequestAnswer({
      block,
      value: args.answers[block.id],
    });
    normalizedAnswers[block.id] = preparedRequest.answer;
    validationErrors.push(...preparedRequest.validationErrors);
    if (!preparedRequest.answer) continue;
    customFieldAnswers[block.id] = preparedRequest.answer;
    requestBlockAnswers.push({
      block,
      answer: preparedRequest.answer,
    });
  }

  const resolvedWidgetIds = new Set<FounderEditableWidgetId>([
    ...widgetIds,
    ...resolveProposalWidgetIdsForDraftKeys(mappedDraftKeys),
  ]);

  return {
    answers: normalizedAnswers,
    customFieldAnswers,
    mappedDraftUpdates,
    mappedDraftKeys,
    widgetIds: [...resolvedWidgetIds],
    primaryWidgetId: [...resolvedWidgetIds][0] ?? null,
    validationErrors,
    requestBlockAnswers,
  };
}

export function prepareFounderQuestionnaireDraft(args: {
  questionnaire: FounderQuestionnaireDefinition;
  answers: Record<string, unknown>;
}) {
  const normalizedAnswers: Record<string, FounderQuestionnaireAnswerValue> = {};

  for (const block of listQuestionnaireBlocks(args.questionnaire)) {
    if (block.kind === "question") {
      const answer = normalizeFounderQuestionnaireAnswer(block.field, args.answers[block.id] ?? args.answers[block.field.id]);
      if (founderQuestionnaireAnswerHasValue(answer)) {
        normalizedAnswers[block.id] = answer;
      }
      continue;
    }

    if (block.kind === "upload") {
      const answer = normalizeFounderQuestionnaireUploadRefs(args.answers[block.id]);
      if (founderQuestionnaireAnswerHasValue(answer)) {
        normalizedAnswers[block.id] = answer;
      }
      continue;
    }

    const preparedRequest = prepareFounderQuestionnaireRequestAnswer({
      block,
      value: args.answers[block.id],
    });
    if (preparedRequest.answer) {
      normalizedAnswers[block.id] = preparedRequest.answer;
    }
  }

  return { answers: normalizedAnswers };
}
