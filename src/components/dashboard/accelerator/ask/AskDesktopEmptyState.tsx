"use client";

import { ArrowRight, Sparkles } from "lucide-react";

const suggestions = [
  "Which founders have stale profiles right now?",
  "Show me the lowest-signal founder profiles",
  "What need clusters are emerging in this cohort?",
  "Which founder intro opportunities look strongest?",
];

export function AskDesktopEmptyState({ onSelect }: { onSelect: (prompt: string) => void }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center pb-24">
      <Sparkles className="mb-4 h-10 w-10 text-[var(--color-ai-highlight-accent)]" strokeWidth={1.5} />
      <h1 className="text-center text-[28px] font-medium tracking-[-0.02em] text-[#1B1B18]">What would you like to know?</h1>
      <p className="mt-2 max-w-[50ch] text-center text-[14px] leading-6 text-[#87857C]">
        Ask a question about your founders, mentors, cohorts, or campaigns. Answers stay grounded in your operator snapshot with citations you can verify.
      </p>
      <div className="mt-8 w-full max-w-[560px] space-y-2">
        <div className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#87857C]">Try one of these</div>
        {suggestions.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => onSelect(prompt)}
            className="flex w-full items-center gap-3 rounded-[8px] border border-[rgba(27,27,24,0.08)] bg-white px-4 py-3 text-left text-[13.5px] text-[#1B1B18] transition hover:-translate-y-px hover:border-[rgba(27,27,24,0.22)]"
          >
            <span className="grid h-[26px] w-[26px] shrink-0 place-items-center rounded-[6px] bg-[var(--color-ai-highlight-soft)] text-[var(--color-ai-highlight-accent)]">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.8} />
            </span>
            <span className="flex-1">{prompt}</span>
            <ArrowRight className="h-4 w-4 text-[#B6B3A8]" strokeWidth={1.8} />
          </button>
        ))}
      </div>
    </div>
  );
}
