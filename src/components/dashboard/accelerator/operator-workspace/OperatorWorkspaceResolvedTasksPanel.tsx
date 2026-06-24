"use client";

import { PathwaiTag } from "@/components/pathwai";
import type { OperatorReviewTask } from "@/lib/accelerator/operator-workspace";
import { OperatorWorkspaceCompactHeader, OperatorWorkspacePanel } from "./PathwaiOperatorWorkspacePrimitives";
import { CompactSideRailStack, type SideRailStackItem } from "./operator-workspace-side-rail-shared";

export default function OperatorWorkspaceResolvedTasksPanel(args: {
  items: SideRailStackItem[];
  resolvedReviewTasks: readonly OperatorReviewTask[];
}) {
  if (args.items.length === 0) {
    return null;
  }

  return (
    <OperatorWorkspacePanel padding="14px">
      <OperatorWorkspaceCompactHeader
        label="Resolved workspace tasks"
        detail="Completed and dismissed tenant-scoped automation follow-ups stay visible here for lightweight audit review."
        meta={<PathwaiTag tone="neutral">{args.resolvedReviewTasks.length} resolved</PathwaiTag>}
      />
      <CompactSideRailStack items={args.items} />
    </OperatorWorkspacePanel>
  );
}
