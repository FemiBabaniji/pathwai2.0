"use client";

import { ChevronDown } from "lucide-react";

export function AskMobileTracePanel(props: {
  collapsed: boolean;
  itemCount: number;
  items: readonly {
    countLabel: string | null;
    detail: string | null;
    label: string;
    statusClassName: string;
  }[];
  onToggle: () => void;
  title: string;
}) {
  const { collapsed, itemCount, items, onToggle, title } = props;
  return (
    <div className="overflow-hidden rounded-[14px] border border-[rgba(27,27,24,0.08)] bg-white">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center gap-2 px-[14px] py-[11px] text-left text-[11px] font-semibold uppercase tracking-[0.04em] text-[#87857C] active:bg-[#F6F5F2]"
      >
        <span>{`${title} · ${itemCount} step${itemCount === 1 ? "" : "s"}`}</span>
        <ChevronDown className={`ml-auto h-[11px] w-[11px] transition ${collapsed ? "-rotate-90" : ""}`} strokeWidth={2} />
      </button>
      {collapsed ? null : (
        <div className="border-t border-[rgba(27,27,24,0.08)] px-[14px] pb-3 pt-[10px]">
          {items.map((item, index) => (
            <div key={`${item.label}:${index}`} className={`relative flex flex-wrap items-start gap-[10px] pl-5 text-[12.5px] ${index === items.length - 1 ? "pb-0 pt-[7px]" : "pb-[7px] pt-[7px]"} ${item.statusClassName}`}>
              <span className="absolute left-0 top-[12px] h-2 w-2 rounded-full border border-current bg-current" />
              {index < items.length - 1 ? <span className="absolute bottom-[-7px] left-[3.5px] top-[19px] w-px bg-[rgba(27,27,24,0.14)]" /> : null}
              <span className="min-w-0 flex-1">
                {item.label}
                {item.detail ? <span className="ml-1 rounded-[4px] bg-[#F6F5F2] px-[5px] py-[1px] font-mono text-[10.5px] text-[#87857C]">{item.detail}</span> : null}
              </span>
              {item.countLabel ? <span className="text-[11px] text-[#87857C]">{item.countLabel}</span> : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
