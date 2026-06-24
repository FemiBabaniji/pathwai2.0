"use client";

import { Sparkles } from "lucide-react";
import type { ReactNode } from "react";

export function AskComposer(props: {
  compact?: boolean;
  isSubmitting: boolean;
  onChange: (value: string) => void;
  onSubmit: () => void;
  placeholder: string;
  questionText: string;
  submitIcon: ReactNode;
}) {
  const { compact = false, isSubmitting, onChange, onSubmit, placeholder, questionText, submitIcon } = props;

  return (
    <div className={`rounded-[${compact ? "14px" : "16px"}] border border-[rgba(27,27,24,0.14)] bg-white ${compact ? "px-4 py-3" : "px-3 py-[10px]"} shadow-[0_6px_22px_rgba(27,27,24,0.06)]`}>
      <div className={`flex items-center ${compact ? "gap-3" : "gap-[10px]"}`}>
        <Sparkles className={`${compact ? "h-4 w-4" : "h-[18px] w-[18px]"} shrink-0 text-[var(--color-ai-highlight-accent)]`} strokeWidth={1.7} />
        <input
          value={questionText}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && questionText.trim() && !isSubmitting) {
              onSubmit();
            }
          }}
          placeholder={placeholder}
          className={`min-w-0 flex-1 border-0 bg-transparent ${compact ? "px-0 py-1 text-[14px]" : "py-1 text-[16px]"} text-[#1B1B18] outline-none placeholder:text-[#87857C]`}
        />
        <button
          type="button"
          onClick={onSubmit}
          disabled={!questionText.trim() || isSubmitting}
          className={`grid ${compact ? "h-7 w-7 rounded-[6px]" : "h-8 w-8 rounded-[9px]"} shrink-0 place-items-center bg-[#1B1B18] text-white transition disabled:cursor-not-allowed disabled:opacity-30`}
        >
          {submitIcon}
        </button>
      </div>
    </div>
  );
}
