"use client";

import { use } from "react";
import { SendHorizontal } from "lucide-react";
import dynamic from "next/dynamic";
import type { AcceleratorTenantWorkspaceUiConfig } from "@/lib/accelerator/workspace-ui";
import {
  BFN_SETTINGS_TOKENS,
  SettingsInlineMessage,
} from "@/components/dashboard/accelerator/settings/BfnSettingsUi";
import { buildWorkflowExportHref } from "./campaign-workflow-definitions";
import {
  DEFAULT_CAMPAIGN_STUDIO_TRANSPORT,
} from "./campaigns-client";
import {
  DEFAULT_CAMPAIGN_WORKSPACE_UI_CONFIG,
} from "./campaigns-ui";
import { useCampaignStudioState } from "./useCampaignStudioState";
import { CampaignViewLoading, type SimplifiedCampaignAdminPageProps } from "./simplified-campaign-admin-page-shared";

const CampaignLibraryView = dynamic(() => import("./CampaignLibraryView"), {
  loading: () => <CampaignViewLoading label="Loading campaigns…" />,
});

const CampaignWorkflowEditor = dynamic(() => import("./CampaignWorkflowEditor"), {
  loading: () => <CampaignViewLoading label="Loading workflow editor…" />,
});

export default function SimplifiedCampaignAdminPageContent({
  campaignsHref = null,
  seed,
  initialStatePromise,
  directoryHref = null,
  initialDraft,
  questionnaireAiHighlightColor = null,
  questionnaireTemplates,
  questionnaireTemplatesPromise,
  questionnaireWorkspaceUiConfig,
  questionnairesHref = null,
  requestsHref = null,
  tenantSlug = "",
  transport = DEFAULT_CAMPAIGN_STUDIO_TRANSPORT,
  uiConfig = DEFAULT_CAMPAIGN_WORKSPACE_UI_CONFIG,
}: SimplifiedCampaignAdminPageProps) {
  const resolvedState = initialStatePromise
    ? use(initialStatePromise)
    : {
        initialDraft: initialDraft ?? null,
        seed: seed!,
      };
  const {
    activeDefinition,
    activePreset,
    attachedAutomationPreset,
    attachedQuestionnaire,
    attachedQuestionnaireTemplateSlug,
    attachedQuestionnaireTemplateTitle,
    audienceMode,
    body,
    campaignEnabled,
    clearSelectedPortals,
    closeNode,
    defaultPreset,
    deliveryChannel,
    handleSubmit,
    manualList,
    openNode,
    openWorkflow,
    portalQuery,
    presets,
    previewTargets,
    recipientCount,
    result,
    returnToIndex,
    scheduledDate,
    scheduledTime,
    selectedNode,
    selectedPortalSet,
    selectedTemplateKey,
    selectVisiblePortals,
    setAudienceMode,
    setBody,
    setCampaignEnabled,
    setDeliveryChannel,
    setPortalQuery,
    setScheduledDate,
    setScheduledTime,
    setShowAllRecipients,
    setSubject,
    showAllRecipients,
    statusMessage,
    statusTone,
    subject,
    submittingAction,
    toggleCampaignEnabled,
    toggleSelectedPortal,
    updatingTemplateKey,
    viewMode,
    visiblePortalOptionsCount,
    workflowStatusTone,
  } = useCampaignStudioState(resolvedState.seed, resolvedState.initialDraft, {
    transport,
    uiConfig,
  });

  if (!defaultPreset) {
    return (
      <div style={BFN_SETTINGS_TOKENS}>
        <main
          className="min-h-screen"
          style={{
            background: "var(--color-bfn-bg)",
            color: "var(--color-bfn-ink)",
            fontFamily: "var(--font-bfn-sans)",
          }}
        >
          <div className="px-6 py-10">
            <div
              className="mx-auto max-w-[760px] rounded-[10px] border px-5 py-6"
              style={{
                background: "var(--color-bfn-surface)",
                borderColor: "var(--color-bfn-line)",
              }}
            >
              <div className="flex items-center gap-2 text-[14px] font-medium">
                <SendHorizontal size={16} />
                Campaign presets unavailable
              </div>
              <p className="mt-2 text-[13px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                {uiConfig.presetsUnavailableDescription}
              </p>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="h-full min-h-0" style={BFN_SETTINGS_TOKENS}>
      <main
        className="flex h-full min-h-0 flex-col overflow-hidden"
        style={{
          background: "var(--color-bfn-bg)",
          color: "var(--color-bfn-ink)",
          fontFamily: "var(--font-bfn-sans)",
        }}
      >
        {statusMessage ? (
          <div className="px-7 pt-4">
            <div className="mx-auto max-w-[980px]">
              <SettingsInlineMessage tone={statusTone ?? (result ? "success" : "error")}>
                {statusMessage}
              </SettingsInlineMessage>
            </div>
          </div>
        ) : null}
        <div className="min-h-0 flex-1">
          {viewMode === "index" ? (
            <CampaignLibraryView
              campaignsHref={campaignsHref}
              defaultPreset={defaultPreset}
              exportHref={buildWorkflowExportHref(resolvedState.seed)}
              onCreateCampaign={openWorkflow}
              onSelect={openWorkflow}
              onToggleCampaignEnabled={toggleCampaignEnabled}
              presets={presets}
              questionnaireAiHighlightColor={questionnaireAiHighlightColor}
              questionnaireTemplates={questionnaireTemplates}
              questionnaireTemplatesPromise={questionnaireTemplatesPromise}
              questionnaireWorkspaceUiConfig={questionnaireWorkspaceUiConfig ?? buildFallbackQuestionnaireWorkspaceUiConfig(uiConfig.workspaceLabel)}
              questionnairesHref={questionnairesHref}
              result={result}
              selectedTemplateKey={selectedTemplateKey}
              tenantSlug={tenantSlug}
              uiConfig={uiConfig}
              updatingTemplateKey={updatingTemplateKey}
            />
          ) : activePreset && activeDefinition ? (
            <CampaignWorkflowEditor
              activeDefinition={activeDefinition}
              activePreset={activePreset}
              attachedAutomationPreset={attachedAutomationPreset}
              attachedQuestionnaire={attachedQuestionnaire}
              attachedQuestionnaireTemplateSlug={attachedQuestionnaireTemplateSlug}
              attachedQuestionnaireTemplateTitle={attachedQuestionnaireTemplateTitle}
              audienceMode={audienceMode}
              body={body}
              campaignEnabled={campaignEnabled}
              deliveryChannel={deliveryChannel}
              directoryHref={directoryHref}
              manualList={manualList}
              onAudienceModeChange={setAudienceMode}
              onBackToLibrary={returnToIndex}
              onBodyChange={setBody}
              onCampaignEnabledChange={setCampaignEnabled}
              onClearSelectedPortals={clearSelectedPortals}
              onCloseNode={closeNode}
              onDeliveryChannelChange={setDeliveryChannel}
              onOpenNode={openNode}
              onPortalQueryChange={setPortalQuery}
              onSelectVisiblePortals={selectVisiblePortals}
              onScheduledDateChange={setScheduledDate}
              onScheduledTimeChange={setScheduledTime}
              onShowAllRecipientsToggle={() => setShowAllRecipients((current) => !current)}
              onSubmit={(action, options) => {
                void handleSubmit(action, options);
              }}
              onSubjectChange={setSubject}
              onTogglePortal={toggleSelectedPortal}
              portalQuery={portalQuery}
              previewTargets={previewTargets}
              recipientCount={recipientCount}
              requestsHref={requestsHref}
              result={result}
              scheduledDate={scheduledDate}
              scheduledTime={scheduledTime}
              selectedNode={selectedNode}
              selectedPortalSet={selectedPortalSet}
              showAllRecipients={showAllRecipients}
              statusMessage={statusMessage}
              subject={subject}
              submittingAction={submittingAction}
              templateUpdating={updatingTemplateKey === selectedTemplateKey}
              visiblePortalOptionsCount={visiblePortalOptionsCount}
              workflowStatusTone={workflowStatusTone}
            />
          ) : null}
        </div>
      </main>
    </div>
  );
}

function buildFallbackQuestionnaireWorkspaceUiConfig(
  workspaceLabel: string,
): AcceleratorTenantWorkspaceUiConfig {
  return {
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
    workspaceLabel,
    workspaceSublabel: null,
  };
}
