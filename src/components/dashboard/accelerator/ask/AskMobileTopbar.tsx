"use client";

import { Menu, MoreHorizontal, Sparkles } from "lucide-react";

export function AskMobileTopbar(props: {
  displayQuestion: string | null;
  mobileTopbarScrolled: boolean;
  onOpenHistory: () => void;
  onOpenMore: () => void;
  topActionsDisabled: boolean;
}) {
  const { displayQuestion, mobileTopbarScrolled, onOpenHistory, onOpenMore, topActionsDisabled } = props;
  return (
    <div className="sticky top-0 z-20 bg-[rgba(251,251,250,0.72)] backdrop-blur-[20px] transition-[border-color]" style={{ borderBottom: `0.5px solid ${mobileTopbarScrolled ? "rgba(27,27,24,0.08)" : "transparent"}` }}>
      <div className="flex items-center gap-[10px] px-4 pb-[10px] pt-[calc(env(safe-area-inset-top,0px)+10px)]">
        <button type="button" onClick={onOpenHistory} className="grid h-9 w-9 place-items-center rounded-[10px] text-[#46443E] transition active:scale-[0.92] active:bg-[#F1F0EC]">
          <Menu className="h-5 w-5" strokeWidth={1.6} />
          <span className="sr-only">History</span>
        </button>
        <div className="min-w-0 flex-1">
          <div className="mb-[1px] flex items-center gap-[6px] text-[11px] text-[#87857C]">
            <span className="inline-flex items-center gap-1 rounded-[3px] bg-[var(--color-ai-highlight-soft)] px-[6px] py-[1px] text-[10px] font-semibold tracking-[0.02em] text-[var(--color-ai-highlight-accent)]">
              <Sparkles className="h-[9px] w-[9px]" strokeWidth={1.8} />
              Ask
            </span>
          </div>
          <div className="truncate text-[15px] font-semibold tracking-[-0.012em] text-[#1B1B18]">{displayQuestion ?? "New question"}</div>
        </div>
        <button type="button" onClick={onOpenMore} disabled={topActionsDisabled} className="grid h-9 w-9 place-items-center rounded-[10px] text-[#46443E] transition disabled:opacity-35 active:scale-[0.92] active:bg-[#F1F0EC]">
          <MoreHorizontal className="h-[18px] w-[18px]" strokeWidth={1.6} />
          <span className="sr-only">More actions</span>
        </button>
      </div>
    </div>
  );
}
