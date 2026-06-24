"use client";

import { Sparkles } from "lucide-react";
import type { DirectorySearchMode } from "@/lib/accelerator/network-directory/search-state";

export function DirectorySearchModeToggle({
  searchMode,
  setSearchMode,
}: {
  searchMode: DirectorySearchMode;
  setSearchMode: (value: DirectorySearchMode) => void;
}) {
  return (
    <div className="inline-flex rounded-[6px] bg-[#F6F5F2] p-[2px]">
      {(["ai", "keyword"] as const).map((mode) => {
        const active = searchMode === mode;
        return (
          <button
            key={mode}
            type="button"
            onClick={() => setSearchMode(mode)}
            className="inline-flex items-center gap-[5px] rounded-[4px] px-[9px] py-1 text-[12px] font-[450]"
            style={{
              background: active ? "#FFFFFF" : "transparent",
              boxShadow: active ? "0 0 0 0.5px rgba(27,27,24,0.14)" : "none",
              color: active ? "#1B1B18" : "#46443E",
              whiteSpace: "nowrap",
            }}
          >
            {mode === "ai" ? (
              <Sparkles
                className="h-[11px] w-[11px] text-[var(--color-ai-highlight-accent)]"
                strokeWidth={1.8}
              />
            ) : null}
            {mode === "ai" ? "AI" : "Keyword"}
          </button>
        );
      })}
    </div>
  );
}
