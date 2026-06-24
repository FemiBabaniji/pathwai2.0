"use client";

import { ArrowUpDown, SlidersHorizontal, Sparkles } from "lucide-react";
import type { DirectoryScope } from "@/lib/accelerator/network-directory/search-state";

const DIRECTORY_SCOPE_TABS: Array<{
  key: DirectoryScope;
  desktopLabel: string;
  mobileLabel: string;
}> = [
  { key: "all", desktopLabel: "All members", mobileLabel: "All" },
  { key: "smart", desktopLabel: "Smart matches", mobileLabel: "Smart" },
  { key: "pilot", desktopLabel: "Pilot-ready", mobileLabel: "Pilot-ready" },
  { key: "recent", desktopLabel: "Recently active", mobileLabel: "Recent" },
];

function DirectoryTabIcon({
  active,
  scope,
}: {
  active: boolean;
  scope: DirectoryScope;
}) {
  if (scope !== "smart") return null;
  return (
    <Sparkles
      className="h-[11px] w-[11px]"
      strokeWidth={1.8}
      style={{ color: active ? "rgba(255,255,255,0.82)" : "var(--color-ai-highlight-accent)" }}
    />
  );
}

function DirectoryFilterCount({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <span className="inline-flex h-[14px] items-center rounded-[9px] bg-[#1B1B18] px-[5px] text-[10px] text-white [font-variant-numeric:tabular-nums] sm:text-[11px]">
      1
    </span>
  );
}

export function DirectoryScopeTabs({
  activeScope,
  onOpenFilterSheet,
  onSelect,
  scopeCounts,
}: {
  activeScope: DirectoryScope;
  onOpenFilterSheet: () => void;
  onSelect: (value: DirectoryScope) => void;
  scopeCounts: Record<DirectoryScope, number>;
}) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-4 max-[639px]:mb-[14px]">
      <div className="hidden sm:contents">
        <div className="inline-flex flex-wrap gap-[1px] rounded-[6px] bg-[#F6F5F2] p-[2px]">
          {DIRECTORY_SCOPE_TABS.map((tab) => {
            const active = activeScope === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onSelect(tab.key)}
                className="inline-flex items-center gap-[6px] rounded-[4px] px-[11px] py-[5px] text-[12.5px] font-[450]"
                style={{
                  background: active ? "#FFFFFF" : "transparent",
                  boxShadow: active ? "0 0 0 0.5px rgba(27,27,24,0.14)" : "none",
                  color: active ? "#1B1B18" : "#46443E",
                }}
              >
                {tab.key === "smart" ? (
                  <Sparkles className="h-[11px] w-[11px] text-[var(--color-ai-highlight-accent)]" strokeWidth={1.8} />
                ) : null}
                {tab.desktopLabel}
                <span
                  className="text-[11px] [font-variant-numeric:tabular-nums]"
                  style={{ marginLeft: 2, color: active ? "#46443E" : "#87857C" }}
                >
                  {scopeCounts[tab.key]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSelect(activeScope === "pilot" ? "all" : "pilot")}
            className="inline-flex h-[26px] items-center gap-[5px] rounded-[6px] border border-[rgba(27,27,24,0.14)] bg-transparent px-[9px] text-[12.5px] text-[#46443E] transition hover:bg-[#F1F0EC] hover:text-[#1B1B18]"
            style={{ whiteSpace: "nowrap" }}
          >
            <SlidersHorizontal className="h-3 w-3" strokeWidth={1.8} />
            Filters
            <DirectoryFilterCount active={activeScope === "pilot"} />
          </button>
          <button
            type="button"
            onClick={() => onSelect(activeScope === "smart" ? "all" : "smart")}
            className="inline-flex h-[26px] items-center gap-[5px] rounded-[6px] border border-[rgba(27,27,24,0.14)] bg-transparent px-[9px] text-[12.5px] text-[#46443E] transition hover:bg-[#F1F0EC] hover:text-[#1B1B18]"
            style={{ whiteSpace: "nowrap" }}
          >
            <ArrowUpDown className="h-3 w-3" strokeWidth={1.8} />
            Sort
          </button>
        </div>
      </div>

      <div className="w-full sm:hidden">
        <div className="-mx-4 mb-1 flex gap-[6px] overflow-x-auto px-4 pb-3 pt-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {DIRECTORY_SCOPE_TABS.map((tab) => {
            const active = activeScope === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onSelect(tab.key)}
                className="inline-flex shrink-0 items-center gap-[6px] rounded-full border px-[13px] py-[7px] text-[12.5px] font-medium transition active:scale-[0.97]"
                style={{
                  background: active ? "#1B1B18" : "#FFFFFF",
                  borderColor: active ? "#1B1B18" : "rgba(27,27,24,0.14)",
                  color: active ? "#FFFFFF" : "#46443E",
                }}
              >
                <DirectoryTabIcon active={active} scope={tab.key} />
                {tab.mobileLabel}
                <span
                  className="text-[11px] [font-variant-numeric:tabular-nums]"
                  style={{ color: active ? "rgba(255,255,255,0.65)" : "#87857C" }}
                >
                  {scopeCounts[tab.key]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-[12px] text-[#87857C]">
            {activeScope === "smart"
              ? `${scopeCounts.smart} ranked members`
              : `${scopeCounts[activeScope]} members`}
          </span>
          <div className="flex items-center gap-[6px]">
            <button
              type="button"
              onClick={onOpenFilterSheet}
              className="inline-flex h-[30px] items-center gap-[5px] rounded-[10px] border border-[rgba(27,27,24,0.14)] bg-white px-[11px] text-[12px] text-[#46443E]"
            >
              <SlidersHorizontal className="h-[12px] w-[12px]" strokeWidth={1.6} />
              Filters
              <DirectoryFilterCount active={activeScope === "pilot"} />
            </button>
            <button
              type="button"
              onClick={() => onSelect(activeScope === "smart" ? "all" : "smart")}
              className="inline-flex h-[30px] items-center gap-[5px] rounded-[10px] border border-[rgba(27,27,24,0.14)] bg-white px-[11px] text-[12px] text-[#46443E]"
            >
              <ArrowUpDown className="h-[12px] w-[12px]" strokeWidth={1.6} />
              Sort
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
