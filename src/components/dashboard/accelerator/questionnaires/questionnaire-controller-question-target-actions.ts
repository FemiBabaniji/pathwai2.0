import type { FounderEditableWidgetId, FounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import { FOUNDER_INTAKE_REQUIRED_KEYS } from "@/lib/accelerator/intake/mapping";
import type { AcceleratorQuestionnaireQuestion } from "@/lib/accelerator/questionnaire-templates-shared";
import type { UpdateActiveQuestionnaireTemplate } from "./workspace-shared";
import {
  FOUNDER_DRAFT_KEY_OPTIONS,
  FOUNDER_WIDGET_OPTIONS,
  updateQuestionInSections,
} from "./workspace-shared";

export function createQuestionnaireQuestionTargetActions(args: {
  showToast: (message: string) => void;
  updateActiveTemplate: UpdateActiveQuestionnaireTemplate;
}) {
  const { showToast, updateActiveTemplate } = args;

  function editQuestionTarget(question: AcceleratorQuestionnaireQuestion) {
    const nextKind = window.prompt(
      "Sync target kind: mapped_field, intake_field, custom_questionnaire_field",
      question.saveTarget.kind,
    )?.trim().toLowerCase();

    if (!nextKind) return;

    if (nextKind === "mapped_field") {
      const nextDraftKey = window.prompt(
        `Mapped field: ${FOUNDER_DRAFT_KEY_OPTIONS.join(", ")}`,
        question.saveTarget.kind === "mapped_field" ? question.saveTarget.draftKey : FOUNDER_DRAFT_KEY_OPTIONS[0],
      )?.trim() as keyof FounderProfileDraft | undefined;
      if (!nextDraftKey || !FOUNDER_DRAFT_KEY_OPTIONS.includes(nextDraftKey)) {
        showToast("Choose a supported founder draft field");
        return;
      }
      const nextWidgetId = window.prompt(
        `Optional widget id: ${FOUNDER_WIDGET_OPTIONS.join(", ")}`,
        question.saveTarget.kind === "mapped_field" ? question.saveTarget.widgetId ?? "" : "",
      );
      updateActiveTemplate((entry) => ({
        ...entry,
        template: {
          ...entry.template,
          sections: updateQuestionInSections(entry.template.sections, question.id, (currentQuestion) => ({
            ...currentQuestion,
            saveTarget: {
              kind: "mapped_field",
              draftKey: nextDraftKey,
              widgetId: nextWidgetId && FOUNDER_WIDGET_OPTIONS.includes(nextWidgetId.trim() as FounderEditableWidgetId)
                ? nextWidgetId.trim() as FounderEditableWidgetId
                : null,
            },
          })),
        },
      }));
      return;
    }

    if (nextKind === "intake_field") {
      const nextFieldKey = window.prompt(
        `Intake field: ${FOUNDER_INTAKE_REQUIRED_KEYS.join(", ")}`,
        question.saveTarget.kind === "intake_field" ? question.saveTarget.fieldKey : FOUNDER_INTAKE_REQUIRED_KEYS[0],
      )?.trim();
      if (!nextFieldKey || !FOUNDER_INTAKE_REQUIRED_KEYS.includes(nextFieldKey as typeof FOUNDER_INTAKE_REQUIRED_KEYS[number])) {
        showToast("Choose a supported intake field");
        return;
      }
      updateActiveTemplate((entry) => ({
        ...entry,
        template: {
          ...entry.template,
          sections: updateQuestionInSections(entry.template.sections, question.id, (currentQuestion) => ({
            ...currentQuestion,
            saveTarget: { kind: "intake_field", fieldKey: nextFieldKey },
          })),
        },
      }));
      return;
    }

    if (nextKind === "custom_questionnaire_field") {
      const nextFieldKey = window.prompt(
        "Custom field key",
        question.saveTarget.kind === "custom_questionnaire_field" ? question.saveTarget.fieldKey ?? "" : question.label,
      );
      if (nextFieldKey === null) return;
      updateActiveTemplate((entry) => ({
        ...entry,
        template: {
          ...entry.template,
          sections: updateQuestionInSections(entry.template.sections, question.id, (currentQuestion) => ({
            ...currentQuestion,
            saveTarget: {
              kind: "custom_questionnaire_field",
              fieldKey: nextFieldKey.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || null,
            },
          })),
        },
      }));
      return;
    }

    showToast("Use mapped_field, intake_field, or custom_questionnaire_field");
  }

  return { editQuestionTarget };
}
