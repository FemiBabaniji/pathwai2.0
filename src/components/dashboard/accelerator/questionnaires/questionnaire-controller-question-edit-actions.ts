import type { AcceleratorQuestionnaireQuestion } from "@/lib/accelerator/questionnaire-templates-shared";
import type { UpdateActiveQuestionnaireTemplate } from "./workspace-shared";
import {
  buildDraftQuestion,
  QUESTION_TYPE_OPTIONS,
  updateQuestionInSections,
  VALIDATION_FORMAT_OPTIONS,
} from "./workspace-shared";

export function createQuestionnaireQuestionEditActions(args: {
  showToast: (message: string) => void;
  updateActiveTemplate: UpdateActiveQuestionnaireTemplate;
}) {
  const { showToast, updateActiveTemplate } = args;

  function setQuestionLabel(question: AcceleratorQuestionnaireQuestion, nextLabel: string) {
    const normalizedLabel = nextLabel.trim();
    if (normalizedLabel.length === 0) {
      showToast("Question label cannot be empty");
      return;
    }
    updateActiveTemplate((entry) => ({
      ...entry,
      template: {
        ...entry.template,
        sections: updateQuestionInSections(entry.template.sections, question.id, (currentQuestion) => ({
          ...currentQuestion,
          label: normalizedLabel,
        })),
      },
    }));
  }

  function setQuestionHelpText(question: AcceleratorQuestionnaireQuestion, nextHelpText: string) {
    updateActiveTemplate((entry) => ({
      ...entry,
      template: {
        ...entry.template,
        sections: updateQuestionInSections(entry.template.sections, question.id, (currentQuestion) => ({
          ...currentQuestion,
          helpText: nextHelpText.trim() || null,
        })),
      },
    }));
  }

  function renameQuestion(question: AcceleratorQuestionnaireQuestion) {
    const nextLabel = window.prompt("Question label", question.label);
    if (nextLabel === null) return;
    setQuestionLabel(question, nextLabel);
  }

  function editQuestionHelpText(question: AcceleratorQuestionnaireQuestion) {
    const nextHelpText = window.prompt("Help text", question.helpText ?? "");
    if (nextHelpText === null) return;
    setQuestionHelpText(question, nextHelpText);
  }

  function editQuestionType(question: AcceleratorQuestionnaireQuestion) {
    const nextType = window.prompt(`Question type: ${QUESTION_TYPE_OPTIONS.join(", ")}`, question.type)?.trim() as AcceleratorQuestionnaireQuestion["type"] | undefined;
    if (!nextType) return;
    if (!QUESTION_TYPE_OPTIONS.includes(nextType)) {
      showToast("Unsupported question type");
      return;
    }
    updateActiveTemplate((entry) => ({
      ...entry,
      template: {
        ...entry.template,
        sections: updateQuestionInSections(entry.template.sections, question.id, (currentQuestion) => ({
          ...currentQuestion,
          type: nextType,
          options: nextType === "single_select" || nextType === "multi_select"
            ? currentQuestion.options.length > 0
              ? currentQuestion.options
              : buildDraftQuestion(currentQuestion.label, nextType).options
            : [],
        })),
        ui: {
          ...entry.template.ui,
          builderVisibleQuestionCount: null,
        },
      },
    }));
  }

  function editQuestionOptions(question: AcceleratorQuestionnaireQuestion) {
    if (question.type !== "single_select" && question.type !== "multi_select") {
      showToast("Switch the question to single_select or multi_select first");
      return;
    }
    const nextOptions = window.prompt("Options, one per line", question.options.map((option) => option.label).join("\n"));
    if (nextOptions === null) return;
    const labels = nextOptions.split("\n").map((value) => value.trim()).filter(Boolean);
    if (labels.length === 0) {
      showToast("Add at least one option");
      return;
    }
    updateActiveTemplate((entry) => ({
      ...entry,
      template: {
        ...entry.template,
        sections: updateQuestionInSections(entry.template.sections, question.id, (currentQuestion) => ({
          ...currentQuestion,
          options: labels.map((label, index) => ({
            id: currentQuestion.options[index]?.id ?? crypto.randomUUID(),
            label,
          })),
        })),
      },
    }));
  }

  function editQuestionValidationNumber(
    question: AcceleratorQuestionnaireQuestion,
    field: "minLength" | "maxLength",
    label: string,
  ) {
    const currentValue = question.validation?.[field];
    const nextValue = window.prompt(label, currentValue == null ? "" : String(currentValue));
    if (nextValue === null) return;
    const trimmed = nextValue.trim();
    const parsed = trimmed.length === 0 ? null : Number(trimmed);
    if (trimmed.length > 0 && (parsed == null || !Number.isFinite(parsed) || parsed < 0)) {
      showToast("Enter a valid non-negative number");
      return;
    }
    updateActiveTemplate((entry) => ({
      ...entry,
      template: {
        ...entry.template,
        sections: updateQuestionInSections(entry.template.sections, question.id, (currentQuestion) => ({
          ...currentQuestion,
          validation: { ...(currentQuestion.validation ?? {}), [field]: parsed },
        })),
      },
    }));
  }

  function editQuestionValidationFormat(question: AcceleratorQuestionnaireQuestion) {
    const nextFormat = window.prompt(`Format: ${VALIDATION_FORMAT_OPTIONS.filter(Boolean).join(", ")}`, question.validation?.format ?? "")?.trim() as typeof VALIDATION_FORMAT_OPTIONS[number] | undefined;
    if (nextFormat === undefined) return;
    if (!VALIDATION_FORMAT_OPTIONS.includes(nextFormat)) {
      showToast("Unsupported validation format");
      return;
    }
    updateActiveTemplate((entry) => ({
      ...entry,
      template: {
        ...entry.template,
        sections: updateQuestionInSections(entry.template.sections, question.id, (currentQuestion) => ({
          ...currentQuestion,
          validation: { ...(currentQuestion.validation ?? {}), format: nextFormat || null },
        })),
      },
    }));
  }

  return {
    editQuestionHelpText,
    editQuestionOptions,
    editQuestionType,
    editQuestionValidationFormat,
    editQuestionValidationNumber,
    renameQuestion,
    setQuestionHelpText,
    setQuestionLabel,
  };
}
