"use client";

import { Suspense, use, useMemo, type CSSProperties } from "react";
import {
  Check,
} from "lucide-react";
import type {
  AcceleratorQuestionnaireWorkspaceTemplate,
} from "@/lib/accelerator/questionnaire-workspace-types";
import {
  buildAcceleratorAiHighlightCssVariables,
  resolveAcceleratorAiHighlightTokens,
} from "@/lib/accelerator/ai-highlight";
import type { AcceleratorTenantWorkspaceUiConfig } from "@/lib/accelerator/workspace-ui";
import type { QuestionnaireWorkspaceTransport } from "./questionnaires-client";
import { QuestionnaireBuilderView } from "./QuestionnaireBuilderView";
import { questionnaireWorkspaceStyles } from "./questionnaire-workspace-styles";
import { QuestionnaireLibraryView } from "./QuestionnaireLibraryView";
import { QuestionnaireWorkspaceLoading } from "./QuestionnaireWorkspaceLoading";
import { useAcceleratorQuestionnairesController } from "./useAcceleratorQuestionnairesController";
import {
  buildQuestionnaireCampaignHref,
  readQuestionnaireAutomationPreset,
} from "./workspace-shared";

export function AcceleratorQuestionnairesWorkspace({
  aiHighlightColor = null,
  campaignsHref = null,
  creationEntryMode = "library",
  initialActiveSlug = null,
  mode = "full",
  builderBackLabel,
  onExit,
  tenantSlug,
  templates: initialTemplates,
  templatesPromise,
  transport = {
    templateApiBasePath: "/api/accelerator/questionnaires",
  },
  uiConfig = {
    ask: {
      assistantName: "Ask",
      processingDescription: "Ask is reviewing the latest operator snapshot, checking bounded evidence, and composing a grounded response.",
      workingLabel: "Ask is working",
      workingPlaceholder: "Ask is working on your answer...",
    },
    questionnaire: {
      aiGenerationDescription: "Drafts questions tailored to your accelerator data model and cohort goals.",
      dataSourceBaseLabel: "Operations workspace",
      dataSourceWorkspaceFallback: "Founder pipeline",
      fieldLabel: "Workspace field",
    },
    requests: {
      defaultDescription: "Structured founder request.",
      frameTitle: "Accelerator requests workspace",
      sourceReference: "accelerator_recurring_request_workspace_reference",
    },
    workspaceLabel: "Accelerator workspace",
    workspaceSublabel: null,
  },
}: {
  aiHighlightColor?: string | null;
  campaignsHref?: string | null;
  creationEntryMode?: "library" | "draft";
  initialActiveSlug?: string | null;
  mode?: "full" | "campaignCreation" | "deployedLibrary";
  builderBackLabel?: string;
  onExit?: (() => void) | undefined;
  tenantSlug: string;
  templates?: readonly AcceleratorQuestionnaireWorkspaceTemplate[];
  templatesPromise?: Promise<readonly AcceleratorQuestionnaireWorkspaceTemplate[]>;
  transport?: QuestionnaireWorkspaceTransport;
  uiConfig?: AcceleratorTenantWorkspaceUiConfig;
}) {
  const aiHighlight = useMemo(() => resolveAcceleratorAiHighlightTokens({
    configuredColor: aiHighlightColor,
    fallbackAccent: "#5B3FCC",
  }), [aiHighlightColor]);

  return (
    <div
      className="bfnq-root"
      style={buildAcceleratorAiHighlightCssVariables(aiHighlight) as CSSProperties}
    >
      <style dangerouslySetInnerHTML={{ __html: questionnaireWorkspaceStyles }} />
      <Suspense fallback={<QuestionnaireWorkspaceLoading workspaceLabel={uiConfig.workspaceLabel} />}>
        <AcceleratorQuestionnairesWorkspaceContent
          campaignsHref={campaignsHref}
          builderBackLabel={builderBackLabel}
          creationEntryMode={creationEntryMode}
          initialActiveSlug={initialActiveSlug}
          mode={mode}
          onExit={onExit}
          templates={initialTemplates}
          templatesPromise={templatesPromise}
          tenantSlug={tenantSlug}
          transport={transport}
          uiConfig={uiConfig}
        />
      </Suspense>
    </div>
  );
}

function AcceleratorQuestionnairesWorkspaceContent({
  campaignsHref = null,
  builderBackLabel,
  creationEntryMode,
  initialActiveSlug,
  mode,
  onExit,
  templates: initialTemplates,
  templatesPromise,
  tenantSlug,
  transport,
  uiConfig,
}: {
  campaignsHref?: string | null;
  builderBackLabel?: string;
  creationEntryMode: "library" | "draft";
  initialActiveSlug?: string | null;
  mode: "full" | "campaignCreation" | "deployedLibrary";
  onExit?: (() => void) | undefined;
  templates?: readonly AcceleratorQuestionnaireWorkspaceTemplate[];
  templatesPromise?: Promise<readonly AcceleratorQuestionnaireWorkspaceTemplate[]>;
  tenantSlug: string;
  transport: QuestionnaireWorkspaceTransport;
  uiConfig: AcceleratorTenantWorkspaceUiConfig;
}) {
  const resolvedTemplates = (templatesPromise
    ? use(templatesPromise)
    : initialTemplates ?? []).filter((entry) => (
      mode === "deployedLibrary" ? entry.template.status === "live" : true
    ));
  const resolvedTransport = useMemo(() => ({
    ...transport,
    tenantSlug: transport.tenantSlug ?? tenantSlug,
  }), [tenantSlug, transport]);
  const {
    activeTab,
    activeTemplateEntry,
    copyToClipboard,
    createQuestionnaireDraft,
    currentCampaignHref,
    currentDirty,
    cycleQuestionnaireStatus,
    deleteBlock,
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
    deleteRequestField,
    editRequestDescription,
    editRequestFieldHelpText,
    editRequestFieldOptions,
    editRequestFieldType,
    editUploadAcceptedFileTypes,
    editUploadMaxFiles,
    effectiveSelectedQuestionId,
    exportTemplatesJson,
    filteredTemplates,
    insertBlock,
    isSaving,
    libraryFilter,
    openQuestionActions,
    openSectionActions,
    renameActiveSection,
    renameQuestion,
    renameRequestBlock,
    renameRequestField,
    saveActiveTemplate,
    saveActiveTemplateForCampaign,
    setQuestionHelpText,
    setQuestionLabel,
    setUploadBlockHelpText,
    setUploadBlockLabel,
    selectedBlock,
    selectedQuestion,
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
  } = useAcceleratorQuestionnairesController({
    campaignsHref,
    creationEntryMode,
    initialActiveSlug,
    tenantSlug,
    templates: resolvedTemplates,
    transport: resolvedTransport,
  });
  const campaignCreationMode = mode === "campaignCreation";
  const deployedLibraryMode = mode === "deployedLibrary";

  return (
    <>
      {activeTemplateEntry && !deployedLibraryMode ? (
        <QuestionnaireBuilderView
          activeTab={activeTab}
          activeTemplateEntry={activeTemplateEntry}
          campaignActionLabel={campaignCreationMode ? "Continue to campaign" : "Set up automation"}
          campaignsHref={campaignsHref}
          copyToClipboard={copyToClipboard}
          currentCampaignHref={currentCampaignHref}
          cycleQuestionnaireStatus={cycleQuestionnaireStatus}
          deleteBlock={deleteBlock}
          duplicateQuestion={duplicateQuestion}
          duplicateRequestBlock={duplicateRequestBlock}
          duplicateUploadBlock={duplicateUploadBlock}
          addRequestField={addRequestField}
          editQuestionHelpText={editQuestionHelpText}
          editQuestionOptions={editQuestionOptions}
          editQuestionTarget={editQuestionTarget}
          editQuestionType={editQuestionType}
          editQuestionValidationFormat={editQuestionValidationFormat}
          editQuestionValidationNumber={editQuestionValidationNumber}
          deleteRequestField={deleteRequestField}
          editRequestDescription={editRequestDescription}
          editRequestFieldHelpText={editRequestFieldHelpText}
          editRequestFieldOptions={editRequestFieldOptions}
          editRequestFieldType={editRequestFieldType}
          editUploadAcceptedFileTypes={editUploadAcceptedFileTypes}
          editUploadMaxFiles={editUploadMaxFiles}
          effectiveSelectedQuestionId={effectiveSelectedQuestionId}
          insertBlock={insertBlock}
          isSaving={isSaving}
          openQuestionActions={openQuestionActions}
          onCampaignAction={currentCampaignHref ? () => {
            void navigateToCampaignAfterSave(currentCampaignHref, saveActiveTemplateForCampaign);
          } : undefined}
          openSectionActions={openSectionActions}
          renameActiveSection={renameActiveSection}
          renameQuestion={renameQuestion}
          renameRequestBlock={renameRequestBlock}
          renameRequestField={renameRequestField}
          saveActiveTemplate={saveActiveTemplate}
          setQuestionHelpText={setQuestionHelpText}
          setQuestionLabel={setQuestionLabel}
          setUploadBlockHelpText={setUploadBlockHelpText}
          setUploadBlockLabel={setUploadBlockLabel}
          selectedBlock={selectedBlock}
          selectedQuestion={selectedQuestion}
          onBackOverride={onExit}
          backLabel={builderBackLabel}
          setActiveSlug={setActiveSlug}
          setActiveTab={setActiveTab}
          setSelectedQuestionId={setSelectedQuestionId}
          showToast={showToast}
          tenantSlug={tenantSlug}
          toggleBlockRequired={toggleBlockRequired}
          toggleRequestFieldRequired={toggleRequestFieldRequired}
          uiConfig={uiConfig}
          updateActiveTemplate={updateActiveTemplate}
          visibleQuestionPairs={visibleQuestionPairs}
        />
      ) : (
        <QuestionnaireLibraryView
          backToParentLabel={campaignCreationMode ? "Back to campaigns" : undefined}
          createQuestionnaireDraft={createQuestionnaireDraft}
          filteredTemplates={filteredTemplates}
          hideCreateAction={deployedLibraryMode}
          hideFilters={deployedLibraryMode}
          libraryFilter={libraryFilter}
          onBackToParent={campaignCreationMode ? onExit : undefined}
          onExport={() => void exportTemplatesJson()}
          openTemplate={deployedLibraryMode ? undefined : ({ activeTab: nextTab, slug }) => {
            if (campaignCreationMode) {
              const templateEntry = templates.find((entry) => entry.template.questionnaireSlug === slug) ?? null;
              const campaignHref = templateEntry && templateEntry.template.deliveryMode === "portal_request"
                ? buildQuestionnaireCampaignHref({
                    automationPreset: readQuestionnaireAutomationPreset(templateEntry.template.distribution),
                    campaignsHref,
                    questionnaireSlug: templateEntry.template.questionnaireSlug,
                  })
                : null;
              if (campaignHref) {
                navigateToCampaign(campaignHref);
                return;
              }
            }

            setActiveSlug(slug);
            setActiveTab(nextTab);
            setSelectedQuestionId(null);
          }}
          setLibraryFilter={setLibraryFilter}
          templates={templates}
          workspaceLabel={uiConfig.workspaceLabel}
          workspaceSublabel={uiConfig.workspaceSublabel}
        />
      )}

      <div className={`savebar ${currentDirty ? "show" : ""}`}>
        <span className="summary"><b>Auto-saved</b> · {currentDirty ? "1 change since publish" : "No unpublished changes"}</span>
        <button type="button" onClick={discardActiveTemplate}>Discard</button>
        <button className="primary" type="button" onClick={saveActiveTemplate}>Publish changes</button>
      </div>

      <div className={`toast ${toast ? "show" : ""}`}>
        <Check size={13} />
        <span>{toast ?? "Saved"}</span>
      </div>
    </>
  );
}

function navigateToCampaign(href: string) {
  const navigationEvent = new CustomEvent("accelerator:questionnaire-campaign-navigation", {
    cancelable: true,
    detail: { href },
  });
  if (!window.dispatchEvent(navigationEvent)) return;
  window.location.assign(href);
}

async function navigateToCampaignAfterSave(
  href: string,
  saveActiveTemplateForCampaign: () => Promise<boolean>,
) {
  const saved = await saveActiveTemplateForCampaign();
  if (saved) {
    navigateToCampaign(href);
  }
}
