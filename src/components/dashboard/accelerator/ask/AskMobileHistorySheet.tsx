"use client";

import { Bookmark, Plus, Trash2 } from "lucide-react";
import type { AcceleratorAskController } from "./useAcceleratorAskController";
import { formatRelativeTime } from "./ask-view-utils";

export function AskMobileHistorySheet(props: {
  controller: AcceleratorAskController;
  isOpen: boolean;
  tenantName: string;
}) {
  const {
    controller,
    isOpen,
    tenantName,
  } = props;
  return (
    <aside className={`fixed inset-y-0 left-0 z-[101] flex w-[min(300px,86vw)] flex-col bg-[#FBFBFA] pb-[env(safe-area-inset-bottom,0px)] pt-[env(safe-area-inset-top,0px)] shadow-[0_0_0_0.5px_rgba(27,27,24,0.08)] transition-transform ${isOpen ? "translate-x-0" : "-translate-x-full"}`}>
      <div className="flex items-center gap-[10px] border-b border-[rgba(27,27,24,0.08)] px-4 py-[14px]">
        <div className="grid h-[30px] w-[30px] place-items-center rounded-[8px] bg-[#1B1B18] text-[13px] font-semibold text-white">B</div>
        <div className="min-w-0">
          <div className="truncate text-[14px] font-semibold text-[#1B1B18]">{tenantName}</div>
          <div className="truncate text-[11.5px] text-[#87857C]">Operator console</div>
        </div>
      </div>
      <button type="button" onClick={controller.resetToEmpty} className="mx-3 mb-[6px] mt-3 flex items-center gap-2 rounded-[10px] border border-[rgba(27,27,24,0.14)] bg-white px-3 py-[9px] text-[13px] font-medium text-[#1B1B18] transition active:scale-[0.98] active:bg-[#F1F0EC]">
        <Plus className="h-[13px] w-[13px]" strokeWidth={1.8} />
        New question
      </button>
      <div className="flex-1 overflow-y-auto px-2 pb-3">
        {controller.mobileHistorySections.map((section) => (
          <div key={section.label} className="mb-3 flex flex-col gap-px">
            <div className="px-[10px] py-[4px] text-[11px] font-semibold uppercase tracking-[0.04em] text-[#87857C]">{section.label}</div>
            {section.label === "Today" && controller.liveRun ? (
              <button type="button" className="w-full rounded-[10px] bg-white px-[10px] py-[9px] text-left text-[13px] font-medium text-[#1B1B18] shadow-[0_0_0_0.5px_rgba(27,27,24,0.14)]">
                <div className="line-clamp-2">{controller.liveRun.questionText}</div>
                <div className="mt-[2px] inline-flex items-center gap-[5px] text-[11px] text-[var(--color-ai-highlight-accent)]">
                  <span className="inline-block h-1 w-1 rounded-full bg-[var(--color-ai-highlight-accent)]" />
                  Thinking…
                </div>
              </button>
            ) : null}
            {section.threads.map((thread) => {
              const active = controller.activeThread?.thread.id === thread.id;
              const deleting = controller.deletingThreadId === thread.id;
              const threadLabel = thread.latestQuestionText ?? thread.title;
              return (
                <div key={thread.id} className={`mb-[2px] flex items-center gap-[6px] rounded-[10px] ${active ? "bg-white shadow-[0_0_0_0.5px_rgba(27,27,24,0.14)]" : ""}`}>
                  <button type="button" onClick={() => { void controller.loadThread(thread.id); controller.closeMobileSheets(); }} disabled={deleting} className={`min-w-0 flex-1 rounded-[10px] px-[10px] py-[9px] text-left text-[13px] disabled:cursor-not-allowed disabled:opacity-50 ${active ? "font-medium text-[#1B1B18]" : "text-[#46443E]"}`}>
                    <div className="line-clamp-2">{threadLabel}</div>
                    <div className="mt-[2px] flex items-center gap-[5px] text-[11px] text-[#87857C]">
                      {thread.saved ? <Bookmark className="h-3 w-3" strokeWidth={1.8} /> : null}
                      <span suppressHydrationWarning>{formatRelativeTime(thread.latestMessageAt ?? thread.updatedAt)}</span>
                    </div>
                  </button>
                  <button type="button" aria-label={`Delete chat: ${threadLabel}`} onClick={() => void controller.deleteThread(thread.id)} disabled={deleting} className="mr-[6px] grid h-8 w-8 shrink-0 place-items-center rounded-[8px] text-[#87857C] transition active:bg-[#F6E4E3] active:text-[#B5302E] disabled:cursor-not-allowed disabled:opacity-40">
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                  </button>
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div className="flex items-center gap-[10px] border-t border-[rgba(27,27,24,0.08)] px-[14px] py-3">
        <div className="grid h-[30px] w-[30px] place-items-center rounded-full bg-[#D9D3C2] text-[11px] font-semibold text-[#5C4F1A]">B</div>
        <div className="min-w-0">
          <div className="text-[13px] font-medium text-[#1B1B18]">Operator</div>
          <div className="text-[11.5px] text-[#87857C]">{tenantName}</div>
        </div>
      </div>
    </aside>
  );
}
