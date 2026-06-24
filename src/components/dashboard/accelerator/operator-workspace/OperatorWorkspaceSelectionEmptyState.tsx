"use client";

import { PathwaiButton, PathwaiButtonRow } from "@/components/pathwai";
import { pathwaiStyle } from "@/lib/design-system/pathwai/style";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import { OperatorWorkspacePanel, OperatorWorkspaceRefinementMeta } from "./PathwaiOperatorWorkspacePrimitives";

export default function OperatorWorkspaceSelectionEmptyState({
  actionLabel,
  body,
  onAction,
  refinements,
  title,
}: {
  actionLabel?: string;
  body?: string;
  onAction?: () => void;
  refinements?: readonly string[];
  title?: string;
}) {
  const resolvedTitle = title ?? "Select a founder from the queue to open the operator workspace.";
  const resolvedBody = body ?? "Once a founder is selected, profile health, proposal review, recommendations, and activity all stay in one compact surface.";

  return (
    <OperatorWorkspacePanel padding="20px">
      <div style={{ display: "grid", gap: 10 }}>
        <div style={{ color: pathwaiStyle.palette.textSoft, ...T.monoLabel }}>Founder record workspace</div>
        <h2 style={{ margin: 0, color: pathwaiStyle.palette.text, ...T.sectionTitle, fontSize: "clamp(22px, 2vw, 28px)", lineHeight: 1.04, maxWidth: 640 }}>{resolvedTitle}</h2>
        <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody, maxWidth: 540 }}>{resolvedBody}</div>
        {refinements && refinements.length > 0 ? <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}><OperatorWorkspaceRefinementMeta labels={refinements} /></div> : null}
        {actionLabel && onAction ? <PathwaiButtonRow gap={8}><PathwaiButton colorway="accent" size="compact" onClick={onAction}>{actionLabel}</PathwaiButton></PathwaiButtonRow> : null}
      </div>
    </OperatorWorkspacePanel>
  );
}
