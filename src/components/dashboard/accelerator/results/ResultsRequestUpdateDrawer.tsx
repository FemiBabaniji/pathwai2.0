"use client";

import { Mail, Send } from "lucide-react";
import type { AcceleratorNotificationBlockDraft } from "@/lib/accelerator/notifications/notification-block-primitives";
import { ResultsRequestBlockComposer } from "./ResultsRequestBlockComposer";
import { ResultsSelectionDrawer } from "./ResultsSelectionDrawer";
import type { ResultsSelectionCandidate } from "./results-selection-types";
import {
  readResultsRequestActionLabel,
  readResultsRequestDrawerTitle,
  type ResultsRequestOption,
} from "./results-request-update-ui";

export function ResultsRequestUpdateDrawer({
  activeRequest,
  candidates,
  draft,
  onDraftChange,
  onClose,
  onSelectedIdsChange,
  onSend,
  open,
  selectedIds,
  sending,
}: {
  activeRequest: ResultsRequestOption | null;
  candidates: readonly ResultsSelectionCandidate[];
  draft: AcceleratorNotificationBlockDraft | null;
  onDraftChange: (draft: AcceleratorNotificationBlockDraft) => void;
  onClose: () => void;
  onSelectedIdsChange: (next: Set<string>) => void;
  onSend: (selectedIds: string[]) => void;
  open: boolean;
  selectedIds: ReadonlySet<string>;
  sending: boolean;
}) {
  if (!activeRequest || !draft) return null;

  return (
    <ResultsSelectionDrawer
      actionBusy={sending}
      actionBusyLabel="Sending notification..."
      actionDisabled={false}
      actionIcon={<Send className="h-3.5 w-3.5" strokeWidth={1.8} />}
      actionLabel={readResultsRequestActionLabel(activeRequest.type)}
      badge={(
        <>
          <span className="inline-flex items-center gap-1 rounded-full border border-[rgba(91,63,204,0.12)] bg-white px-2.5 py-1 text-[12.5px] font-medium text-[var(--color-ai-highlight-accent,#5B3FCC)]">
            <Mail className="h-3 w-3" strokeWidth={1.8} />
            Portal
          </span>
          <span className="text-[#B5AEA3]">·</span>
          <span>Sent to directory members</span>
        </>
      )}
      candidates={candidates}
      closeLabel="Close request drawer"
      emptyMessage="No founders match this request search."
      eyebrow="Request selection"
      onAction={onSend}
      onClose={onClose}
      onSelectedIdsChange={onSelectedIdsChange}
      open={open}
      searchPlaceholder="Search founders or startups"
      selectedIds={selectedIds}
      selectedLabel="Selected"
      topContent={(
        <ResultsRequestBlockComposer
          draft={draft}
          onDraftChange={onDraftChange}
        />
      )}
      title={readResultsRequestDrawerTitle(activeRequest.type)}
    />
  );
}
