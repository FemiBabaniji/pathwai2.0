"use client";

import { PathwaiButton, PathwaiFrame, PathwaiTag } from "@/components/pathwai";
import { pathwaiStyle } from "@/lib/design-system/pathwai/style";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import { OperatorWorkspaceCompactHeader, OperatorWorkspacePanel } from "./PathwaiOperatorWorkspacePrimitives";
import { CompactSignalRow, type FounderAttentionItem } from "./operator-workspace-overview-shared";

export default function FounderAttentionPanel({
  attentionItems,
  highSeverityAttentionCount,
  showAllAttention,
  toggleShowAllAttention,
}: {
  attentionItems: readonly FounderAttentionItem[];
  highSeverityAttentionCount: number;
  showAllAttention: boolean;
  toggleShowAllAttention: () => void;
}) {
  const visibleAttentionItems = showAllAttention ? attentionItems : attentionItems.slice(0, 3);

  return (
    <OperatorWorkspacePanel padding="14px">
      <OperatorWorkspaceCompactHeader
        label="Why this founder needs attention"
        detail={attentionItems.length > 0 ? `${highSeverityAttentionCount} high-severity signal${highSeverityAttentionCount === 1 ? "" : "s"} in the current queue view.` : "No active attention signals are open for this founder."}
        meta={attentionItems.length > 0 ? <PathwaiTag tone={highSeverityAttentionCount > 0 ? "warning" : "neutral"}>{attentionItems.length} reason{attentionItems.length === 1 ? "" : "s"}</PathwaiTag> : null}
      />

      {attentionItems.length > 0 ? (
        <div style={{ display: "grid", gap: 0, borderTop: `1px solid ${pathwaiStyle.border.subtle}` }}>
          {visibleAttentionItems.map((item, index) => (
            <CompactSignalRow key={item.key} markerLabel={item.markerLabel} markerTone={item.markerTone} summary={item.summary} timestamp={item.detectedAtLabel} title={item.title} style={{ borderTop: index === 0 ? "none" : `1px solid ${pathwaiStyle.border.subtle}` }} />
          ))}
        </div>
      ) : (
        <PathwaiFrame tone="soft" style={{ padding: "12px 14px" }}>
          <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>The queue is not currently holding any open attention reasons for this founder.</div>
        </PathwaiFrame>
      )}

      {attentionItems.length > 3 ? <PathwaiButton colorway="surface" size="compact" onClick={toggleShowAllAttention}>{showAllAttention ? "Collapse reasons" : `View ${attentionItems.length - visibleAttentionItems.length} more reason${attentionItems.length - visibleAttentionItems.length === 1 ? "" : "s"}`}</PathwaiButton> : null}
    </OperatorWorkspacePanel>
  );
}
