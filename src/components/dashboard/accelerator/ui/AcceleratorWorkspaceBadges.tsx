import type { CSSProperties, ReactNode } from "react";
import {
  workspaceBadgeClassNames,
  workspaceStatusDotStyle,
  workspaceStatusPillDotSizeClassNames,
  workspaceStatusPillSizeClassNames,
  workspaceToneStyle,
  type WorkspaceStatusPillSize,
  type WorkspaceTone,
} from "./AcceleratorWorkspaceTokens";

export function AcceleratorWorkspaceBadge({
  children,
  className = "",
  style,
  tone = "default",
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  tone?: WorkspaceTone;
}) {
  return (
    <span
      className={`${workspaceBadgeClassNames.badge} ${className}`}
      style={workspaceToneStyle(tone, style)}
    >
      {children}
    </span>
  );
}

export function AcceleratorWorkspaceStatusPill({
  children,
  className = "",
  dotColor,
  size = "compact",
  style,
  tone = "default",
}: {
  children: ReactNode;
  className?: string;
  dotColor?: string;
  size?: WorkspaceStatusPillSize;
  style?: CSSProperties;
  tone?: WorkspaceTone;
}) {
  return (
    <span
      className={`${workspaceBadgeClassNames.statusPill} ${workspaceStatusPillSizeClassNames[size]} ${className}`}
      style={workspaceToneStyle(tone, style)}
    >
      <span className={`${workspaceStatusPillDotSizeClassNames[size]} shrink-0 rounded-full`} style={workspaceStatusDotStyle(tone, dotColor)} />
      <span className={workspaceBadgeClassNames.statusLabel}>{children}</span>
    </span>
  );
}
