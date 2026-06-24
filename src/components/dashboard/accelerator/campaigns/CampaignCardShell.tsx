"use client";

import type { ReactNode } from "react";

export default function CampaignCardShell({
  badges,
  children,
  menu,
  meta,
  onSelect,
  selected,
  statusActive,
  statusLabel,
  summary,
  title,
}: {
  badges?: ReactNode;
  children: ReactNode;
  menu: ReactNode;
  meta: ReactNode;
  onSelect: () => void;
  selected: boolean;
  statusActive: boolean;
  statusLabel: string;
  summary: string;
  title: string;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect();
        }
      }}
      className="relative grid h-full min-h-[310px] grid-rows-[auto_1fr] rounded-[12px] border px-[14px] py-[14px] text-left transition"
      style={{
        background: "var(--color-bfn-surface)",
        borderColor: selected ? "var(--color-bfn-line-3)" : "var(--color-bfn-line)",
        boxShadow: selected ? "0 0 0 1px var(--color-bfn-line-2)" : "none",
      }}
    >
      <div className="grid gap-3">
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0">
            <h2
              className="text-[13px] font-medium tracking-[-0.005em]"
              style={{ color: "var(--color-bfn-ink)" }}
            >
              {title}
            </h2>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <span
              className="inline-flex items-center gap-1.5 text-[10.5px]"
              style={{ color: "var(--color-bfn-ink-3)" }}
            >
              <span
                className="inline-block h-[5px] w-[5px] rounded-full"
                style={{ background: statusActive ? "var(--color-bfn-ok)" : "var(--color-bfn-ink-4)" }}
              />
              {statusLabel}
            </span>
            {menu}
          </div>
        </div>

        <div className="min-h-[38px]">
          <p
            className="text-[11.5px] leading-[1.45]"
            style={{
              color: "var(--color-bfn-ink-3)",
              display: "-webkit-box",
              WebkitBoxOrient: "vertical",
              WebkitLineClamp: 2,
              overflow: "hidden",
            }}
          >
            {summary}
          </p>
        </div>

        <div className="min-h-[22px]">{badges}</div>

        {meta}
      </div>

      <div className="flex items-start justify-center pt-4">{children}</div>
    </div>
  );
}
