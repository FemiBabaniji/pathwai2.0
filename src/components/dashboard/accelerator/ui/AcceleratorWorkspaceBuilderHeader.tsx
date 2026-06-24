import type { ReactNode } from "react";
import { AcceleratorWorkspaceTopbar } from "./AcceleratorWorkspaceHeader";

export function AcceleratorWorkspaceBuilderChrome({
  children,
  url,
}: {
  children: ReactNode;
  url: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#F3F2F0] p-1 text-[#1B1B18]">
      <div className="min-h-[calc(100vh-8px)] overflow-hidden rounded-[12px] border border-[rgba(27,27,24,0.08)] bg-white">
        <div className="flex h-[52px] items-center gap-3 border-b border-[rgba(27,27,24,0.08)] bg-[#F4F3F1] px-5 font-mono text-[17px] text-[#9A9790]">
          <span className="h-3.5 w-3.5 rounded-full bg-[#D1CFCA]" />
          <span className="h-3.5 w-3.5 rounded-full bg-[#D1CFCA]" />
          <span className="h-3.5 w-3.5 rounded-full bg-[#D1CFCA]" />
          <span className="ml-4 min-w-0 truncate">{url}</span>
        </div>
        {children}
      </div>
    </div>
  );
}

export function AcceleratorWorkspaceBuilderHeader({
  actions,
  breadcrumbs,
  scopeIcon,
  scopeLabel,
  status,
  title,
}: {
  actions?: ReactNode;
  breadcrumbs?: readonly ReactNode[];
  scopeIcon?: ReactNode;
  scopeLabel: ReactNode;
  status?: ReactNode;
  title: ReactNode;
}) {
  return (
    <AcceleratorWorkspaceTopbar
      actions={actions}
      context={breadcrumbs}
      current={title}
      scopeIcon={scopeIcon}
      scopeLabel={scopeLabel}
      status={status}
    />
  );
}
