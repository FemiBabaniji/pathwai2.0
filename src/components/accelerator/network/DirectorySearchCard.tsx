"use client";

import { useState } from "react";
import { Bookmark, Sparkles } from "lucide-react";
import type {
  DirectoryScope,
  DirectorySearchMode,
} from "@/lib/accelerator/network-directory/search-state";
import type { AcceleratorDirectorySavedSearch } from "@/lib/accelerator/network-directory/saved-searches";
import type { NetworkDirectoryBranding } from "./directory-branding";
import { readMobileSearchPlaceholder } from "./directory-page-view-helpers";
import { DirectorySavedSearches } from "./DirectorySavedSearches";
import { DirectorySearchModeToggle } from "./DirectorySearchModeToggle";
import { DirectorySuggestionChips } from "./DirectorySuggestionChips";

export function DirectorySearchCard({
  branding,
  canSaveCurrentSearch,
  currentSavedSearchHref,
  isCurrentSearchSaved,
  onSubmit,
  onRemoveSavedSearch,
  onSaveCurrentSearch,
  query,
  savedSearches,
  savedSearchesEnabled,
  searchMode,
  setActiveScope,
  setQuery,
  setSearchMode,
}: {
  branding: NetworkDirectoryBranding;
  canSaveCurrentSearch: boolean;
  currentSavedSearchHref: string;
  isCurrentSearchSaved: boolean;
  onSubmit: () => void;
  onRemoveSavedSearch: (id: string) => void;
  onSaveCurrentSearch: () => void;
  query: string;
  savedSearches: readonly AcceleratorDirectorySavedSearch[];
  savedSearchesEnabled: boolean;
  searchMode: DirectorySearchMode;
  setActiveScope: (value: DirectoryScope) => void;
  setQuery: (value: string) => void;
  setSearchMode: (value: DirectorySearchMode) => void;
}) {
  const suggestions = branding.searchSuggestions;
  const [desktopSearchExpanded, setDesktopSearchExpanded] = useState(false);

  function updateQuery(nextQuery: string) {
    setQuery(nextQuery);
    if (nextQuery.trim()) {
      setActiveScope("smart");
    }
  }

  function applySuggestion(suggestion: string, index: number) {
    if (index === suggestions.length - 1) {
      setSearchMode("ai");
    }
    updateQuery(suggestion);
  }

  return (
    <div
      onFocusCapture={() => setDesktopSearchExpanded(true)}
      onBlurCapture={(event) => {
        const nextTarget = event.relatedTarget;
        if (nextTarget instanceof Node && event.currentTarget.contains(nextTarget)) {
          return;
        }
        setDesktopSearchExpanded(false);
      }}
      className="mb-[14px] overflow-hidden rounded-[10px] border border-[rgba(27,27,24,0.14)] bg-white shadow-[0_1px_2px_rgba(27,27,24,0.03),0_4px_16px_rgba(27,27,24,0.04)]"
    >
      <div className="hidden items-center gap-[10px] px-[14px] py-3 sm:flex">
        <Sparkles className="h-[18px] w-[18px] shrink-0 text-[var(--color-ai-highlight-accent)]" strokeWidth={1.6} />
        <input
          value={query}
          onChange={(event) => updateQuery(event.target.value)}
          onKeyDown={(event) => event.key === "Enter" && onSubmit()}
          placeholder={branding.aiSearchPlaceholder}
          className="min-w-0 flex-1 border-0 bg-transparent py-1 text-[14.5px] tracking-[-0.005em] text-[#1B1B18] outline-none placeholder:text-[#87857C]"
        />
        <div className="flex shrink-0 items-center gap-[6px]">
          <DirectorySearchModeToggle searchMode={searchMode} setSearchMode={setSearchMode} />
          <button
            type="button"
            onClick={onSubmit}
            className="inline-flex h-7 items-center gap-[6px] rounded-[6px] bg-white px-[11px] text-[13px] font-[450] text-[#46443E] shadow-[0_1px_0_rgba(27,27,24,0.02)] ring-[0.5px] ring-[rgba(27,27,24,0.14)] transition hover:bg-[#F1F0EC] hover:text-[#1B1B18]"
            style={{ whiteSpace: "nowrap" }}
          >
            Search
            <span className="rounded-[4px] border border-[rgba(27,27,24,0.14)] px-[5px] py-[1px] font-mono text-[11px] text-[#87857C]">
              ↵
            </span>
          </button>
          {savedSearchesEnabled ? (
            <button
              type="button"
              onClick={onSaveCurrentSearch}
              disabled={!canSaveCurrentSearch || isCurrentSearchSaved}
              className="inline-flex h-7 items-center gap-[6px] rounded-[6px] bg-white px-[11px] text-[13px] font-[450] text-[#46443E] shadow-[0_1px_0_rgba(27,27,24,0.02)] ring-[0.5px] ring-[rgba(27,27,24,0.14)] transition hover:bg-[#F1F0EC] hover:text-[#1B1B18] disabled:cursor-not-allowed disabled:opacity-45"
              style={{ whiteSpace: "nowrap" }}
            >
              <Bookmark className="h-[13px] w-[13px]" strokeWidth={1.8} />
              {isCurrentSearchSaved ? "Saved" : "Save search"}
            </button>
          ) : null}
        </div>
      </div>

      <div
        className="sm:hidden"
        style={{
          boxShadow:
            searchMode === "ai" ? "inset 0 0 0 1px rgba(91,63,204,0.18)" : "none",
        }}
      >
        <div className="flex items-center gap-[10px] px-[14px] py-3">
          <Sparkles className="h-[18px] w-[18px] shrink-0 text-[var(--color-ai-highlight-accent)]" strokeWidth={1.6} />
          <input
            id="directory-mobile-search-input"
            value={query}
            onChange={(event) => updateQuery(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && onSubmit()}
            placeholder={readMobileSearchPlaceholder()}
            className="min-w-0 flex-1 border-0 bg-transparent py-1 text-[16px] tracking-[-0.01em] text-[#1B1B18] outline-none placeholder:text-[#87857C]"
          />
          <div className="inline-flex shrink-0 rounded-[10px] bg-[#F6F5F2] p-[2px]">
            <button
              type="button"
              onClick={() => setSearchMode(searchMode === "ai" ? "keyword" : "ai")}
              className="inline-flex items-center gap-[4px] rounded-[8px] px-[8px] py-[4px] text-[11.5px] font-medium"
              style={{
                background: "#FFFFFF",
                boxShadow: "0 0 0 0.5px rgba(27,27,24,0.14)",
                color: "#1B1B18",
              }}
            >
              {searchMode === "ai" ? (
                <Sparkles className="h-[11px] w-[11px] text-[var(--color-ai-highlight-accent)]" strokeWidth={1.8} />
              ) : null}
              {searchMode === "ai" ? "AI" : "Keyword"}
            </button>
          </div>
        </div>

        <div className="border-t border-[rgba(27,27,24,0.08)] px-[14px] py-[10px]">
          <div className="flex gap-[6px] overflow-x-auto pb-[2px] [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <DirectorySuggestionChips
              desktop={false}
              onSelectSuggestion={applySuggestion}
              suggestions={suggestions}
            />
          </div>
        </div>
      </div>

      {desktopSearchExpanded ? (
        <div className="hidden border-t border-[rgba(27,27,24,0.08)] px-[14px] py-[10px] sm:block">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-[2px] text-[11px] text-[#87857C]">Try</span>
            <DirectorySuggestionChips
              desktop
              onSelectSuggestion={applySuggestion}
              suggestions={suggestions}
            />
          </div>
        </div>
      ) : null}

      {savedSearchesEnabled && desktopSearchExpanded ? (
        <div className="hidden border-t border-[rgba(27,27,24,0.08)] px-[14px] py-[10px] sm:block">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-[2px] text-[11px] text-[#87857C]">Saved</span>
            <DirectorySavedSearches
              currentSavedSearchHref={currentSavedSearchHref}
              onRemoveSavedSearch={onRemoveSavedSearch}
              savedSearches={savedSearches}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
