"use client";

import { Sparkles } from "lucide-react";

export function DirectorySuggestionChips({
  desktop,
  onSelectSuggestion,
  suggestions,
}: {
  desktop: boolean;
  onSelectSuggestion: (suggestion: string, index: number) => void;
  suggestions: readonly string[];
}) {
  const chipClassName = desktop
    ? "inline-flex items-center gap-[5px] rounded-full border border-transparent bg-[#F6F5F2] px-[10px] py-1 text-[12px] font-[450] text-[#46443E] transition hover:border-[rgba(27,27,24,0.08)] hover:bg-[#F1F0EC] hover:text-[#1B1B18]"
    : "inline-flex shrink-0 items-center gap-[5px] rounded-full border border-transparent bg-[#F6F5F2] px-3 py-[7px] text-[12px] font-medium text-[#46443E] transition active:scale-[0.97]";

  return (
    <>
      {suggestions.map((suggestion, index) => (
        <button
          key={suggestion}
          type="button"
          onClick={() => onSelectSuggestion(suggestion, index)}
          className={chipClassName}
        >
          {index === suggestions.length - 1 ? (
            <Sparkles
              className="h-[11px] w-[11px] text-[var(--color-ai-highlight-accent)]"
              strokeWidth={1.8}
            />
          ) : null}
          {suggestion}
        </button>
      ))}
    </>
  );
}
