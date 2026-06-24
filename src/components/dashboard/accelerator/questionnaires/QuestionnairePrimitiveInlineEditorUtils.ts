import type {
  AcceleratorFormFieldTemplate,
  AcceleratorQuestionnaireBlockAnswerType,
  AcceleratorQuestionnaireQuestion,
  AcceleratorQuestionnaireQuestionBlock,
} from "@/lib/accelerator/questionnaire-templates-shared";

export const QUESTION_ANSWER_TYPE_OPTIONS = [
  { value: "text", label: "Short text" },
  { value: "long-text", label: "Long text" },
  { value: "select", label: "Single choice" },
  { value: "multi", label: "Multiple choice" },
  { value: "yesno", label: "Yes / No" },
] as const satisfies readonly {
  label: string;
  value: AcceleratorQuestionnaireBlockAnswerType;
}[];

export type ChoiceEditorState = {
  mode: "edit" | "new";
  optionId: string | null;
  value: string;
};

export function buildFallbackField(): AcceleratorFormFieldTemplate {
  return {
    id: "request_detail",
    helpText: null,
    label: "Request detail",
    options: [],
    required: true,
    type: "text",
    validation: { minLength: 1, required: true },
  };
}

export function ensureField(
  fields: readonly AcceleratorFormFieldTemplate[],
  fallback: AcceleratorFormFieldTemplate,
) {
  return fields.length > 0 ? [...fields] : [{ ...fallback }];
}

export function readQuestionPromptHelperText(answerType: AcceleratorQuestionnaireBlockAnswerType) {
  if (answerType === "yesno") {
    return "Founders choose Yes or No in the portal.";
  }
  if (answerType === "select") {
    return "Founders pick one option from the list.";
  }
  if (answerType === "multi") {
    return "Founders can choose multiple options in the portal.";
  }
  if (answerType === "long-text") {
    return "Founders answer in a longer text field in the portal.";
  }
  return "Founders answer this in the portal.";
}

export function updateQuestionBlockAnswerType(
  block: AcceleratorQuestionnaireQuestionBlock,
  answerType: AcceleratorQuestionnaireBlockAnswerType,
): AcceleratorQuestionnaireQuestionBlock {
  const currentQuestion = block.field;
  const nextOptions = answerType === "select" || answerType === "multi"
    ? ensureQuestionOptions(currentQuestion.options)
    : answerType === "yesno"
      ? buildYesNoOptions()
      : [];

  return {
    ...block,
    metadata: {
      ...(block.metadata ?? {}),
      questionType: "question",
      answerType,
    },
    field: {
      ...currentQuestion,
      type: mapAnswerTypeToQuestionType(answerType),
      options: nextOptions,
      validation: buildValidationForAnswerType(currentQuestion, answerType),
    },
  };
}

export function appendQuestionBlockOption(
  block: AcceleratorQuestionnaireQuestionBlock,
  label: string,
): AcceleratorQuestionnaireQuestionBlock {
  const nextIndex = block.field.options.length;
  return {
    ...block,
    field: {
      ...block.field,
      options: [
        ...block.field.options,
        buildQuestionOption(label, nextIndex),
      ],
    },
  };
}

export function updateQuestionBlockOptionLabel(
  block: AcceleratorQuestionnaireQuestionBlock,
  optionId: string,
  label: string,
): AcceleratorQuestionnaireQuestionBlock {
  return {
    ...block,
    field: {
      ...block.field,
      options: block.field.options.map((option, index) => (
        option.id === optionId
          ? {
              ...option,
              id: option.id || buildQuestionOptionId(label, index),
              label,
            }
          : option
      )),
    },
  };
}

export function removeQuestionBlockOptionById(
  block: AcceleratorQuestionnaireQuestionBlock,
  optionId: string,
): AcceleratorQuestionnaireQuestionBlock {
  if (block.field.options.length <= 1) {
    return block;
  }

  return {
    ...block,
    field: {
      ...block.field,
      options: block.field.options.filter((option) => option.id !== optionId),
    },
  };
}

function ensureQuestionOptions(
  options: readonly AcceleratorQuestionnaireQuestion["options"][number][],
) {
  return options.length > 0 ? [...options] : [
    buildQuestionOption("Option 1", 0),
    buildQuestionOption("Option 2", 1),
  ];
}

function buildYesNoOptions() {
  return [
    { id: "yes", label: "Yes" },
    { id: "no", label: "No" },
  ] satisfies AcceleratorQuestionnaireQuestion["options"];
}

function buildQuestionOption(label: string, index: number) {
  return {
    id: buildQuestionOptionId(label, index),
    label,
  };
}

function buildQuestionOptionId(label: string, index: number) {
  const normalized = label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return normalized ? `${normalized}_${index + 1}` : `option_${index + 1}`;
}

function mapAnswerTypeToQuestionType(answerType: AcceleratorQuestionnaireBlockAnswerType) {
  switch (answerType) {
    case "long-text":
      return "textarea";
    case "select":
    case "yesno":
      return "single_select";
    case "multi":
      return "multi_select";
    case "metric":
    case "scale":
      return "number";
    case "date":
      return "date";
    default:
      return "text";
  }
}

function buildValidationForAnswerType(
  question: AcceleratorQuestionnaireQuestion,
  answerType: AcceleratorQuestionnaireBlockAnswerType,
) {
  const baseValidation = {
    required: question.required,
  };

  if (answerType === "yesno") {
    return {
      ...baseValidation,
      optionSet: "yes_no",
    };
  }
  if (answerType === "multi") {
    return {
      ...baseValidation,
      optionSet: "array",
    };
  }
  if (answerType === "metric") {
    return {
      ...baseValidation,
      optionSet: "metric",
    };
  }
  if (answerType === "scale") {
    return {
      ...baseValidation,
      optionSet: "scale_1_10",
    };
  }

  return baseValidation;
}
