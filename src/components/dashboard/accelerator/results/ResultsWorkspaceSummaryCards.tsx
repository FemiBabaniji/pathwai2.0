"use client";

import type { CSSProperties } from "react";
import { PathwaiFrame } from "@/components/pathwai";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import type { OperatorSurfaceData } from "./results-workspace-model";
import { operatorSurfaceTheme } from "./results-workspace-theme";

export function ResultsWorkspaceSummaryCards({
  derived,
}: {
  derived: OperatorSurfaceData;
}) {
  return (
    <PathwaiFrame
      style={{ borderRadius: 10, overflow: "hidden" }}
      theme={operatorSurfaceTheme}
      tone="surface"
    >
      <div className="grid md:grid-cols-3">
        {[
          {
            detail: `${derived.overdueCount} need follow-up`,
            label: "Needs attention",
            tone: { dot: "#B07300", text: "#8A5A00" },
            value: String(derived.needsAttentionCount),
          },
          {
            delta: derived.thisWeekDelta,
            detail: `${derived.thisWeekSubmissionCount} submissions across ${Math.max(1, derived.formTypesThisWeek)} form types`,
            label: "This week",
            tone: { dot: "#1F7A4D", text: "#1B1B18" },
            value: String(derived.thisWeekSubmissionCount),
          },
          {
            detail: derived.signalSummary,
            label: "AI signals",
            tone: { dot: "#5B3FCC", text: "#1B1B18" },
            value: String(derived.signalCount),
          },
        ].map((card, index) => (
          <div
            key={card.label}
            className={`px-[18px] py-[16px] ${index < 2 ? "border-b md:border-b-0 md:border-r" : ""}`}
            style={{ borderColor: "rgba(27,27,24,0.06)" }}
          >
            <div style={{ color: "#87857C", ...(T.monoLabel as CSSProperties) }} className="mb-2 flex items-center gap-2">
              <span className="h-[5px] w-[5px] rounded-full" style={{ background: card.tone.dot }} />
              {card.label}
            </div>
            <div className="flex items-end gap-2">
              <div className="text-[28px] font-medium leading-none tracking-[-0.02em] text-[#1B1B18] [font-variant-numeric:tabular-nums]">
                {card.value}
              </div>
              {"delta" in card && card.delta ? (
                <div className={`pb-[2px] text-[12px] ${card.delta > 0 ? "text-[#155F3B]" : "text-[#87857C]"}`} style={T.monoLabel as CSSProperties}>
                  {card.delta > 0 ? `+${card.delta}` : card.delta}
                </div>
              ) : null}
            </div>
            <div className="mt-2 text-[12px] leading-[1.45] text-[#87857C]">
              {card.detail}
            </div>
          </div>
        ))}
      </div>
    </PathwaiFrame>
  );
}
