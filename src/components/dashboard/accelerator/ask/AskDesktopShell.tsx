"use client";

import { useState } from "react";
import { ArrowRight, Bookmark, Clock3, Download, Sparkles, Trash2, X } from "lucide-react";
import type { AcceleratorTenantWorkspaceUiConfig } from "@/lib/accelerator/workspace-ui";
import { AskComposer } from "./AskComposer";
import { AskDesktopContent } from "./AskDesktopContent";
import { AskDesktopHistoryPanel } from "./AskDesktopHistoryPanel";
import type { AcceleratorAskController } from "./useAcceleratorAskController";

export function AskDesktopShell(props: {
  controller: AcceleratorAskController;
  tenantName: string;
  uiConfig: AcceleratorTenantWorkspaceUiConfig;
}) {
  const { controller, tenantName, uiConfig } = props;
  const [isHistoryVisible, setIsHistoryVisible] = useState(true);

  function handleToggleHistory() {
    setIsHistoryVisible((current) => !current);
  }

  return (
    <main className="hidden min-w-0 min-[721px]:block">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[rgba(27,27,24,0.08)] bg-[#FBFBFA] px-5 py-3 md:px-7">
        <div className="flex items-center gap-2 text-[13px] text-[#87857C]">
          <span className="inline-flex items-center gap-1 rounded-[4px] bg-[var(--color-ai-highlight-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-ai-highlight-accent)]"><Sparkles className="h-3 w-3" strokeWidth={1.8} />Ask</span>
          <span>/</span>
          <span className="font-medium text-[#1B1B18]">{controller.displayQuestion ?? "New question"}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Toggle ask history"
            aria-expanded={isHistoryVisible}
            onClick={handleToggleHistory}
            className="inline-flex h-8 items-center gap-2 rounded-[6px] border border-[rgba(27,27,24,0.14)] bg-white px-3 text-[13px] text-[#46443E] shadow-[0_1px_0_rgba(27,27,24,0.02)] transition hover:bg-[#F1F0EC] hover:text-[#1B1B18]"
          >
            <Clock3 className="h-3.5 w-3.5" strokeWidth={1.8} />
            {isHistoryVisible ? "Hide history" : "Show history"}
          </button>
          <button type="button" onClick={() => void controller.toggleSave()} disabled={controller.topActionsDisabled} className="inline-flex h-8 items-center gap-2 rounded-[6px] px-3 text-[13px] text-[#46443E] transition disabled:cursor-not-allowed disabled:opacity-40 hover:bg-[#F1F0EC] hover:text-[#1B1B18]"><Bookmark className="h-3.5 w-3.5" strokeWidth={1.8} />Save</button>
          <button type="button" aria-label="Delete thread" onClick={() => { if (controller.activeThread) void controller.deleteThread(controller.activeThread.thread.id); }} disabled={controller.topActionsDisabled} className="inline-flex h-8 items-center gap-2 rounded-[6px] px-3 text-[13px] text-[#B5302E] transition disabled:cursor-not-allowed disabled:opacity-40 hover:bg-[#FBE9E8]"><Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />{controller.isDeletingActiveThread ? "Deleting..." : "Delete"}</button>
          <button type="button" onClick={controller.exportActiveThread} disabled={controller.topActionsDisabled} className="inline-flex h-8 items-center gap-2 rounded-[6px] border border-[rgba(27,27,24,0.14)] bg-white px-3 text-[13px] text-[#46443E] shadow-[0_1px_0_rgba(27,27,24,0.02)] transition disabled:cursor-not-allowed disabled:opacity-40 hover:bg-[#F1F0EC] hover:text-[#1B1B18]"><Download className="h-3.5 w-3.5" strokeWidth={1.8} />Export</button>
        </div>
      </div>
      <div className="relative">
        <div className={`mx-auto grid min-h-[calc(100vh-64px)] w-full max-w-[1360px] gap-6 px-5 pb-8 pt-8 md:px-8 ${isHistoryVisible ? "min-[1180px]:grid-cols-[minmax(0,1fr)_320px]" : ""}`}>
          <div className="min-w-0">
            <div className="mx-auto flex min-h-full w-full max-w-[920px] flex-col">
              <AskDesktopContent controller={controller} uiConfig={uiConfig} />
              <div className="mt-6 pt-2">
                <AskComposer compact isSubmitting={controller.isSubmitting} onChange={controller.setQuestionText} onSubmit={() => void controller.submitQuestion(controller.questionText)} placeholder={controller.placeholder} questionText={controller.questionText} submitIcon={<ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />} />
              </div>
            </div>
          </div>
          {isHistoryVisible ? (
            <div className="hidden min-[1180px]:block">
              <AskDesktopHistoryPanel
                className="min-[1180px]:sticky min-[1180px]:top-[88px] min-[1180px]:h-[calc(100vh-120px)]"
                controller={controller}
                tenantName={tenantName}
              />
            </div>
          ) : null}
        </div>

        {isHistoryVisible ? (
          <>
            <button
              type="button"
              aria-label="Close ask history"
              onClick={() => setIsHistoryVisible(false)}
              className="fixed inset-x-0 bottom-0 top-[57px] z-20 hidden bg-[rgba(20,20,18,0.28)] backdrop-blur-[2px] min-[721px]:block min-[1180px]:hidden"
            />
            <div className="fixed bottom-6 right-6 top-[80px] z-30 hidden w-[320px] min-[721px]:block min-[1180px]:hidden">
              <div className="mb-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => setIsHistoryVisible(false)}
                  className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-[rgba(27,27,24,0.14)] bg-white px-3 text-[13px] font-medium text-[#46443E] shadow-[0_12px_32px_rgba(27,27,24,0.14)] transition hover:bg-[#F1F0EC] hover:text-[#1B1B18]"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.8} />
                  Close
                </button>
              </div>
              <AskDesktopHistoryPanel controller={controller} tenantName={tenantName} />
            </div>
          </>
        ) : null}
      </div>
      {controller.toast ? <div className="fixed bottom-24 left-1/2 z-20 hidden -translate-x-1/2 rounded-[8px] bg-[#1B1B18] px-4 py-2 text-[13px] text-white shadow-[0_8px_24px_rgba(0,0,0,0.18)] min-[721px]:block">{controller.toast}</div> : null}
    </main>
  );
}
