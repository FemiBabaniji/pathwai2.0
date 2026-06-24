import type {
  AcceleratorFormFieldTemplate,
  AcceleratorQuestionnaireQuestion,
  AcceleratorQuestionnaireRequestBlock,
} from "./questionnaire-templates-shared";
import {
  createAcceleratorQuestionnaireId,
  type AcceleratorQuestionnaireIdFactory,
  type AcceleratorQuestionnairePrimitiveResult,
} from "./questionnaire-block-primitives";
import { slugify } from "./questionnaire-templates-normalize-shared";

const SELECT_FIELD_TYPES = new Set<AcceleratorQuestionnaireQuestion["type"]>([
  "single_select",
  "multi_select",
]);

export function createAcceleratorRequestField(args: {
  createId?: AcceleratorQuestionnaireIdFactory;
  label?: string;
  required?: boolean;
  type?: AcceleratorQuestionnaireQuestion["type"];
} = {}): AcceleratorFormFieldTemplate {
  const createId = args.createId ?? createAcceleratorQuestionnaireId;
  const label = args.label?.trim() || "Support detail";
  const type = args.type ?? "text";
  return {
    id: createId("request-field"),
    label,
    helpText: null,
    type,
    required: args.required ?? false,
    options: SELECT_FIELD_TYPES.has(type)
      ? [
          { id: createId("option"), label: "Option 1" },
          { id: createId("option"), label: "Option 2" },
        ]
      : [],
    validation: null,
  };
}

export function updateRequestField(
  block: AcceleratorQuestionnaireRequestBlock,
  fieldId: string,
  updater: (field: AcceleratorFormFieldTemplate) => AcceleratorFormFieldTemplate,
) {
  return {
    ...block,
    fields: block.fields.map((field) => (
      field.id === fieldId ? updater(field) : field
    )),
  } satisfies AcceleratorQuestionnaireRequestBlock;
}

export function addRequestFieldToBlock(
  block: AcceleratorQuestionnaireRequestBlock,
  field: AcceleratorFormFieldTemplate,
) {
  return {
    ...block,
    fields: [...block.fields, field],
  } satisfies AcceleratorQuestionnaireRequestBlock;
}

export function removeRequestFieldFromBlock(
  block: AcceleratorQuestionnaireRequestBlock,
  fieldId: string,
  options: { allowEmpty?: boolean } = {},
): AcceleratorQuestionnairePrimitiveResult<AcceleratorQuestionnaireRequestBlock> {
  if (!options.allowEmpty && block.fields.length <= 1) {
    return { ok: false, reason: "request_block_requires_one_field", value: block };
  }

  const nextFields = block.fields.filter((field) => field.id !== fieldId);
  if (nextFields.length === block.fields.length) {
    return { ok: false, reason: "request_field_not_found", value: block };
  }

  return {
    ok: true,
    value: {
      ...block,
      fields: nextFields,
    },
  };
}

export function setRequestFieldType(
  block: AcceleratorQuestionnaireRequestBlock,
  args: {
    createId?: AcceleratorQuestionnaireIdFactory;
    fieldId: string;
    type: AcceleratorQuestionnaireQuestion["type"];
  },
) {
  return updateRequestField(block, args.fieldId, (field) => ({
    ...field,
    type: args.type,
    options: SELECT_FIELD_TYPES.has(args.type)
      ? field.options.length > 0
        ? field.options
        : createAcceleratorRequestField({
            createId: args.createId,
            label: field.label,
            type: args.type,
          }).options
      : [],
  }));
}

export function setRequestFieldOptions(
  block: AcceleratorQuestionnaireRequestBlock,
  args: {
    createId?: AcceleratorQuestionnaireIdFactory;
    fieldId: string;
    labels: readonly string[];
  },
): AcceleratorQuestionnaireRequestBlock {
  const createId = args.createId ?? createAcceleratorQuestionnaireId;
  const labels = args.labels.map((label) => label.trim()).filter(Boolean);
  return updateRequestField(block, args.fieldId, (field) => ({
    ...field,
    options: labels.map((label, index) => ({
      id: field.options[index]?.id ?? createId("option"),
      label,
    })),
  }));
}

export function buildRequestFieldKey(label: string, createId = createAcceleratorQuestionnaireId) {
  return slugify(label) || createId("request-field-key");
}
