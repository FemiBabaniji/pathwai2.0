"use client";

import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import type { AskAction } from "@/lib/accelerator/ask";
import { WorkspaceHrefLink } from "./ask-view-utils";

export function AskActionChip(props: {
  action: AskAction;
  className: string;
  icon?: ReactNode;
  invokingActionId: string | null;
  onInvoke: (action: AskAction) => void;
}) {
  const { action, className, icon, invokingActionId, onInvoke } = props;
  const label = action.invoke && invokingActionId === action.id
    ? action.pendingLabel ?? action.label
    : action.label;

  if (action.invoke) {
    return (
      <button
        type="button"
        onClick={() => onInvoke(action)}
        disabled={Boolean(invokingActionId)}
        className={className}
      >
        {icon}
        {label}
        <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.8} />
      </button>
    );
  }

  if (!action.href) return null;
  return (
    <WorkspaceHrefLink href={action.href} className={className}>
      {icon}
      {label}
      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.8} />
    </WorkspaceHrefLink>
  );
}
