"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { Columns2 } from "lucide-react";
import { AcceleratorWorkspaceTableIconButton } from "@/components/dashboard/accelerator/ui/AcceleratorWorkspaceTableToolbar";
import { PathwaiTag } from "@/components/pathwai";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import {
  formatRelativeTime,
  readActivityPresentation,
  type OperatorSurfaceData,
} from "./results-workspace-model";
import { operatorSurfaceTheme } from "./results-workspace-theme";

export function ResultsWorkspaceActivityRail({
  derived,
  railCollapsed,
  referenceNowMs,
  onShowToast,
}: {
  derived: OperatorSurfaceData;
  railCollapsed: boolean;
  referenceNowMs: number;
  onShowToast: (message: string) => void;
}) {
  return (
    <aside
      className={`pointer-events-none fixed bottom-0 right-0 top-[57px] z-20 hidden w-[336px] border-l border-[rgba(27,27,24,0.06)] bg-[#FBFBFA] shadow-[-12px_0_32px_rgba(27,27,24,0.06)] transition duration-300 lg:flex lg:flex-col ${
        railCollapsed ? "translate-x-full opacity-0" : "translate-x-0 opacity-100"
      }`}
    >
      <div className="pointer-events-auto flex h-full min-h-0 flex-col">
        <div className="flex items-center justify-between border-b border-[rgba(27,27,24,0.06)] bg-[#FBFBFA] px-5 py-3">
          <div className="flex items-center gap-2">
            <div className="text-[13px] font-medium text-[#1B1B18]">Activity</div>
            <PathwaiTag style={{ borderRadius: 999 }} theme={operatorSurfaceTheme} tone="success">
              live
            </PathwaiTag>
          </div>
          <AcceleratorWorkspaceTableIconButton onClick={() => onShowToast("Activity filtering is not wired on this surface yet")} title="Filter activity">
            <Columns2 className="h-3.5 w-3.5" strokeWidth={1.8} />
          </AcceleratorWorkspaceTableIconButton>
        </div>

        <div className="flex-1 overflow-y-auto pb-16">
          {derived.activityGroups.map((group) => (
            <div key={group.label}>
              <div className="px-5 pb-1 pt-4 text-[10px] font-medium uppercase tracking-[0.04em] text-[#87857C]" style={T.monoLabel as CSSProperties}>
                {group.label}
              </div>
              <div className="pb-2">
                {group.items.map((item, index) => {
                  const presentation = readActivityPresentation(item.category);
                  const Icon = presentation.icon;
                  const isLast = index === group.items.length - 1;
                  return (
                    <div
                      key={item.id}
                      className="relative grid grid-cols-[20px_minmax(0,1fr)] gap-[11px] px-5 py-[10px] transition hover:bg-[#F6F5F2]"
                      style={{ background: presentation.rowBackground }}
                    >
                      {!isLast ? (
                        <span
                          className="absolute bottom-[-2px] left-[29.5px] top-[25px] w-[0.5px]"
                          style={{ background: "rgba(27,27,24,0.10)" }}
                        />
                      ) : null}
                      <span
                        className="relative z-[1] grid h-[20px] w-[20px] place-items-center rounded-[5px] border"
                        style={{
                          background: presentation.markBackground,
                          borderColor: presentation.markBorder,
                          color: presentation.markColor,
                        }}
                      >
                        <Icon className="h-[11px] w-[11px]" strokeWidth={1.7} />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[12.5px] leading-[1.45] text-[#46443E]">
                          {item.summary}
                        </div>
                        {item.detail ? (
                          <div className="mt-[2px] text-[11.5px] text-[#87857C]">{item.detail}</div>
                        ) : null}
                        <div className="mt-[4px] flex flex-wrap items-center gap-[7px] text-[10.5px] text-[#B6B3A8]">
                          <span style={T.monoLabel as CSSProperties}>{formatRelativeTime(item.at, referenceNowMs)}</span>
                          {item.links[0] ? (
                            <>
                              <span>·</span>
                              <Link className="text-[#87857C] transition hover:text-[#1B1B18]" href={item.links[0].href}>
                                {item.links[0].label}
                              </Link>
                            </>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
