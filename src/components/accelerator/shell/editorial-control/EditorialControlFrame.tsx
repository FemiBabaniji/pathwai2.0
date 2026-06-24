"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Mailbox, Plus } from "lucide-react";
import type { AcceleratorPortalSkin } from "../accelerator-portal-skin";
import { AcceleratorEditorialFounderAddContentReferenceFlow } from "../AcceleratorEditorialFounderAddContentReferenceFlow";
import { cn } from "@/lib/utils";
import { ComposerMenu } from "./ComposerMenu";
import { ComposerPanel } from "./ComposerPanel";
import {
  FOUNDER_CONTENT_HEADER_ICON_TRIGGER,
  FOUNDER_CONTENT_HEADER_LABEL_TRIGGER,
  FOUNDER_CONTENT_HEADER_TRIGGER,
  FOUNDER_CONTENT_SURFACE,
} from "./constants";
import { EditorialControlSidebarFlow } from "./EditorialControlSidebarFlow";
import { ReviewPanel } from "./ReviewPanel";
import { TimelineView } from "./TimelineView";
import type { EditorialControlController } from "./useEditorialControlController";
import { handleComposerWheel } from "./utils";

type Props = {
  controller: EditorialControlController;
  theme: AcceleratorPortalSkin["theme"];
};

export function EditorialControlFrame({ controller, theme }: Props) {
  const {
    aiPending,
    activeTrigger,
    activeView,
    allowsPortalPublishing,
    applyUpdateTemplate,
    canSubmit,
    canUseComposer,
    capturePreviewDirective,
    captureStage,
    changeTimeline,
    closeComposer,
    composerLoading,
    documentTargetOptions,
    documentTargetWidgetId,
    draftPreview,
    expandedTimelineSourceIds,
    fileInputRef,
    fileRef,
    handleVisibilityScopeChange,
    hasNotificationTrigger,
    hasPendingProposal,
    isCaptureFirstFlow,
    kind,
    notificationBadgeCount,
    notificationTriggerLabel,
    open,
    openComposer,
    openManualComposer,
    openNotifications,
    panelWidth,
    popoverRef,
    requestCapturePreview,
    requestInbox,
    resetCaptureFlowState,
    returnToInboxOrAddContent,
    saveDocumentToPortal,
    selectedFile,
    selectedQuestionnaire,
    selectedRequest,
    selectedUpdateTemplate,
    setActiveTrigger,
    setDocumentTargetWidgetId,
    setExpandedTimelineSourceIds,
    setFileRef,
    setSaveDocumentToPortal,
    setSelectedFile,
    setShowSecondaryTargets,
    setText,
    setView,
    shouldRenderPathwaiNotificationFlow,
    showSecondaryTargets,
    statusMessage,
    submittedDraftText,
    submitContext,
    text,
    updateTemplateKey,
    uploadProgress,
    visibilityOptions,
    visibilityScope,
  } = controller;

  if (composerLoading) {
    return (
      <button
        type="button"
        disabled
        className="inline-flex size-[42px] items-center justify-center rounded-[16px] border border-[#E7E7E2] bg-white text-[#111215] opacity-75"
        aria-label="Loading add content"
      >
        <Plus size={16} />
      </button>
    );
  }

  if (!canUseComposer && !hasPendingProposal) {
    return (
      <button
        type="button"
        className="inline-flex min-h-[42px] items-center justify-center rounded-[16px] px-4 text-[14px] font-semibold transition"
        style={{
          background: theme.palette.surfaceSoft,
          border: `1px solid ${theme.border.strong}`,
          color: theme.palette.text,
          boxShadow: "0 10px 24px rgba(17, 18, 21, 0.06)",
        }}
        onClick={() => {
          if (typeof window !== "undefined") {
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        }}
      >
        Edit profile
      </button>
    );
  }

  return (
    <>
      <div ref={popoverRef} className="relative flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            if (open && activeTrigger === "add") {
              closeComposer();
              return;
            }
            openComposer();
          }}
          className={cn(
            FOUNDER_CONTENT_HEADER_TRIGGER,
            FOUNDER_CONTENT_HEADER_ICON_TRIGGER,
            "overflow-hidden",
            open && activeTrigger === "add" && "bg-[#F7F6F2]",
          )}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label="Add content"
        >
          <Plus size={16} />
          <span className="sr-only">Add content</span>
        </button>

        {hasNotificationTrigger ? (
          <button
            type="button"
            onClick={() => {
              if (open && activeTrigger === "notifications") {
                closeComposer();
                return;
              }
              openNotifications();
            }}
          className={cn(
            FOUNDER_CONTENT_HEADER_TRIGGER,
            FOUNDER_CONTENT_HEADER_LABEL_TRIGGER,
            "overflow-visible",
            open && activeTrigger === "notifications" && "bg-[#F7F6F2]",
          )}
            style={{
              background: "var(--color-bfn-surface)",
              borderColor: "#E6E3DA",
            }}
            aria-expanded={open}
            aria-haspopup="dialog"
            aria-label={notificationTriggerLabel}
          >
            <Mailbox size={15} />
            <span className="hidden text-[13px] font-semibold sm:inline">
              {notificationTriggerLabel}
            </span>
            {notificationBadgeCount > 0 ? (
              <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full border border-[#E6E3DA] bg-[#F7F6F2] px-1.5 text-[10.5px] font-medium text-[#171717]">
                {notificationBadgeCount}
              </span>
            ) : null}
          </button>
        ) : null}

        <AnimatePresence initial={false}>
          {open ? (
            shouldRenderPathwaiNotificationFlow ? null : (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.14, ease: "easeOut" }}
                className="absolute right-0 top-[calc(100%+8px)] z-[65]"
                style={{
                  width: activeTrigger === "add"
                    ? "min(420px, calc(100vw - 1rem))"
                    : panelWidth,
                }}
              >
                <motion.div
                  role="dialog"
                  aria-modal="false"
                  onWheelCapture={handleComposerWheel}
                  className={activeTrigger === "add" ? "bg-transparent shadow-none" : FOUNDER_CONTENT_SURFACE}
                >
                  {activeTrigger === "add" ? (
                    <AcceleratorEditorialFounderAddContentReferenceFlow
                      onClose={closeComposer}
                      onOpenTimeline={() => {
                        setActiveTrigger("notifications");
                        setView("timeline");
                      }}
                    />
                  ) : null}

                  {activeTrigger !== "add" ? (
                    <>
                      {activeView === "menu" ? (
                        <ComposerMenu
                          mode="menu"
                          changeTimelineCount={changeTimeline.length}
                          onClose={closeComposer}
                          onOpenManualComposer={openManualComposer}
                          onOpenTimeline={() => setView("timeline")}
                          statusMessage={statusMessage}
                          uploadProgress={uploadProgress}
                        />
                      ) : null}

                      {activeView === "timeline" ? (
                        <TimelineView
                          changeTimeline={changeTimeline}
                          expandedTimelineSourceIds={expandedTimelineSourceIds}
                          hasRequestInbox={requestInbox.length > 0}
                          onBack={returnToInboxOrAddContent}
                          onClose={closeComposer}
                          onToggleExpandedSourceId={(itemId) => setExpandedTimelineSourceIds((current) => (
                            current.includes(itemId)
                              ? current.filter((entry) => entry !== itemId)
                              : [...current, itemId]
                          ))}
                        />
                      ) : null}

                      {activeView === "compose" && !selectedQuestionnaire ? (
                        <ComposerPanel
                          mode="compose"
                          aiPending={aiPending}
                          allowsPortalPublishing={allowsPortalPublishing}
                          canSubmit={canSubmit}
                          capturePreviewDirective={capturePreviewDirective}
                          captureStage={captureStage}
                          documentTargetOptions={documentTargetOptions}
                          documentTargetWidgetId={documentTargetWidgetId}
                          draftPreview={draftPreview}
                          fileInputRef={fileInputRef}
                          fileRef={fileRef}
                          isCaptureFirstFlow={isCaptureFirstFlow}
                          kind={kind}
                          onApplyUpdateTemplate={applyUpdateTemplate}
                          onBack={returnToInboxOrAddContent}
                          onClose={closeComposer}
                          onDocumentTargetWidgetIdChange={setDocumentTargetWidgetId}
                          onFileRefChange={setFileRef}
                          onRequestCapturePreview={(directive) => {
                            void requestCapturePreview(directive);
                          }}
                          onResetCaptureFlowState={resetCaptureFlowState}
                          onResetUpdateTemplateCopy={() => {
                            if (selectedUpdateTemplate) {
                              setText(selectedUpdateTemplate.scaffold);
                            }
                          }}
                          onSelectedFileChange={setSelectedFile}
                          onSetSaveDocumentToPortal={setSaveDocumentToPortal}
                          onSetShowSecondaryTargets={setShowSecondaryTargets}
                          onSubmit={() => {
                            void submitContext();
                          }}
                          onTextChange={setText}
                          onVisibilityScopeChange={handleVisibilityScopeChange}
                          requestInboxCount={requestInbox.length}
                          saveDocumentToPortal={saveDocumentToPortal}
                          selectedFile={selectedFile}
                          selectedRequest={selectedRequest}
                          selectedUpdateTemplate={selectedUpdateTemplate}
                          showSecondaryTargets={showSecondaryTargets}
                          statusMessage={statusMessage}
                          submittedDraftText={submittedDraftText}
                          text={text}
                          updateTemplateKey={updateTemplateKey}
                          uploadProgress={uploadProgress}
                          visibilityOptions={visibilityOptions}
                          visibilityScope={visibilityScope}
                        />
                      ) : null}

                      {activeView === "review" && hasPendingProposal ? (
                        <ReviewPanel
                          canUseComposer={canUseComposer}
                          hasRequestInbox={Boolean(selectedRequest || requestInbox.length > 0)}
                          onBack={returnToInboxOrAddContent}
                          onClose={closeComposer}
                        />
                      ) : null}
                    </>
                  ) : null}
                </motion.div>
              </motion.div>
            )
          ) : null}
        </AnimatePresence>
      </div>
      {shouldRenderPathwaiNotificationFlow ? (
        <EditorialControlSidebarFlow controller={controller} />
      ) : null}
    </>
  );
}
