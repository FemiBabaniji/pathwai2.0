import type { ReactNode } from "react";
import { workspaceBuilderClassNames } from "./AcceleratorWorkspaceBuilderTokens";

export function AcceleratorWorkspaceBuilderCollapseButton({
  children,
  icon,
  onClick,
}: {
  children: ReactNode;
  icon: ReactNode;
  onClick?: () => void;
}) {
  return (
    <button className={workspaceBuilderClassNames.collapseButton} onClick={onClick} type="button">
      {icon}
      {children}
    </button>
  );
}

export function AcceleratorWorkspaceCollapsedEditorRail({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <aside className={workspaceBuilderClassNames.collapsedRailShell}>
      <div className={workspaceBuilderClassNames.collapsedRailStack}>{children}</div>
    </aside>
  );
}

export function AcceleratorWorkspaceCollapsedEditorButton({
  children,
  onClick,
  title,
}: {
  children: ReactNode;
  onClick?: () => void;
  title: string;
}) {
  return (
    <button className={workspaceBuilderClassNames.collapsedRailButton} onClick={onClick} title={title} type="button">
      {children}
    </button>
  );
}

export function AcceleratorWorkspaceCollapsedEditorItem({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: ReactNode;
  value: ReactNode;
}) {
  return (
    <div className={workspaceBuilderClassNames.collapsedRailItem}>
      <div className={workspaceBuilderClassNames.collapsedRailItemIcon}>{icon}</div>
      <div className={workspaceBuilderClassNames.collapsedRailItemLabel}>{label}</div>
      <div className={workspaceBuilderClassNames.collapsedRailItemValue}>{value}</div>
    </div>
  );
}

export function AcceleratorWorkspaceCollapsedEditorWarning({
  children,
  label,
}: {
  children: ReactNode;
  label: ReactNode;
}) {
  return (
    <div className={workspaceBuilderClassNames.collapsedRailWarning}>
      {children}
      <span className={workspaceBuilderClassNames.collapsedRailWarningText}>{label}</span>
    </div>
  );
}
