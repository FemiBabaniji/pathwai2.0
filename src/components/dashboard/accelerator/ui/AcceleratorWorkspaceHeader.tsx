import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import {
  workspacePageHeaderClassNames,
  workspaceShellClassNames,
  workspaceTopbarClassNames,
  workspaceUserChipClassNames,
} from "./AcceleratorWorkspaceTokens";

export function AcceleratorWorkspaceTopbar({
  actions,
  context = [],
  current,
  leading = null,
  scopeIcon,
  scopeLabel,
  status = null,
}: {
  actions?: ReactNode;
  context?: readonly ReactNode[];
  current: ReactNode;
  leading?: ReactNode;
  scopeIcon?: ReactNode;
  scopeLabel: ReactNode;
  status?: ReactNode;
}) {
  return (
    <div className={`${workspaceTopbarClassNames.shell} ${workspaceShellClassNames.dividerBorder}`}>
      <div className={workspaceTopbarClassNames.group}>
        {leading}
        <span className={workspaceTopbarClassNames.scope}>
        {scopeIcon ? <span className={workspaceTopbarClassNames.scopeIcon}>{scopeIcon}</span> : null}
          <span className={workspaceTopbarClassNames.scopeLabel}>{scopeLabel}</span>
        </span>
        {context.map((item, index) => (
          <span className={workspaceTopbarClassNames.itemPair} key={index}>
            <ChevronRight className={workspaceTopbarClassNames.separator} strokeWidth={1.8} />
            <span className={workspaceTopbarClassNames.breadcrumb}>{item}</span>
          </span>
        ))}
        <ChevronRight className={workspaceTopbarClassNames.separator} strokeWidth={1.8} />
        <span className={workspaceTopbarClassNames.current}>{current}</span>
        {status}
      </div>
      {actions ? <div className={workspaceTopbarClassNames.actions}>{actions}</div> : null}
    </div>
  );
}

export function AcceleratorWorkspaceUserChip({ label, initials }: { initials: string; label: ReactNode }) {
  return (
    <div className={workspaceUserChipClassNames.shell}>
      <span className={workspaceUserChipClassNames.avatar}>
        {initials}
      </span>
      <span className={workspaceUserChipClassNames.label}>{label}</span>
    </div>
  );
}

export function AcceleratorWorkspacePageHeader({
  actions = null,
  description,
  eyebrow = null,
  title,
}: {
  actions?: ReactNode;
  description?: ReactNode;
  eyebrow?: ReactNode;
  title: ReactNode;
}) {
  return (
    <header className={`${workspacePageHeaderClassNames.shell} ${workspaceShellClassNames.dividerBorder} ${workspaceShellClassNames.pageSurface} ${workspaceShellClassNames.contentInset}`}>
      <div className={workspacePageHeaderClassNames.body}>
        <div className={workspacePageHeaderClassNames.textBlock}>
          {eyebrow ? <div className={workspacePageHeaderClassNames.eyebrow}>{eyebrow}</div> : null}
          <h1 className={workspacePageHeaderClassNames.title}>{title}</h1>
          {description ? <p className={workspacePageHeaderClassNames.description}>{description}</p> : null}
        </div>
        {actions ? <div className={workspacePageHeaderClassNames.actions}>{actions}</div> : null}
      </div>
    </header>
  );
}
