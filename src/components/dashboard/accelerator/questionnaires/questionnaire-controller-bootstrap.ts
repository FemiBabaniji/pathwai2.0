import type { AcceleratorQuestionnaireWorkspaceTemplate } from "@/lib/accelerator/questionnaire-workspace-types";
import { buildDraftTemplateEntry, cloneTemplate, normalizeWorkspaceEntry } from "./workspace-shared";

type QuestionnaireControllerBootstrapMode = "library" | "draft";

export type QuestionnaireControllerBootstrapState = {
  activeSlug: string | null;
  dirtySlugs: Record<string, boolean>;
  savedTemplates: AcceleratorQuestionnaireWorkspaceTemplate[];
  selectedQuestionId: string | null;
  templates: AcceleratorQuestionnaireWorkspaceTemplate[];
};

export function buildQuestionnaireControllerBootstrapState(args: {
  initialActiveSlug?: string | null;
  mode?: QuestionnaireControllerBootstrapMode;
  templates: readonly AcceleratorQuestionnaireWorkspaceTemplate[];
  tenantSlug: string;
}): QuestionnaireControllerBootstrapState {
  const normalizedTemplates = args.templates.map((template) => normalizeWorkspaceEntry(cloneTemplate(template)));
  if (args.mode !== "draft") {
    const activeSlug = args.initialActiveSlug && normalizedTemplates.some((entry) => entry.template.questionnaireSlug === args.initialActiveSlug)
      ? args.initialActiveSlug
      : null;
    return {
      activeSlug,
      dirtySlugs: {},
      savedTemplates: normalizedTemplates,
      selectedQuestionId: null,
      templates: normalizedTemplates,
    };
  }

  const draft = buildDraftTemplateEntry({
    existingSlugs: normalizedTemplates.map((entry) => entry.template.questionnaireSlug),
    tenantSlug: args.tenantSlug,
  });

  return {
    activeSlug: draft.template.questionnaireSlug,
    dirtySlugs: {
      [draft.template.questionnaireSlug]: true,
    },
    savedTemplates: normalizedTemplates,
    selectedQuestionId: null,
    templates: [draft, ...normalizedTemplates],
  };
}
