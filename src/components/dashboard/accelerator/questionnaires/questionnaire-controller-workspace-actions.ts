import type { Dispatch, SetStateAction, TransitionStartFunction } from "react";
import type { AcceleratorQuestionnaireTemplateRecord } from "@/lib/accelerator/questionnaire-templates-shared";
import type { AcceleratorQuestionnaireWorkspaceTemplate } from "@/lib/accelerator/questionnaire-workspace-types";
import { saveQuestionnaireTemplate, type QuestionnaireWorkspaceTransport } from "./questionnaires-client";
import type { BuilderTab } from "./workspace-shared";
import {
  buildDraftTemplateEntry,
  cloneTemplate,
  normalizeWorkspaceEntry,
} from "./workspace-shared";

export function createQuestionnaireWorkspaceActions(args: {
  activeTemplateEntry: AcceleratorQuestionnaireWorkspaceTemplate | null;
  clearDirty: (slug: string) => void;
  savedTemplates: AcceleratorQuestionnaireWorkspaceTemplate[];
  setActiveSlug: (slug: string | null) => void;
  setActiveTab: (tab: BuilderTab) => void;
  setDirtySlugs: Dispatch<SetStateAction<Record<string, boolean>>>;
  setLibraryFilter: (filter: "all" | "live" | "draft" | "archived") => void;
  setSavedTemplates: Dispatch<SetStateAction<AcceleratorQuestionnaireWorkspaceTemplate[]>>;
  setSelectedQuestionId: (questionId: string | null) => void;
  setTemplates: Dispatch<SetStateAction<AcceleratorQuestionnaireWorkspaceTemplate[]>>;
  showToast: (message: string) => void;
  startSaving: TransitionStartFunction;
  templates: AcceleratorQuestionnaireWorkspaceTemplate[];
  tenantSlug: string;
  transport: QuestionnaireWorkspaceTransport;
}) {
  const {
    activeTemplateEntry,
    clearDirty,
    savedTemplates,
    setActiveSlug,
    setActiveTab,
    setDirtySlugs,
    setLibraryFilter,
    setSavedTemplates,
    setSelectedQuestionId,
    setTemplates,
    showToast,
    startSaving,
    templates,
    tenantSlug,
    transport,
  } = args;

  function discardActiveTemplate() {
    if (!activeTemplateEntry) return;
    const currentSlug = activeTemplateEntry.template.questionnaireSlug;
    const savedEntry = savedTemplates.find((entry) => entry.template.questionnaireSlug === currentSlug) ?? null;
    if (!savedEntry) {
      setTemplates((current) => current.filter((entry) => entry.template.questionnaireSlug !== currentSlug));
      setActiveSlug(null);
      setSelectedQuestionId(null);
      clearDirty(currentSlug);
      showToast("Draft discarded");
      return;
    }
    setTemplates((current) => current.map((entry) => (
      entry.template.questionnaireSlug === currentSlug ? cloneTemplate(savedEntry) : entry
    )));
    clearDirty(currentSlug);
    showToast("Reverted to last saved version");
  }

  async function copyToClipboard(value: string, successMessage: string) {
    try {
      await navigator.clipboard.writeText(value);
      showToast(successMessage);
    } catch {
      showToast("Copy failed");
    }
  }

  function openQuestionnaireTarget(target: string | null | undefined) {
    if (!target) {
      showToast("No questionnaire preview is available yet");
      return;
    }
    const opened = window.open(target, "_blank", "noopener,noreferrer");
    if (!opened) {
      showToast("Allow pop-ups to open the questionnaire preview");
    }
  }

  function createQuestionnaireDraft() {
    const draft = buildDraftTemplateEntry({
      existingSlugs: templates.map((entry) => entry.template.questionnaireSlug),
      tenantSlug,
    });
    setTemplates((current) => [draft, ...current]);
    setLibraryFilter("draft");
    setActiveSlug(draft.template.questionnaireSlug);
    setActiveTab("questions");
    setSelectedQuestionId(null);
    setDirtySlugs((current) => ({ ...current, [draft.template.questionnaireSlug]: true }));
    showToast("Draft questionnaire created");
  }

  function openQuestionnaireTemplate(args: { activeTab?: BuilderTab; questionId?: string | null; slug: string }) {
    setActiveSlug(args.slug);
    setActiveTab(args.activeTab ?? "questions");
    setSelectedQuestionId(args.questionId ?? null);
  }

  async function persistActiveTemplate(args?: {
    successMessage?: string | null;
  }) {
    if (!activeTemplateEntry) return false;
    const payload = activeTemplateEntry.template;

    const result = await saveQuestionnaireTemplate({
      transport,
      questionnaireSlug: payload.questionnaireSlug,
      kind: payload.kind,
      deliveryMode: payload.deliveryMode,
      status: payload.status,
      title: payload.title,
      description: payload.description,
      sections: payload.sections,
      distribution: payload.distribution,
      integration: payload.integration,
      ui: payload.ui,
      metadata: payload.metadata,
    });
    if (result.error) {
      showToast(result.error);
      return false;
    }
    if (result.template) {
      const savedEntry = normalizeWorkspaceEntry({ ...activeTemplateEntry, template: result.template as AcceleratorQuestionnaireTemplateRecord });
      setTemplates((current) => current.map((entry) => (
        entry.template.questionnaireSlug === payload.questionnaireSlug ? savedEntry : entry
      )));
      setSavedTemplates((current) => {
        const existingIndex = current.findIndex((entry) => entry.template.questionnaireSlug === payload.questionnaireSlug);
        if (existingIndex >= 0) {
          return current.map((entry, index) => (index === existingIndex ? cloneTemplate(savedEntry) : entry));
        }
        return [cloneTemplate(savedEntry), ...current];
      });
    }
    clearDirty(payload.questionnaireSlug);
    if (args?.successMessage !== null) {
      showToast(args?.successMessage ?? "Saved changes");
    }
    return true;
  }

  function saveActiveTemplate() {
    startSaving(() => {
      void persistActiveTemplate();
    });
  }

  async function saveActiveTemplateForCampaign() {
    showToast("Saving questionnaire for campaign");
    return persistActiveTemplate({ successMessage: "Questionnaire ready for campaign" });
  }

  async function exportTemplatesJson() {
    await copyToClipboard(JSON.stringify(templates.map((entry) => entry.template), null, 2), "Questionnaire JSON copied");
  }

  return {
    copyToClipboard,
    createQuestionnaireDraft,
    discardActiveTemplate,
    exportTemplatesJson,
    openQuestionnaireTarget,
    openQuestionnaireTemplate,
    saveActiveTemplate,
    saveActiveTemplateForCampaign,
  };
}
