"use client";

import { ArrowRight, CircleAlert, Clock3, Sparkles, TrendingUp, UserRound } from "lucide-react";

const suggestions = [
  { prompt: "Which founders are stalling on goal 1?", label: "Which founders are stalling on goal 1?", icon: <CircleAlert className="h-[13px] w-[13px]" strokeWidth={1.8} /> },
  { prompt: "Show me Cohort 7 fundraising momentum", label: "Cohort 7 fundraising momentum", icon: <TrendingUp className="h-[13px] w-[13px]" strokeWidth={1.8} /> },
  { prompt: "Who are the most-requested mentors right now?", label: "Most-requested mentors right now", icon: <UserRound className="h-[13px] w-[13px]" strokeWidth={1.8} /> },
  { prompt: "Which founders haven't logged in for 14+ days?", label: "Founders silent for 14+ days", icon: <Clock3 className="h-[13px] w-[13px]" strokeWidth={1.8} /> },
];

export function AskMobileEmptyState({ onSelect }: { onSelect: (prompt: string) => void }) {
  return (
    <div className="flex min-h-[calc(100dvh-220px)] flex-col items-center justify-center px-0 pb-10 pt-6 text-center">
      <Sparkles className="mb-4 h-9 w-9 text-[var(--color-ai-highlight-accent)]" strokeWidth={1.4} />
      <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#1B1B18]">What would you like to know?</h1>
      <p className="mt-[6px] max-w-[36ch] text-[13.5px] leading-[1.55] text-[#87857C]">
        Ask about your founders, mentors, or campaigns. Answers are grounded in your community data.
      </p>
      <div className="mt-6 w-full space-y-2">
        <div className="text-left text-[11px] font-semibold uppercase tracking-[0.04em] text-[#87857C]">Try one of these</div>
        {suggestions.map((suggestion) => (
          <button
            key={suggestion.prompt}
            type="button"
            onClick={() => onSelect(suggestion.prompt)}
            className="flex w-full items-center gap-[10px] rounded-[14px] border border-[rgba(27,27,24,0.08)] bg-white px-[14px] py-3 text-left text-[13.5px] text-[#1B1B18] transition active:scale-[0.985] active:bg-[#F6F5F2]"
          >
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-[7px] bg-[var(--color-ai-highlight-soft)] text-[var(--color-ai-highlight-accent)]">{suggestion.icon}</span>
            <span className="min-w-0 flex-1">{suggestion.label}</span>
            <ArrowRight className="h-4 w-4 shrink-0 text-[#B6B3A8]" strokeWidth={1.8} />
          </button>
        ))}
      </div>
    </div>
  );
}
