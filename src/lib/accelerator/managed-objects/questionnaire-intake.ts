import type {
  ManagedObjectArchetype,
  ManagedObjectQuestionnairePatchResult,
} from "./contracts";

export function mapQuestionnaireAnswersToManagedObjectPatch(args: {
  answers: Record<string, unknown>;
  archetype: ManagedObjectArchetype;
  questionnaireId: string;
  sourceRef?: string | null;
  strict?: boolean;
}): ManagedObjectQuestionnairePatchResult {
  const intake = args.archetype.questionnaireIntake.find((candidate) => candidate.questionnaireId === args.questionnaireId);
  if (!intake) throw new Error(`Questionnaire ${args.questionnaireId} is not bound to archetype ${args.archetype.archetypeId}.`);
  const bindingsByQuestionnaireField = new Map(intake.fieldBindings.map((binding) => [binding.questionnaireFieldId, binding]));
  const patch: Record<string, unknown> = {};
  const mappedQuestionnaireFieldIds: string[] = [];
  for (const [questionnaireFieldId, answer] of Object.entries(args.answers)) {
    const binding = bindingsByQuestionnaireField.get(questionnaireFieldId);
    if (!binding) {
      if (args.strict === false) continue;
      throw new Error(`Questionnaire field ${questionnaireFieldId} is not allowed by managed object intake ${intake.sourceMappingId}.`);
    }
    patch[binding.objectField] = normalizeQuestionnaireAnswer(answer, binding.answerValueKind);
    mappedQuestionnaireFieldIds.push(questionnaireFieldId);
  }
  if (args.sourceRef) {
    patch.source_ref = args.sourceRef;
    patch.source_refs = [args.sourceRef];
    patch.questionnaire_refs = [args.sourceRef];
    patch.questionnaire_response_refs = [args.sourceRef];
  }
  return {
    archetypeId: args.archetype.archetypeId,
    questionnaireId: intake.questionnaireId,
    sourceMappingId: intake.sourceMappingId,
    createsObjectWhenNoBindingExists: intake.createsObjectWhenNoBindingExists,
    patch,
    mappedQuestionnaireFieldIds,
    sourceRef: args.sourceRef ?? null,
  };
}

function normalizeQuestionnaireAnswer(
  answer: unknown,
  valueKind?: string,
) {
  if (valueKind === "string_array" || valueKind === "ref_array") {
    if (Array.isArray(answer)) return answer.filter((value) => value !== null && value !== undefined);
    if (typeof answer === "string") return answer.split(/\n|,/).map((value) => value.trim()).filter(Boolean);
    return [answer].filter((value) => value !== null && value !== undefined);
  }
  if (valueKind === "number") {
    const parsed = typeof answer === "number" ? answer : Number(answer);
    return Number.isFinite(parsed) ? parsed : answer;
  }
  return answer;
}
