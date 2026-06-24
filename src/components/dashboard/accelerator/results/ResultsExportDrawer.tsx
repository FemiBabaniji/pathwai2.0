"use client";

import { Download, Sparkles } from "lucide-react";
import { ResultsSelectionDrawer } from "./ResultsSelectionDrawer";
import type { ResultsSelectionCandidate } from "./results-selection-types";

export function ResultsExportDrawer({
  activeDocumentLabel,
  activeProviderLabel,
  candidates,
  generating,
  onClose,
  onGenerate,
  onSelectedIdsChange,
  open,
  selectedIds,
  sourceViewLabel,
}: {
  activeDocumentLabel: string;
  activeProviderLabel: string;
  candidates: readonly ResultsSelectionCandidate[];
  generating: boolean;
  onClose: () => void;
  onGenerate: (selectedIds: string[]) => void;
  onSelectedIdsChange: (next: Set<string>) => void;
  open: boolean;
  selectedIds: ReadonlySet<string>;
  sourceViewLabel: string;
}) {
  return (
    <ResultsSelectionDrawer
      actionBusy={generating}
      actionBusyLabel="Generating flyer..."
      actionIcon={<Download className="h-3.5 w-3.5" strokeWidth={1.8} />}
      actionLabel="Generate flyer"
      badge={(
        <>
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-ai-highlight-soft,#F0EDFB)] px-2 py-0.5 text-[var(--color-ai-highlight-accent,#5B3FCC)]">
            <Sparkles className="h-3 w-3" strokeWidth={1.8} />
            {activeProviderLabel}
          </span>
          <span>{sourceViewLabel}</span>
        </>
      )}
      candidates={candidates}
      closeLabel="Close export drawer"
      emptyMessage="No founders match this export search."
      eyebrow="Export selection"
      onAction={onGenerate}
      onClose={onClose}
      onSelectedIdsChange={onSelectedIdsChange}
      open={open}
      searchPlaceholder="Search founders or startups"
      selectedIds={selectedIds}
      selectedLabel="Included"
      title={activeDocumentLabel}
    />
  );
}
