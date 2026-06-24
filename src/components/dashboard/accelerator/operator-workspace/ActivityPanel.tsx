"use client";

import { PathwaiRailList, PathwaiTag } from "@/components/pathwai";
import type { OperatorWorkspaceFounderDetail } from "@/lib/accelerator/operator-workspace";
import { formatTimestamp } from "./format";
import { OperatorWorkspaceCompactHeader, OperatorWorkspacePanel } from "./PathwaiOperatorWorkspacePrimitives";

export default function ActivityPanel({ detail }: { detail: OperatorWorkspaceFounderDetail | null }) {
  const items = (detail?.latestActivity ?? []).slice(0, 5).map((entry) => ({ key: entry.id, title: entry.summary, body: formatTimestamp(entry.at), markerLabel: entry.source.replace(/_/g, " ") }));

  if (items.length === 0) {
    return <OperatorWorkspacePanel padding="14px"><OperatorWorkspaceCompactHeader label="Recent activity highlights" detail="Recent activity will appear here when this founder has saved updates, campaigns, or review events." /></OperatorWorkspacePanel>;
  }

  return (
    <OperatorWorkspacePanel padding="14px">
      <OperatorWorkspaceCompactHeader label="Recent activity highlights" detail="Founder, operator, and campaign events stay visible in one shared activity stream." meta={<PathwaiTag tone="neutral">{items.length} events</PathwaiTag>} />
      <PathwaiRailList items={items.map((item) => ({ title: item.title, body: item.body }))} rowPadding="14px 14px" renderMarker={(_, index) => <PathwaiTag tone="neutral">{items[index]?.markerLabel ?? "activity"}</PathwaiTag>} />
    </OperatorWorkspacePanel>
  );
}
