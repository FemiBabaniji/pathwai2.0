import { useEffect, useMemo, useState, useTransition } from "react";
import type {
  AcceleratorQuestionnaireWorkspaceTemplate,
} from "@/lib/accelerator/questionnaire-workspace-types";
import { ACCELERATOR_QUESTIONNAIRE_LIBRARY_FILTERS } from "@/lib/accelerator/questionnaire-library-primitives";
import { filterWorkspaceRowsByFilter } from "@/lib/accelerator/workspace-table-primitives";
import {
  buildQuestionnaireCampaignHref,
  buildVisibleQuestionPairs,
  findBlockById,
  readQuestionnaireAutomationPreset,
  findQuestionById,
  normalizeWorkspaceEntry,
} from "./workspace-shared";
import {
  type QuestionnaireWorkspaceTransport,
} from "./questionnaires-client";
import { buildQuestionnaireControllerBootstrapState } from "./questionnaire-controller-bootstrap";
import { createQuestionnaireQuestionEditActions } from "./questionnaire-controller-question-edit-actions";
import { createQuestionnaireQuestionTargetActions } from "./questionnaire-controller-question-target-actions";
import { createQuestionnaireBlockEditActions } from "./questionnaire-controller-block-edit-actions";
import { createQuestionnaireSectionActions } from "./questionnaire-controller-section-actions";
import { createQuestionnaireStructureActions } from "./questionnaire-controller-structure-actions";
import { createQuestionnaireWorkspaceActions } from "./questionnaire-controller-workspace-actions";

export function useAcceleratorQuestionnairesController({
  campaignsHref = null,
  creationEntryMode = "library",
  initialActiveSlug = null,
  templates: initialTemplates,
  tenantSlug,
  transport,
}: {
  campaignsHref?: string | null;
  creationEntryMode?: "library" | "draft";
  initialActiveSlug?: string | null;
  tenantSlug: string;
  templates: readonly AcceleratorQuestionnaireWorkspaceTemplate[];
  transport: QuestionnaireWorkspaceTransport;
}) {
  const [bootstrapState] = useState(() => buildQuestionnaireControllerBootstrapState({
    initialActiveSlug,
    mode: creationEntryMode,
    templates: initialTemplates,
    tenantSlug,
  }));
  const [templates, setTemplates] = useState<AcceleratorQuestionnaireWorkspaceTemplate[]>(bootstrapState.templates);
  const [savedTemplates, setSavedTemplates] = useState<AcceleratorQuestionnaireWorkspaceTemplate[]>(bootstrapState.savedTemplates);
  const [activeSlug, setActiveSlug] = useState<string | null>(bootstrapState.activeSlug);
  const [activeTab, setActiveTab] = useState<"questions" | "airtable" | "distribution" | "responses">("questions");
  const [libraryFilter, setLibraryFilter] = useState<"all" | "live" | "draft" | "archived">("all");
  const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(bootstrapState.selectedQuestionId);
  const [dirtySlugs, setDirtySlugs] = useState<Record<string, boolean>>(bootstrapState.dirtySlugs);
  const [toast, setToast] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();

  const filteredTemplates = useMemo(() => (
    filterWorkspaceRowsByFilter(
      templates,
      libraryFilter,
      ACCELERATOR_QUESTIONNAIRE_LIBRARY_FILTERS,
    )
  ), [libraryFilter, templates]);

  const activeTemplateEntry = useMemo(
    () => (activeSlug ? templates.find((entry) => entry.template.questionnaireSlug === activeSlug) ?? null : null),
    [activeSlug, templates],
  );

  const visibleQuestionPairs = useMemo(
    () => (activeTemplateEntry ? buildVisibleQuestionPairs(activeTemplateEntry.template) : { pairs: [], hiddenCount: 0 }),
    [activeTemplateEntry],
  );
  const effectiveSelectedQuestionId = activeTemplateEntry && selectedQuestionId
    && findBlockById(activeTemplateEntry.template, selectedQuestionId)
    ? selectedQuestionId
    : null;

  const selectedQuestion = useMemo(
    () => (activeTemplateEntry ? findQuestionById(activeTemplateEntry.template, effectiveSelectedQuestionId) : null),
    [activeTemplateEntry, effectiveSelectedQuestionId],
  );
  const selectedBlock = useMemo(
    () => (activeTemplateEntry ? findBlockById(activeTemplateEntry.template, effectiveSelectedQuestionId) : null),
    [activeTemplateEntry, effectiveSelectedQuestionId],
  );

  useEffect(() => {
    if (!toast) return undefined;
    const timeout = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const currentDirty = activeTemplateEntry ? dirtySlugs[activeTemplateEntry.template.questionnaireSlug] === true : false;
  const currentAutomationPreset = activeTemplateEntry
    ? readQuestionnaireAutomationPreset(activeTemplateEntry.template.distribution)
    : null;
  const currentCampaignHref = activeTemplateEntry
    ? buildQuestionnaireCampaignHref({
        campaignsHref,
        questionnaireSlug: activeTemplateEntry.template.questionnaireSlug,
        automationPreset: currentAutomationPreset,
      })
    : null;

  function showToast(message: string) {
    setToast(message);
  }

  function markDirty(slug: string) {
    setDirtySlugs((current) => ({ ...current, [slug]: true }));
  }

  function updateActiveTemplate(
    updater: (entry: AcceleratorQuestionnaireWorkspaceTemplate) => AcceleratorQuestionnaireWorkspaceTemplate,
  ) {
    if (!activeTemplateEntry) return;
    setTemplates((current) => current.map((entry) => (
      entry.template.questionnaireSlug === activeTemplateEntry.template.questionnaireSlug
        ? normalizeWorkspaceEntry(updater(entry))
        : entry
    )));
    markDirty(activeTemplateEntry.template.questionnaireSlug);
  }

  function clearDirty(slug: string) {
    setDirtySlugs((current) => {
      const next = { ...current };
      delete next[slug];
      return next;
    });
  }

  const {
    openSectionActions,
    renameActiveSection,
  } = createQuestionnaireSectionActions({
    activeTemplateEntry,
    setSelectedQuestionId,
    showToast,
    updateActiveTemplate,
  });

  const {
    editQuestionHelpText,
    editQuestionOptions,
    editQuestionType,
    editQuestionValidationFormat,
    editQuestionValidationNumber,
    renameQuestion,
    setQuestionHelpText,
    setQuestionLabel,
  } = createQuestionnaireQuestionEditActions({
    showToast,
    updateActiveTemplate,
  });

  const { editQuestionTarget } = createQuestionnaireQuestionTargetActions({
    showToast,
    updateActiveTemplate,
  });
  const {
    addRequestField,
    deleteRequestField,
    editRequestDescription,
    editRequestFieldHelpText,
    editRequestFieldOptions,
    editRequestFieldType,
    editUploadAcceptedFileTypes,
    editUploadHelpText,
    editUploadMaxFiles,
    renameRequestBlock,
    renameRequestField,
    renameUploadBlock,
    setUploadBlockHelpText,
    setUploadBlockLabel,
    toggleBlockRequired,
    toggleRequestFieldRequired,
  } = createQuestionnaireBlockEditActions({
    showToast,
    updateActiveTemplate,
  });

  const {
    cycleQuestionnaireStatus,
    deleteBlock,
    duplicateQuestion,
    duplicateRequestBlock,
    duplicateUploadBlock,
    insertBlock,
    openQuestionActions,
    promptForAdd,
  } = createQuestionnaireStructureActions({
    activeTemplateEntry,
    editQuestionHelpText,
    editQuestionOptions,
    editQuestionTarget,
    editQuestionType,
    setSelectedQuestionId,
    showToast,
    updateActiveTemplate,
  });

  const {
    copyToClipboard,
    createQuestionnaireDraft,
    discardActiveTemplate,
    exportTemplatesJson,
    openQuestionnaireTarget,
    openQuestionnaireTemplate,
    saveActiveTemplate,
    saveActiveTemplateForCampaign,
  } = createQuestionnaireWorkspaceActions({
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
  });

  return {
    activeSlug,
    activeTab,
    activeTemplateEntry,
    copyToClipboard,
    createQuestionnaireDraft,
    currentCampaignHref,
    currentDirty,
    cycleQuestionnaireStatus,
    deleteBlock,
    deleteRequestField,
    discardActiveTemplate,
    duplicateQuestion,
    duplicateRequestBlock,
    duplicateUploadBlock,
    addRequestField,
    editQuestionHelpText,
    editQuestionOptions,
    editQuestionTarget,
    editQuestionType,
    editQuestionValidationFormat,
    editQuestionValidationNumber,
    editRequestDescription,
    editRequestFieldHelpText,
    editRequestFieldOptions,
    editRequestFieldType,
    editUploadAcceptedFileTypes,
    editUploadHelpText,
    editUploadMaxFiles,
    effectiveSelectedQuestionId,
    exportTemplatesJson,
    filteredTemplates,
    isSaving,
    insertBlock,
    libraryFilter,
    openQuestionActions,
    openQuestionnaireTarget,
    openQuestionnaireTemplate,
    openSectionActions,
    promptForAdd,
    renameActiveSection,
    renameQuestion,
    renameRequestBlock,
    renameRequestField,
    renameUploadBlock,
    saveActiveTemplate,
    saveActiveTemplateForCampaign,
    setQuestionHelpText,
    setQuestionLabel,
    setUploadBlockHelpText,
    setUploadBlockLabel,
    selectedBlock,
    selectedQuestion,
    selectedQuestionId,
    setActiveSlug,
    setActiveTab,
    setLibraryFilter,
    setSelectedQuestionId,
    showToast,
    templates,
    toast,
    toggleBlockRequired,
    toggleRequestFieldRequired,
    updateActiveTemplate,
    visibleQuestionPairs,
  };
}

export type AcceleratorQuestionnairesController = ReturnType<typeof useAcceleratorQuestionnairesController>;
