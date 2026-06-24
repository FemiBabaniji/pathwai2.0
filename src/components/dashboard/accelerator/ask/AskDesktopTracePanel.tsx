"use client";

import { ChevronDown } from "lucide-react";

export function AskDesktopTracePanel(props: {
  collapsed: boolean;
  items: readonly {
    countLabel: string | null;
    detail: string | null;
    label: string;
    leadingBadge?: string | null;
    statusClassName: string;
    toolName?: string | null;
  }[];
  onToggle: () => void;
  routingReason?: string | null;
  title: string;
}) {
  const { collapsed, items, onToggle, routingReason = null, title } = props;
  return (
    <div className="mt-6">
      <button type="button" onClick={onToggle} className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.04em] text-[#87857C]">
        <ChevronDown className={`h-3 w-3 transition ${collapsed ? "-rotate-90" : ""}`} strokeWidth={2} />
        {title}
      </button>
      {collapsed ? null : (
        <div className="mt-3 border-l border-[rgba(27,27,24,0.14)] pl-4">
          {routingReason ? <div className="mb-3 rounded-[8px] border border-[rgba(27,27,24,0.08)] bg-white px-3 py-2 text-[12px] leading-5 text-[#46443E]">{routingReason}</div> : null}
          {items.map((item, index) => (
            <div key={`${item.label}:${index}`} className={`relative py-2 text-[12.5px] before:absolute before:left-[-19px] before:top-[17px] before:h-[7px] before:w-[7px] before:rounded-full before:bg-current ${item.statusClassName}`}>
              <div className="flex flex-wrap items-center gap-2">
                {item.leadingBadge ? <span className="rounded-full border border-[rgba(27,27,24,0.12)] bg-white px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.04em] text-[#87857C]">{item.leadingBadge}</span> : null}
                <span>{item.label}</span>
                {item.toolName ? <span className="rounded-[4px] bg-[#F6F5F2] px-1.5 py-0.5 font-mono text-[11px] text-[#87857C]">{item.toolName}</span> : null}
                {item.detail ? <span className="rounded-[4px] bg-[#F6F5F2] px-1.5 py-0.5 font-mono text-[11px] text-[#87857C]">{item.detail}</span> : null}
                {item.countLabel ? <span className="ml-auto text-[11px] text-[#87857C]">{item.countLabel}</span> : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
