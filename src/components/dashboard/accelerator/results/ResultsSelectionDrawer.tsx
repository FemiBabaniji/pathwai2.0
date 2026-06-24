"use client";

import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { filterWorkspaceRowsBySearch } from "@/lib/accelerator/workspace-table-primitives";
import type { ResultsSelectionCandidate } from "./results-selection-types";

export function ResultsSelectionDrawer({
  actionBusy,
  actionBusyLabel,
  actionDisabled = false,
  actionIcon,
  actionLabel,
  badge,
  candidates,
  closeLabel,
  emptyMessage,
  eyebrow,
  topContent,
  onAction,
  onClose,
  onSelectedIdsChange,
  open,
  searchPlaceholder,
  selectedIds,
  selectedLabel = "Selected",
  title,
}: {
  actionBusy: boolean;
  actionBusyLabel: string;
  actionDisabled?: boolean;
  actionIcon: ReactNode;
  actionLabel: string;
  badge?: ReactNode;
  candidates: readonly ResultsSelectionCandidate[];
  closeLabel: string;
  emptyMessage: string;
  eyebrow: string;
  topContent?: ReactNode;
  onAction: (selectedIds: string[]) => void;
  onClose: () => void;
  onSelectedIdsChange: (next: Set<string>) => void;
  open: boolean;
  searchPlaceholder: string;
  selectedIds: ReadonlySet<string>;
  selectedLabel?: string;
  title: string;
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const visibleCandidates = useMemo(() => (
    filterWorkspaceRowsBySearch(
      candidates,
      searchQuery,
      (candidate) => [candidate.label, candidate.meta],
    )
  ), [candidates, searchQuery]);
  const selectedCount = selectedIds.size;

  if (!open) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        aria-label={closeLabel}
        onClick={onClose}
        className="fixed inset-0 z-40 bg-[rgba(20,20,18,0.18)] backdrop-blur-[2px]"
      />
      <aside className="fixed inset-x-0 bottom-0 z-50 flex max-h-[82vh] flex-col rounded-t-[24px] border border-[rgba(27,27,24,0.08)] bg-white shadow-[0_-18px_48px_rgba(27,27,24,0.08)] sm:inset-y-0 sm:right-0 sm:left-auto sm:w-[min(440px,92vw)] sm:max-h-none sm:rounded-none sm:rounded-l-[24px] sm:border-l">
        <div className="flex items-center justify-between border-b border-[rgba(27,27,24,0.06)] px-5 py-4">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#87857C]">
              {eyebrow}
            </div>
            <div className="mt-2 truncate text-[22px] font-semibold tracking-[-0.02em] text-[#1B1B18]">
              {title}
            </div>
            {badge ? (
              <div className="mt-3 flex flex-wrap items-center gap-2 text-[12.5px] text-[#87857C]">
                {badge}
              </div>
            ) : null}
          </div>
          <button
            type="button"
            aria-label={closeLabel}
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-[8px] text-[#87857C] transition hover:bg-white hover:text-[#1B1B18]"
          >
            <X className="h-4 w-4" strokeWidth={1.8} />
          </button>
        </div>

        {topContent ? (
          <div className="border-b border-[rgba(27,27,24,0.06)] bg-[#FCFCFA] px-5 py-5">
            {topContent}
          </div>
        ) : null}

        <div className="border-b border-[rgba(27,27,24,0.06)] px-5 py-4">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#87857C]" strokeWidth={1.8} />
            <input
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={searchPlaceholder}
              className="h-10 w-full rounded-[10px] border border-[rgba(27,27,24,0.10)] bg-white pl-9 pr-3 text-[13px] text-[#1B1B18] outline-none placeholder:text-[#87857C]"
            />
          </label>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[11.5px]">
            <button
              type="button"
              onClick={() => {
                const next = new Set(selectedIds);
                visibleCandidates.forEach((candidate) => next.add(candidate.id));
                onSelectedIdsChange(next);
              }}
              disabled={visibleCandidates.length === 0}
              className="rounded-[999px] border border-[rgba(27,27,24,0.10)] bg-white px-3 py-1.5 text-[#46443E] disabled:opacity-40"
            >
              Select all visible
            </button>
            <button
              type="button"
              onClick={() => onSelectedIdsChange(new Set())}
              disabled={selectedCount === 0}
              className="rounded-[999px] border border-[rgba(27,27,24,0.10)] bg-white px-3 py-1.5 text-[#46443E] disabled:opacity-40"
            >
              Clear selection
            </button>
            <span className="text-[#87857C]">{selectedCount.toLocaleString("en-US")} selected</span>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <div className="space-y-2">
            {visibleCandidates.length === 0 ? (
              <div className="rounded-[12px] border border-dashed border-[rgba(27,27,24,0.10)] bg-white px-4 py-8 text-center text-[12.5px] text-[#87857C]">
                {emptyMessage}
              </div>
            ) : (
              visibleCandidates.map((candidate) => {
                const selected = selectedIds.has(candidate.id);
                return (
                  <button
                    key={candidate.orderKey}
                    type="button"
                    onClick={() => {
                      const next = new Set(selectedIds);
                      if (selected) next.delete(candidate.id);
                      else next.add(candidate.id);
                      onSelectedIdsChange(next);
                    }}
                    className="flex w-full items-start justify-between gap-3 rounded-[16px] border px-4 py-3.5 text-left transition"
                    style={{
                      background: selected ? "#F7F4FF" : "#FFFFFF",
                      borderColor: selected ? "var(--color-ai-highlight-border,rgba(91,63,204,0.18))" : "rgba(27,27,24,0.08)",
                    }}
                  >
                    <div className="min-w-0">
                      <div className="truncate text-[13.5px] font-medium text-[#1B1B18]">{candidate.label}</div>
                      <div className="mt-1 truncate text-[11.5px] text-[#87857C]">{candidate.meta}</div>
                    </div>
                    <span
                      className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium"
                      style={{ background: selected ? "#5B3FCC" : "#F6F5F2", color: selected ? "#FFFFFF" : "#46443E" }}
                    >
                      {selected ? selectedLabel : "Select"}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="border-t border-[rgba(27,27,24,0.06)] px-5 py-4">
          <button
            type="button"
            onClick={() => onAction(candidates.filter((candidate) => selectedIds.has(candidate.id)).map((candidate) => candidate.id))}
            disabled={selectedCount === 0 || actionBusy || actionDisabled}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-[#1B1B18] text-[13px] font-semibold text-white transition disabled:cursor-not-allowed disabled:bg-[#D5D3CB]"
          >
            {actionIcon}
            {actionBusy ? actionBusyLabel : actionLabel}
          </button>
        </div>
      </aside>
    </>
  );
}
