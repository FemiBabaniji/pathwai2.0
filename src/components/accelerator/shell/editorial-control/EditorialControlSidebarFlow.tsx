"use client";

import { createPortal } from "react-dom";
import { Check } from "lucide-react";
import { PortalSidebarLayer } from "@/components/portal-system/PortalSidebarPrimitives";
import { RequestInboxSidebar } from "./RequestInboxSidebar";
import { QuestionnaireComposerPanel } from "./questionnaire/QuestionnaireComposerPanel";
import { SubmissionLogView } from "./SubmissionLogView";
import type { EditorialControlController } from "./useEditorialControlController";

type Props = {
  controller: Pick<
    EditorialControlController,
    | "activeView"
    | "aiPending"
    | "canSubmitQuestionnaire"
    | "closeComposer"
    | "closeQuestionnaireOverlayToInbox"
    | "founderLabel"
    | "filteredQuestionnaireSubmissionLog"
    | "logFilter"
    | "openSubmissionLog"
    | "openAddContentReferenceFlow"
    | "openRequestComposer"
    | "pathwaiAwaitingRequests"
    | "pathwaiOverlayRef"
    | "questionnaireAnswers"
    | "questionnaireDraftLogEntries"
    | "questionnaireReceipt"
    | "questionnaireSaveState"
    | "questionnaireSubmissionLog"
    | "requestInbox"
    | "requestedSnapshotCount"
    | "selectedQuestionnaire"
    | "selectedQuestionnaireAnsweredCount"
    | "selectedQuestionnaireProgressPercent"
    | "selectedQuestionnaireRequiredRemaining"
    | "selectedQuestionnaireTotalCount"
    | "selectedRequest"
    | "setExpandedSubmissionIds"
    | "setLogFilter"
    | "setQuestionnaireReceipt"
    | "setView"
    | "submitContext"
    | "toastMessage"
    | "updateQuestionnaireAnswer"
    | "uploadProgress"
    | "expandedSubmissionIds"
  >;
};

export function EditorialControlSidebarFlow({ controller }: Props) {
  if (typeof document === "undefined") {
    return null;
  }

  const {
    activeView,
    aiPending,
    canSubmitQuestionnaire,
    closeComposer,
    closeQuestionnaireOverlayToInbox,
    expandedSubmissionIds,
    filteredQuestionnaireSubmissionLog,
    founderLabel,
    logFilter,
    openAddContentReferenceFlow,
    openRequestComposer,
    openSubmissionLog,
    pathwaiAwaitingRequests,
    pathwaiOverlayRef,
    questionnaireAnswers,
    questionnaireDraftLogEntries,
    questionnaireReceipt,
    questionnaireSaveState,
    questionnaireSubmissionLog,
    requestInbox,
    requestedSnapshotCount,
    selectedQuestionnaire,
    selectedQuestionnaireAnsweredCount,
    selectedQuestionnaireProgressPercent,
    selectedQuestionnaireRequiredRemaining,
    selectedQuestionnaireTotalCount,
    selectedRequest,
    setExpandedSubmissionIds,
    setLogFilter,
    setQuestionnaireReceipt,
    setView,
    submitContext,
    toastMessage,
    updateQuestionnaireAnswer,
    uploadProgress,
  } = controller;

  return createPortal(
    <div ref={pathwaiOverlayRef}>
      <PortalSidebarLayer
        open={activeView !== "submission_log"}
        maxWidth="448px"
        zIndex={140}
        onDismiss={() => {
          if (activeView === "compose" && selectedQuestionnaire) {
            closeQuestionnaireOverlayToInbox();
            return;
          }
          closeComposer();
        }}
      >
        <div className="h-full min-h-0 overflow-hidden p-3">
          <RequestInboxSidebar
            mode="requests"
            onClose={closeComposer}
            onOpenAddContent={openAddContentReferenceFlow}
            onOpenRequestComposer={openRequestComposer}
            onOpenSubmissionLog={openSubmissionLog}
            pathwaiAwaitingRequests={pathwaiAwaitingRequests}
            questionnaireSubmissionLog={questionnaireSubmissionLog}
            requestedSnapshotCount={requestedSnapshotCount}
            uploadProgress={uploadProgress}
          />
        </div>
      </PortalSidebarLayer>

      {activeView === "compose" && selectedQuestionnaire ? (
        <QuestionnaireComposerPanel
          aiPending={aiPending}
          canSubmitQuestionnaire={canSubmitQuestionnaire}
          founderLabel={founderLabel}
          onBackToInbox={closeQuestionnaireOverlayToInbox}
          onBackToRequestsAfterReceipt={() => {
            setQuestionnaireReceipt(null);
            setView("requests");
          }}
          onOpenSubmissionLog={openSubmissionLog}
          onSubmit={() => {
            void submitContext();
          }}
          onUpdateQuestionnaireAnswer={updateQuestionnaireAnswer}
          questionnaireAnswers={questionnaireAnswers}
          questionnaireReceipt={questionnaireReceipt}
          questionnaireSaveState={questionnaireSaveState}
          selectedQuestionnaire={selectedQuestionnaire}
          selectedQuestionnaireAnsweredCount={selectedQuestionnaireAnsweredCount}
          selectedQuestionnaireProgressPercent={selectedQuestionnaireProgressPercent}
          selectedQuestionnaireRequiredRemaining={selectedQuestionnaireRequiredRemaining}
          selectedQuestionnaireTotalCount={selectedQuestionnaireTotalCount}
          selectedRequest={selectedRequest}
        />
      ) : null}

      {activeView === "submission_log" ? (
        <SubmissionLogView
          expandedSubmissionIds={expandedSubmissionIds}
          filteredQuestionnaireSubmissionLog={filteredQuestionnaireSubmissionLog}
          founderLabel={founderLabel}
          logFilter={logFilter}
          onBack={() => setView("requests")}
          onContinueDraft={openRequestComposer}
          onSetLogFilter={setLogFilter}
          onToggleExpandedSubmissionId={(entryId) => setExpandedSubmissionIds((current) => (
            current.includes(entryId)
              ? current.filter((id) => id !== entryId)
              : [...current, entryId]
          ))}
          questionnaireDraftLogEntries={questionnaireDraftLogEntries}
          questionnaireSubmissionLog={questionnaireSubmissionLog}
          requestInbox={requestInbox}
        />
      ) : null}

      {toastMessage ? (
        <div className="fixed bottom-6 left-1/2 z-[180] flex -translate-x-1/2 items-center gap-2 rounded-[8px] bg-[#1B1B18] px-[14px] py-[9px] text-[12.5px] text-white shadow-[0_8px_24px_rgba(0,0,0,0.18)]">
          <Check size={12} strokeWidth={2.4} className="text-[#1F7A4D]" />
          <span>{toastMessage}</span>
        </div>
      ) : null}
    </div>,
    document.body,
  );
}
