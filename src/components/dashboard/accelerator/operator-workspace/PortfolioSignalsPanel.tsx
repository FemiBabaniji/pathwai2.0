"use client";

import { PathwaiButton, PathwaiFrame, PathwaiTag } from "@/components/pathwai";
import { pathwaiStyle } from "@/lib/design-system/pathwai/style";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import { OperatorWorkspaceCompactHeader, OperatorWorkspacePanel } from "./PathwaiOperatorWorkspacePrimitives";
import { CompactAuditLedgerRow, type FounderWidgetItem } from "./operator-workspace-overview-shared";

export default function PortfolioSignalsPanel({
  expandedWidgetId,
  hiddenWidgetCount,
  highSeverityWidgetCount,
  healthyWidgetCount,
  isMobile,
  prioritizedWidgetItems,
  showAllWidgets,
  toggleExpandedWidgetId,
  toggleShowAllWidgets,
  visibleWidgetItems,
  widgetGapDimensionCounts,
}: {
  expandedWidgetId: string | null;
  hiddenWidgetCount: number;
  highSeverityWidgetCount: number;
  healthyWidgetCount: number;
  isMobile: boolean;
  prioritizedWidgetItems: readonly FounderWidgetItem[];
  showAllWidgets: boolean;
  toggleExpandedWidgetId: (widgetId: string) => void;
  toggleShowAllWidgets: () => void;
  visibleWidgetItems: readonly FounderWidgetItem[];
  widgetGapDimensionCounts: ReadonlyMap<string, number>;
}) {
  const flaggedWidgetItems = prioritizedWidgetItems.filter((item) => item.hasGap);

  return (
    <OperatorWorkspacePanel padding="0" style={{ gap: 0, overflow: "hidden" }}>
      <div style={{ padding: "12px 14px", display: "grid", gap: 10, borderBottom: visibleWidgetItems.length > 0 ? `1px solid ${pathwaiStyle.border.subtle}` : undefined }}>
        <OperatorWorkspaceCompactHeader
          label="Portfolio signal summary"
          detail={flaggedWidgetItems.length > 0 ? `${flaggedWidgetItems.length} of ${prioritizedWidgetItems.length} signal checks need operator attention.` : `All ${prioritizedWidgetItems.length} widget checks are currently healthy.`}
          meta={(
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              <PathwaiTag tone={flaggedWidgetItems.length > 0 ? "warning" : "success"}>{prioritizedWidgetItems.length} widgets</PathwaiTag>
              <PathwaiTag tone={flaggedWidgetItems.length > 0 ? "warning" : "neutral"}>{flaggedWidgetItems.length} flagged</PathwaiTag>
              <PathwaiTag tone="neutral">{healthyWidgetCount} healthy</PathwaiTag>
              {highSeverityWidgetCount > 0 ? <PathwaiTag tone="warning">{highSeverityWidgetCount} high severity</PathwaiTag> : null}
            </div>
          )}
        />

        {widgetGapDimensionCounts.size > 0 ? (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {Array.from(widgetGapDimensionCounts.entries()).map(([dimension, count]) => <PathwaiTag key={dimension} tone="neutral">{count} {dimension}</PathwaiTag>)}
          </div>
        ) : null}
      </div>

      {prioritizedWidgetItems.length > 0 ? (
        <div style={{ display: "grid", gap: 0 }}>
          {!isMobile ? (
            <div style={{ padding: "8px 14px", display: "grid", gridTemplateColumns: "minmax(148px, 0.52fr) minmax(160px, auto) minmax(0, 1fr) auto", gap: 12, alignItems: "center", background: pathwaiStyle.palette.surfaceMuted, borderBottom: `1px solid ${pathwaiStyle.border.subtle}` }}>
              <HeaderCell>Widget</HeaderCell>
              <HeaderCell>Status</HeaderCell>
              <HeaderCell>Primary issue</HeaderCell>
              <HeaderCell align="right">Detail</HeaderCell>
            </div>
          ) : null}

          {visibleWidgetItems.map((item, index) => (
            <CompactAuditLedgerRow key={item.key} expanded={expandedWidgetId === item.key} isMobile={isMobile} item={item} onToggle={() => toggleExpandedWidgetId(item.key)} style={{ borderTop: index === 0 ? "none" : `1px solid ${pathwaiStyle.border.subtle}` }} />
          ))}

          {prioritizedWidgetItems.length > visibleWidgetItems.length ? (
            <div style={{ padding: "12px 14px 14px", borderTop: `1px solid ${pathwaiStyle.border.subtle}` }}>
              <PathwaiButton colorway="surface" size="compact" onClick={toggleShowAllWidgets}>{showAllWidgets ? "Collapse signal checks" : `View ${hiddenWidgetCount} more signal check${hiddenWidgetCount === 1 ? "" : "s"}`}</PathwaiButton>
            </div>
          ) : null}
        </div>
      ) : (
        <div style={{ padding: "14px" }}>
          <PathwaiFrame tone="soft" style={{ padding: "12px 14px" }}>
            <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>Portfolio widget health will appear here when the shared render model becomes available.</div>
          </PathwaiFrame>
        </div>
      )}
    </OperatorWorkspacePanel>
  );
}

function HeaderCell({
  align,
  children,
}: {
  align?: "right";
  children: string;
}) {
  return <div style={{ color: pathwaiStyle.palette.textSoft, ...T.monoLabel, textAlign: align }}>{children}</div>;
}
