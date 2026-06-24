import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import {
  workspaceActionButtonStyle,
  workspaceActionButtonBaseClassName,
  workspaceActionButtonSizeClassNames,
  workspaceMenuClassNames,
  workspaceMenuSurfaceStyle,
  type WorkspaceActionButtonSize,
  type WorkspaceActionButtonVariant,
} from "./AcceleratorWorkspaceTokens";

export function AcceleratorWorkspaceActionButton({
  children,
  className = "",
  size = "compact",
  style,
  variant = "secondary",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  size?: WorkspaceActionButtonSize;
  variant?: WorkspaceActionButtonVariant;
}) {
  return (
    <button
      type="button"
      {...props}
      className={`${workspaceActionButtonBaseClassName} ${workspaceActionButtonSizeClassNames[size]} ${className}`}
      style={workspaceActionButtonStyle({ style, variant })}
    >
      {children}
    </button>
  );
}

export function AcceleratorWorkspaceActionLink({
  children,
  className = "",
  size = "compact",
  style,
  variant = "secondary",
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & {
  size?: WorkspaceActionButtonSize;
  variant?: WorkspaceActionButtonVariant;
}) {
  return (
    <a
      {...props}
      className={`${workspaceActionButtonBaseClassName} ${workspaceActionButtonSizeClassNames[size]} no-underline ${className}`}
      style={workspaceActionButtonStyle({ style, variant })}
    >
      {children}
    </a>
  );
}

export function AcceleratorWorkspaceMenuSurface({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`${workspaceMenuClassNames.surface} ${className}`}
      style={workspaceMenuSurfaceStyle()}
      onClick={(event) => event.stopPropagation()}
    >
      {children}
    </div>
  );
}

export function AcceleratorWorkspaceMenuAction({
  children,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className={`${workspaceMenuClassNames.action} ${className}`}
    >
      {children}
    </button>
  );
}
