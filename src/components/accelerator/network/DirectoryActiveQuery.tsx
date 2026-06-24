"use client";

import { LoaderCircle, Sparkles } from "lucide-react";
import type { AcceleratorNetworkDirectoryProfile } from "@/lib/accelerator/network-directory/types";
import type { DirectorySearchMode } from "@/lib/accelerator/network-directory/search-state";
import type { DirectoryInferenceState } from "./directory-page-helpers";
import { readQuerySummary } from "./directory-page-view-helpers";

export function DirectoryActiveQuery({
  inferenceState,
  query,
  searchMode,
  sourceProfile,
  clear,
}: {
  inferenceState: DirectoryInferenceState;
  query: string;
  searchMode: DirectorySearchMode;
  sourceProfile: AcceleratorNetworkDirectoryProfile | null;
  clear: () => void;
}) {
  const hasQuery = query.trim().length > 0;
  if (!hasQuery && !sourceProfile) return null;

  const summaryText = hasQuery
    ? `“${query.trim()}”`
    : `Relative to ${sourceProfile?.startupName ?? "member context"}`;
  const isLoading = inferenceState === "loading";
  const stateSummary = readQuerySummary({
    inferenceState,
    query,
    searchMode,
    sourceProfile,
  });
  const actionLabel = searchMode === "keyword" ? "Filter" : "Matching";
  const loadingStatusText = searchMode === "keyword" ? "Updating filter" : "Loading matches";
  const loadingStatusLabel = `${loadingStatusText} for ${hasQuery ? query.trim() : sourceProfile?.startupName ?? "member context"}`;

  return (
    <>
      <div
        aria-busy={isLoading}
        aria-live="polite"
        className="hidden flex-wrap items-center gap-[10px] rounded-[8px] border border-[var(--color-ai-highlight-border)] bg-[var(--color-ai-highlight-soft)] px-3 py-[10px] text-[12.5px] text-[#1B1B18] sm:mb-[14px] sm:flex"
      >
        <div className="flex min-w-0 flex-1 items-center gap-[10px]">
          <span className="inline-flex shrink-0 items-center gap-[5px] font-medium text-[var(--color-ai-highlight-accent)]">
            {isLoading ? (
              <LoaderCircle className="h-3 w-3 animate-spin" strokeWidth={1.8} />
            ) : (
              <Sparkles className="h-3 w-3" strokeWidth={1.8} />
            )}
            {actionLabel}
          </span>
          <span className="min-w-0 truncate">{summaryText}</span>
        </div>
        <span className="shrink-0 text-[12px] text-[#87857C]">
          {stateSummary}
        </span>
        {hasQuery ? (
          <button
            type="button"
            onClick={clear}
            className="shrink-0 border-0 bg-transparent p-0 text-[16px] leading-none text-[#87857C] transition hover:text-[#1B1B18]"
          >
            ×
          </button>
        ) : null}
      </div>

      <div
        aria-busy={isLoading}
        aria-live="polite"
        className="mb-3 flex items-start gap-[10px] rounded-[8px] border border-[var(--color-ai-highlight-border)] bg-[var(--color-ai-highlight-soft)] px-3 py-[10px] text-[12.5px] text-[#1B1B18] sm:hidden"
      >
        {isLoading ? (
          <LoaderCircle className="mt-[2px] h-[14px] w-[14px] shrink-0 animate-spin text-[var(--color-ai-highlight-accent)]" strokeWidth={1.8} />
        ) : (
          <Sparkles className="mt-[2px] h-[14px] w-[14px] shrink-0 text-[var(--color-ai-highlight-accent)]" strokeWidth={1.8} />
        )}
        <div className="min-w-0 flex-1">
          <div className="mb-[2px] text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--color-ai-highlight-accent)]">
            {isLoading
              ? stateSummary
              : searchMode === "keyword"
                ? "Keyword filter"
                : "Matching · ranked by relevance"}
          </div>
          <div className="truncate text-[12.5px] text-[#1B1B18]">{summaryText}</div>
        </div>
        {hasQuery ? (
          <button
            type="button"
            onClick={clear}
            className="grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full text-[18px] leading-none text-[#87857C] transition active:bg-[rgba(91,63,204,0.12)]"
          >
            ×
          </button>
        ) : null}
      </div>

      {isLoading ? (
        <div
          role="status"
          aria-live="polite"
          aria-label={loadingStatusLabel}
          className="-mt-[4px] mb-[14px] overflow-hidden rounded-[8px] border border-[var(--color-ai-highlight-border)] bg-white text-[12.5px] text-[#46443E] shadow-[0_1px_2px_rgba(27,27,24,0.04)]"
        >
          <div className="flex min-w-0 items-center gap-[8px] px-3 py-[9px]">
            <LoaderCircle className="h-[13px] w-[13px] shrink-0 animate-spin text-[var(--color-ai-highlight-accent)]" strokeWidth={1.8} />
            <span className="shrink-0 font-medium text-[#1B1B18]">
              {loadingStatusText}
            </span>
            <span className="min-w-0 truncate text-[#87857C]">{summaryText}</span>
          </div>
          <div className="h-[2px] bg-[rgba(91,63,204,0.10)]" aria-hidden="true">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-[var(--color-ai-highlight-accent)]" />
          </div>
        </div>
      ) : null}
    </>
  );
}
