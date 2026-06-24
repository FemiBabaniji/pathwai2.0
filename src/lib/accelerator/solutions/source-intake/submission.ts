import type {
  AcceleratorSolutionSourceIntakePlan,
  AcceleratorSolutionSourceIntakeSubmissionPrimitiveInput,
} from "./types";
import { findSourceIntakeContractForMapping } from "./plan";
import {
  isBlankValue,
  readRecord,
} from "./utils";

export function buildSourceIntakeSubmissionPrimitiveInput(args: {
  answers: Record<string, unknown>;
  mappingId: string;
  plan: AcceleratorSolutionSourceIntakePlan;
  submissionId: string;
  submittedAt?: string | null;
}): AcceleratorSolutionSourceIntakeSubmissionPrimitiveInput {
  const contract = findSourceIntakeContractForMapping(args.plan, args.mappingId);
  if (!contract) throw new Error(`Source intake contract not found for mapping ${args.mappingId}.`);
  const fields: Record<string, unknown> = {};
  const nestedRequestAnswers = readRecord(readRecord(args.answers[contract.requestBlockId]).answers);

  for (const binding of contract.fieldBindings) {
    const value = nestedRequestAnswers[binding.fieldId]
      ?? args.answers[binding.fieldId]
      ?? args.answers[binding.answerRef]
      ?? args.answers[binding.objectField];
    if (binding.required && isBlankValue(value)) {
      throw new Error(`Required source intake answer missing for ${binding.objectField}.`);
    }
    if (!isBlankValue(value)) fields[binding.objectField] = value;
  }

  return {
    schema: "accelerator.solution.source_intake_submission",
    version: 1,
    externalId: args.submissionId,
    normalizedPayload: {
      fields,
      objectClass: contract.objectClass,
      questionnaireId: args.plan.questionnaireId,
      requestBlockId: contract.requestBlockId,
      sourceIntakePlanId: args.plan.intakePlanId,
      sourceKind: contract.sourceKind,
      sourceMappingId: contract.mappingId,
      submittedAt: args.submittedAt ?? null,
      widgetDataRequirements: args.plan.widgetDataRequirements.filter((requirement) => requirement.mappingId === args.mappingId),
    },
    primitiveRoute: "accelerator.source.capture",
    sourceKind: contract.sourceKind,
    sourceMappingId: contract.mappingId,
    temporalWorkflow: "accelerator.workflow.source_event_ingestion",
  };
}
