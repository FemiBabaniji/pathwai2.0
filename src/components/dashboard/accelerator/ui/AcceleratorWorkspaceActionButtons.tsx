import type { ReactNode } from "react";
import type {
  AcceleratorWorkspaceAction,
  AcceleratorWorkspaceActionTone,
} from "@/lib/accelerator/workspace-action-primitives";

const TONE_CLASS_NAMES: Record<AcceleratorWorkspaceActionTone, string> = {
  default: "coarray-ws-text-muted coarray-ws-hover-nav",
  danger: "coarray-ws-text-danger coarray-ws-hover-nav",
  primary: "coarray-ws-text-ink coarray-ws-hover-nav",
};

export function AcceleratorWorkspaceActionButtons<TActionId extends string>({
  actions,
  buttonClassName = "",
  className = "",
  iconForAction,
  onAction,
}: {
  actions: readonly AcceleratorWorkspaceAction<TActionId>[];
  buttonClassName?: string;
  className?: string;
  iconForAction: (action: AcceleratorWorkspaceAction<TActionId>) => ReactNode;
  onAction: (actionId: TActionId) => void;
}) {
  if (actions.length === 0) return null;

  return (
    <div className={`inline-flex items-center gap-1 ${className}`}>
      {actions.map((action) => (
        <button
          key={action.id}
          className={`grid h-7 w-7 place-items-center rounded-[4px] transition ${TONE_CLASS_NAMES[action.tone]} ${buttonClassName}`}
          title={action.label}
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onAction(action.id);
          }}
        >
          {iconForAction(action)}
        </button>
      ))}
    </div>
  );
}
