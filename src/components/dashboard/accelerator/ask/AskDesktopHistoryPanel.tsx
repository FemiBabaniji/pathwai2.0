"use client";

import { Bookmark, Plus, Trash2 } from "lucide-react";
import type { AcceleratorAskController } from "./useAcceleratorAskController";
import { formatRelativeTime } from "./ask-view-utils";

export function AskDesktopHistoryPanel(props: {
  className?: string;
  controller: AcceleratorAskController;
  tenantName: string;
}) {
  const { className = "", controller, tenantName } = props;

  return (
    <aside className={`flex h-full min-h-0 flex-col overflow-hidden rounded-[20px] border border-[rgba(27,27,24,0.08)] bg-white shadow-[0_18px_50px_rgba(27,27,24,0.08)] ${className}`.trim()}>
      <div className="border-b border-[rgba(27,27,24,0.08)] px-4 py-4">
        <div className="text-[14px] font-semibold tracking-[-0.01em] text-[#1B1B18]">Ask history</div>
        <div className="mt-1 text-[12px] text-[#87857C]">{tenantName}</div>
      </div>

      <div className="border-b border-[rgba(27,27,24,0.08)] px-4 py-3">
        <button
          type="button"
          onClick={controller.resetToEmpty}
          className="flex w-full items-center justify-center gap-2 rounded-[12px] border border-[rgba(27,27,24,0.14)] bg-[#FBFBFA] px-3 py-[10px] text-[13px] font-medium text-[#1B1B18] transition hover:bg-[#F1F0EC]"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={1.8} />
          New question
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
        {controller.liveRun ? (
          <div className="mb-4 rounded-[16px] border border-[rgba(91,63,204,0.14)] bg-[var(--color-ai-highlight-soft)]/55 px-3 py-3">
            <div className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--color-ai-highlight-accent)]">Working now</div>
            <div className="mt-2 text-[13px] font-medium leading-5 text-[#1B1B18]">{controller.liveRun.questionText}</div>
            <div className="mt-2 inline-flex items-center gap-[6px] text-[11px] text-[var(--color-ai-highlight-accent)]">
              <span className="inline-block h-[6px] w-[6px] rounded-full bg-[var(--color-ai-highlight-accent)]" />
              Thinking through the latest snapshot
            </div>
          </div>
        ) : null}

        {controller.historySections.length === 0 ? (
          <div className="rounded-[16px] border border-dashed border-[rgba(27,27,24,0.12)] bg-[#FBFBFA] px-4 py-5 text-[13px] leading-6 text-[#6C6A63]">
            Saved threads and recent questions will show up here once you start asking.
          </div>
        ) : null}

        {controller.historySections.map((section) => (
          <div key={section.label} className="mb-4 flex flex-col gap-1 last:mb-0">
            <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#87857C]">{section.label}</div>
            {section.threads.map((thread) => {
              const active = controller.activeThread?.thread.id === thread.id;
              const deleting = controller.deletingThreadId === thread.id;
              const threadLabel = thread.latestQuestionText ?? thread.title;

              return (
                <div key={thread.id} className="group relative">
                  <button
                    type="button"
                    onClick={() => void controller.loadThread(thread.id)}
                    disabled={deleting}
                    className={`w-full rounded-[14px] px-3 py-3 pr-10 text-left transition disabled:cursor-not-allowed disabled:opacity-50 ${
                      active
                        ? "border border-[rgba(27,27,24,0.08)] bg-[#FBFBFA] text-[#1B1B18] shadow-[0_10px_30px_rgba(27,27,24,0.06)]"
                        : "text-[#46443E] hover:bg-[#F7F5EF] hover:text-[#1B1B18]"
                    }`}
                  >
                    <div className="line-clamp-2 text-[13px] font-medium leading-5">{threadLabel}</div>
                    <div className="mt-2 flex items-center gap-1.5 text-[11px] text-[#87857C]">
                      {thread.saved ? <Bookmark className="h-3 w-3" strokeWidth={1.8} /> : null}
                      <span suppressHydrationWarning>{formatRelativeTime(thread.latestMessageAt ?? thread.updatedAt)}</span>
                    </div>
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete chat: ${threadLabel}`}
                    onClick={() => void controller.deleteThread(thread.id)}
                    disabled={deleting}
                    className={`absolute right-[8px] top-[10px] grid h-8 w-8 place-items-center rounded-[10px] text-[#87857C] transition hover:bg-[#FBE9E8] hover:text-[#B5302E] disabled:cursor-not-allowed disabled:opacity-40 ${
                      active ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                    }`}
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                  </button>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </aside>
  );
}
