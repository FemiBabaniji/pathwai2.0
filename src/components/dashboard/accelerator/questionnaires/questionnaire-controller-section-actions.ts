import type { AcceleratorQuestionnaireSection } from "@/lib/accelerator/questionnaire-templates-shared";
import type { AcceleratorQuestionnaireWorkspaceTemplate } from "@/lib/accelerator/questionnaire-workspace-types";
import type { UpdateActiveQuestionnaireTemplate } from "./workspace-shared";
import { updateSectionInSections } from "./workspace-shared";

export function createQuestionnaireSectionActions(args: {
  activeTemplateEntry: AcceleratorQuestionnaireWorkspaceTemplate | null;
  setSelectedQuestionId: (questionId: string | null) => void;
  showToast: (message: string) => void;
  updateActiveTemplate: UpdateActiveQuestionnaireTemplate;
}) {
  const { activeTemplateEntry, setSelectedQuestionId, showToast, updateActiveTemplate } = args;

  function renameActiveSection(section: AcceleratorQuestionnaireSection) {
    const nextTitle = window.prompt("Section title", section.title);
    if (nextTitle === null) return;
    if (nextTitle.trim().length === 0) {
      showToast("Section title cannot be empty");
      return;
    }

    updateActiveTemplate((entry) => ({
      ...entry,
      template: {
        ...entry.template,
        sections: updateSectionInSections(entry.template.sections, section.id, (currentSection) => ({
          ...currentSection,
          title: nextTitle.trim(),
        })),
      },
    }));
  }

  function openSectionActions(section: AcceleratorQuestionnaireSection) {
    const action = window.prompt("Section action: description or delete", section.description ? "description" : "")?.trim().toLowerCase();
    if (!action) return;

    if (action === "description") {
      const nextDescription = window.prompt("Section description", section.description ?? "");
      if (nextDescription === null) return;
      updateActiveTemplate((entry) => ({
        ...entry,
        template: {
          ...entry.template,
          sections: updateSectionInSections(entry.template.sections, section.id, (currentSection) => ({
            ...currentSection,
            description: nextDescription.trim() || null,
          })),
        },
      }));
      return;
    }

    if (action === "delete") {
      if (activeTemplateEntry?.template.sections.length === 1) {
        showToast("Keep at least one section in the questionnaire");
        return;
      }
      if (!window.confirm(`Delete "${section.title}" and all of its questions?`)) {
        return;
      }
      updateActiveTemplate((entry) => ({
        ...entry,
        template: {
          ...entry.template,
          sections: entry.template.sections.filter((currentSection) => currentSection.id !== section.id),
          ui: {
            ...entry.template.ui,
            builderVisibleSectionIds: entry.template.ui.builderVisibleSectionIds.filter((id) => id !== section.id),
          },
        },
      }));
      setSelectedQuestionId(null);
      return;
    }

    showToast("Use description or delete");
  }

  return { openSectionActions, renameActiveSection };
}
