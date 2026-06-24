"use client";

import type { AcceleratorNotificationBlockDraft } from "@/lib/accelerator/notifications/notification-block-primitives";
import { QuestionnairePrimitiveInlineEditor } from "@/components/dashboard/accelerator/questionnaires/QuestionnairePrimitiveInlineEditor";
import { QuestionnairePrimitiveSurface } from "@/components/dashboard/accelerator/questionnaires/QuestionnairePrimitiveSurface";

export function ResultsRequestBlockComposer({
  draft,
  onDraftChange,
}: {
  draft: AcceleratorNotificationBlockDraft;
  onDraftChange: (draft: AcceleratorNotificationBlockDraft) => void;
}) {
  return (
    <QuestionnairePrimitiveSurface>
      <QuestionnairePrimitiveInlineEditor
        block={draft.block}
        helpTextContent="Shown in the portal"
        onBlockChange={(block) => onDraftChange({
          ...draft,
          block,
        })}
      />
    </QuestionnairePrimitiveSurface>
  );
}
