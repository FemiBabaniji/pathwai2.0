import type {
  AcceleratorFormFieldTemplate,
  AcceleratorQuestionnaireQuestion,
  AcceleratorQuestionnaireRequestBlock,
} from "@/lib/accelerator/questionnaire-templates-shared";
import { readQuestionnaireSourceMappingMetadata } from "@/lib/accelerator/questionnaire-block-metadata";
import {
  createAcceleratorRequestField,
  updateRequestField as updateRequestFieldPrimitive,
} from "@/lib/accelerator/questionnaire-request-field-primitives";

export function buildRequestFieldDraft(
  label = "Support detail",
  type: AcceleratorQuestionnaireQuestion["type"] = "text",
  block?: AcceleratorQuestionnaireRequestBlock,
): AcceleratorFormFieldTemplate {
  const field = createAcceleratorRequestField({ label, type });
  const blockMapping = readQuestionnaireSourceMappingMetadata(block?.metadata);
  if (!blockMapping) return field;

  return {
    ...field,
    metadata: {
      ...field.metadata,
      sourceMapping: {
        ...blockMapping,
        objectField: objectFieldFromLabel(label),
        sourceField: sourceFieldFromLabel(label),
      },
    },
  };
}

export function updateRequestField(
  block: AcceleratorQuestionnaireRequestBlock,
  fieldId: string,
  updater: (field: AcceleratorFormFieldTemplate) => AcceleratorFormFieldTemplate,
) {
  return updateRequestFieldPrimitive(block, fieldId, updater);
}

function objectFieldFromLabel(label: string) {
  const words = wordsFromLabel(label);
  if (words.length === 0) return "field";
  return [
    words[0],
    ...words.slice(1).map((word) => word.charAt(0).toUpperCase() + word.slice(1)),
  ].join("");
}

function sourceFieldFromLabel(label: string) {
  const words = wordsFromLabel(label);
  return words.length > 0 ? words.join("_") : "field";
}

function wordsFromLabel(label: string) {
  return label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}
