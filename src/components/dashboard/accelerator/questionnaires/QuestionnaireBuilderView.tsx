"use client";

import { useState } from "react";
import {
  CircleHelp,
  HeartPulse,
  Send,
  Table2,
} from "lucide-react";
import type {
  AcceleratorFormFieldTemplate,
  AcceleratorQuestionnaireQuestion,
  AcceleratorQuestionnaireRequestBlock,
  AcceleratorQuestionnaireSection,
  AcceleratorQuestionnaireUploadBlock,
} from "@/lib/accelerator/questionnaire-templates-shared";
import type { AcceleratorQuestionnaireWorkspaceTemplate } from "@/lib/accelerator/questionnaire-workspace-types";
import type { AcceleratorTenantWorkspaceUiConfig } from "@/lib/accelerator/workspace-ui";
import { QuestionnaireAirtableTab } from "./QuestionnaireAirtableTab";
import { QuestionnaireBuilderHeader } from "./QuestionnaireBuilderHeader";
import { QuestionnaireDistributionTab } from "./QuestionnaireDistributionTab";
import { QuestionnaireInspector } from "./QuestionnaireInspector";
import { QuestionnaireQuestionsTab } from "./QuestionnaireQuestionsTab";
import { QuestionnaireResponsesTab } from "./QuestionnaireResponsesTab";
import { QuestionnaireTemplatePreviewDialog } from "./QuestionnaireTemplatePreviewDialog";
import type {
  BuilderTab,
  QuestionnaireBlockSelection,
  QuestionnaireSelection,
  UpdateActiveQuestionnaireTemplate,
  VisibleQuestionCollection,
} from "./workspace-shared";
import { countQuestions } from "./workspace-template-utils";

export function QuestionnaireBuilderView({
  activeTab,
  activeTemplateEntry,
  backLabel,
  campaignActionLabel,
  campaignsHref,
  copyToClipboard,
  currentCampaignHref,
  cycleQuestionnaireStatus,
  deleteBlock,
  deleteRequestField,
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
  editUploadMaxFiles,
  effectiveSelectedQuestionId,
  insertBlock,
  isSaving,
  openQuestionActions,
  onCampaignAction,
  onBackOverride,
  openSectionActions,
  renameActiveSection,
  renameQuestion,
  renameRequestBlock,
  renameRequestField,
  saveActiveTemplate,
  setQuestionHelpText,
  setQuestionLabel,
  setUploadBlockHelpText,
  setUploadBlockLabel,
  selectedBlock,
  selectedQuestion,
  setActiveSlug,
  setActiveTab,
  setSelectedQuestionId,
  showToast,
  tenantSlug,
  toggleBlockRequired,
  toggleRequestFieldRequired,
  uiConfig,
  updateActiveTemplate,
  visibleQuestionPairs,
}: {
  activeTab: BuilderTab;
  activeTemplateEntry: AcceleratorQuestionnaireWorkspaceTemplate;
  backLabel?: string;
  campaignActionLabel?: string;
  campaignsHref: string | null;
  copyToClipboard: (value: string, successMessage: string) => Promise<void>;
  currentCampaignHref: string | null;
  cycleQuestionnaireStatus: () => void;
  deleteBlock: (args: { blockId: string; label: string; sectionId: string }) => void;
  deleteRequestField: (block: AcceleratorQuestionnaireRequestBlock, field: AcceleratorFormFieldTemplate) => void;
  duplicateQuestion: (question: AcceleratorQuestionnaireQuestion, sectionId: string) => void;
  duplicateRequestBlock: (block: AcceleratorQuestionnaireRequestBlock, sectionId: string) => void;
  duplicateUploadBlock: (block: AcceleratorQuestionnaireUploadBlock, sectionId: string) => void;
  addRequestField: (block: AcceleratorQuestionnaireRequestBlock) => void;
  editQuestionHelpText: (question: AcceleratorQuestionnaireQuestion) => void;
  editQuestionOptions: (question: AcceleratorQuestionnaireQuestion) => void;
  editQuestionTarget: (question: AcceleratorQuestionnaireQuestion) => void;
  editQuestionType: (question: AcceleratorQuestionnaireQuestion) => void;
  editQuestionValidationFormat: (question: AcceleratorQuestionnaireQuestion) => void;
  editQuestionValidationNumber: (
    question: AcceleratorQuestionnaireQuestion,
    key: "maxLength" | "minLength",
    label: string,
  ) => void;
  editRequestDescription: (block: AcceleratorQuestionnaireRequestBlock) => void;
  editRequestFieldHelpText: (block: AcceleratorQuestionnaireRequestBlock, field: AcceleratorFormFieldTemplate) => void;
  editRequestFieldOptions: (block: AcceleratorQuestionnaireRequestBlock, field: AcceleratorFormFieldTemplate) => void;
  editRequestFieldType: (block: AcceleratorQuestionnaireRequestBlock, field: AcceleratorFormFieldTemplate) => void;
  editUploadAcceptedFileTypes: (block: AcceleratorQuestionnaireUploadBlock) => void;
  editUploadMaxFiles: (block: AcceleratorQuestionnaireUploadBlock) => void;
  effectiveSelectedQuestionId: string | null;
  insertBlock: (args: { afterQuestionId: string | null; sectionId: string; type: "question" | "document" | "request" | "section" }) => void;
  isSaving: boolean;
  openQuestionActions: (args: { question: AcceleratorQuestionnaireQuestion; sectionId: string }) => void;
  onCampaignAction?: (() => void) | undefined;
  onBackOverride?: (() => void) | undefined;
  openSectionActions: (section: AcceleratorQuestionnaireSection) => void;
  renameActiveSection: (section: AcceleratorQuestionnaireSection) => void;
  renameQuestion: (question: AcceleratorQuestionnaireQuestion) => void;
  renameRequestBlock: (block: AcceleratorQuestionnaireRequestBlock) => void;
  renameRequestField: (block: AcceleratorQuestionnaireRequestBlock, field: AcceleratorFormFieldTemplate) => void;
  saveActiveTemplate: () => void;
  setQuestionHelpText: (question: AcceleratorQuestionnaireQuestion, nextHelpText: string) => void;
  setQuestionLabel: (question: AcceleratorQuestionnaireQuestion, nextLabel: string) => void;
  setUploadBlockHelpText: (block: AcceleratorQuestionnaireUploadBlock, nextHelpText: string) => void;
  setUploadBlockLabel: (block: AcceleratorQuestionnaireUploadBlock, nextLabel: string) => void;
  selectedBlock: QuestionnaireBlockSelection | null;
  selectedQuestion: QuestionnaireSelection | null;
  setActiveSlug: (slug: string | null) => void;
  setActiveTab: (tab: BuilderTab) => void;
  setSelectedQuestionId: (questionId: string | null) => void;
  showToast: (message: string) => void;
  tenantSlug: string;
  toggleBlockRequired: (block: AcceleratorQuestionnaireUploadBlock | AcceleratorQuestionnaireRequestBlock) => void;
  toggleRequestFieldRequired: (block: AcceleratorQuestionnaireRequestBlock, field: AcceleratorFormFieldTemplate) => void;
  uiConfig: AcceleratorTenantWorkspaceUiConfig;
  updateActiveTemplate: UpdateActiveQuestionnaireTemplate;
  visibleQuestionPairs: VisibleQuestionCollection;
}) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const inspectorOpen = selectedBlock !== null || selectedQuestion !== null;

  return (
    <div>
      <QuestionnaireBuilderHeader
        activeTemplateEntry={activeTemplateEntry}
        campaignActionLabel={campaignActionLabel}
        currentCampaignHref={currentCampaignHref}
        copyToClipboard={copyToClipboard}
        cycleQuestionnaireStatus={cycleQuestionnaireStatus}
        isSaving={isSaving}
        onBack={() => {
          if (onBackOverride) {
            onBackOverride();
            return;
          }
          setActiveSlug(null);
          setActiveTab("questions");
        }}
        backLabel={backLabel}
        onCampaignAction={onCampaignAction}
        onPreview={() => setPreviewOpen(true)}
        onSave={saveActiveTemplate}
        showToast={showToast}
        tenantSlug={tenantSlug}
        uiConfig={uiConfig}
      />

      <div className={`builder ${inspectorOpen ? "inspector-open" : ""}`}>
        <div className="builder-main">
          <div className="builder-tabs">
            {([
              { id: "questions", label: "Questions", icon: CircleHelp },
              { id: "airtable", label: "Airtable", icon: Table2 },
              { id: "distribution", label: "Distribution", icon: Send },
              { id: "responses", label: "Responses", icon: HeartPulse },
            ] as const).map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  className={`btab ${activeTab === tab.id ? "active" : ""}`}
                  onClick={() => setActiveTab(tab.id)}
                  type="button"
                >
                  <Icon size={12} />
                  {tab.label}
                  {tab.id === "questions" ? (
                    <span className="ct">{countQuestions(activeTemplateEntry.template.sections)}</span>
                  ) : null}
                  {tab.id === "responses" ? (
                    <span className="ct">{activeTemplateEntry.responseSummary.total}</span>
                  ) : null}
                  {tab.id === "airtable" && activeTemplateEntry.template.integration.airtable?.connected ? (
                    <span className="status-pill live" style={{ marginLeft: 2 }}>
                      <span className="dot" />
                      Connected
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {activeTab === "questions" ? (
            <QuestionnaireQuestionsTab
              activeTemplateEntry={activeTemplateEntry}
              deleteBlock={deleteBlock}
              duplicateQuestion={duplicateQuestion}
              duplicateRequestBlock={duplicateRequestBlock}
              duplicateUploadBlock={duplicateUploadBlock}
              insertBlock={insertBlock}
              editQuestionHelpText={editQuestionHelpText}
              editQuestionOptions={editQuestionOptions}
              effectiveSelectedQuestionId={effectiveSelectedQuestionId}
              openQuestionActions={openQuestionActions}
              openSectionActions={openSectionActions}
              renameActiveSection={renameActiveSection}
              renameQuestion={renameQuestion}
              setSelectedQuestionId={setSelectedQuestionId}
              showToast={showToast}
              updateActiveTemplate={updateActiveTemplate}
              visibleQuestionPairs={visibleQuestionPairs}
            />
          ) : null}

          {activeTab === "airtable" ? (
            <QuestionnaireAirtableTab
              activeTemplateEntry={activeTemplateEntry}
              dataSourceBaseLabel={uiConfig.questionnaire.dataSourceBaseLabel}
              dataSourceWorkspaceFallback={uiConfig.questionnaire.dataSourceWorkspaceFallback}
              fieldLabel={uiConfig.questionnaire.fieldLabel}
              showToast={showToast}
              updateActiveTemplate={updateActiveTemplate}
            />
          ) : null}

          {activeTab === "distribution" ? (
            <QuestionnaireDistributionTab
              activeTemplateEntry={activeTemplateEntry}
              campaignActionLabel={campaignActionLabel}
              campaignsHref={campaignsHref}
              copyToClipboard={copyToClipboard}
              currentCampaignHref={currentCampaignHref}
              onCampaignAction={onCampaignAction}
              showToast={showToast}
              tenantSlug={tenantSlug}
              updateActiveTemplate={updateActiveTemplate}
            />
          ) : null}

          {activeTab === "responses" ? (
            <QuestionnaireResponsesTab activeTemplateEntry={activeTemplateEntry} />
          ) : null}
        </div>

        {inspectorOpen ? (
          <QuestionnaireInspector
            addRequestField={addRequestField}
            deleteRequestField={deleteRequestField}
            editQuestionTarget={editQuestionTarget}
            editQuestionType={editQuestionType}
            editQuestionValidationFormat={editQuestionValidationFormat}
            editQuestionValidationNumber={editQuestionValidationNumber}
            editRequestDescription={editRequestDescription}
            editRequestFieldHelpText={editRequestFieldHelpText}
            editRequestFieldOptions={editRequestFieldOptions}
            editRequestFieldType={editRequestFieldType}
            editUploadAcceptedFileTypes={editUploadAcceptedFileTypes}
            editUploadMaxFiles={editUploadMaxFiles}
            renameRequestBlock={renameRequestBlock}
            renameRequestField={renameRequestField}
            setQuestionHelpText={setQuestionHelpText}
            setQuestionLabel={setQuestionLabel}
            setUploadBlockHelpText={setUploadBlockHelpText}
            setUploadBlockLabel={setUploadBlockLabel}
            selectedBlock={selectedBlock}
            selectedQuestion={selectedQuestion}
            showToast={showToast}
            toggleBlockRequired={toggleBlockRequired}
            toggleRequestFieldRequired={toggleRequestFieldRequired}
            updateActiveTemplate={updateActiveTemplate}
          />
        ) : null}
      </div>

      {previewOpen ? (
        <QuestionnaireTemplatePreviewDialog
          onClose={() => setPreviewOpen(false)}
          template={activeTemplateEntry.template}
        />
      ) : null}
    </div>
  );
}
