"use client";

import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import type { ResultRow } from "./results-workspace-model";

const clampStyle = {
  WebkitBoxOrient: "vertical",
  WebkitLineClamp: 2,
  display: "-webkit-box",
  overflow: "hidden",
} as const;

const singleLineClampStyle = {
  WebkitBoxOrient: "vertical",
  WebkitLineClamp: 1,
  display: "-webkit-box",
  overflow: "hidden",
} as const;

export function ResultsWorkspaceAnswerCell({
  row,
}: {
  row: ResultRow;
}) {
  if (!row.answerPreview) {
    return (
      <div className="min-w-0">
        <div className="text-[10.5px] uppercase tracking-[0.03em] text-[#87857C]" style={T.monoLabel}>
          Latest change
        </div>
        <div
          className={`mt-1 text-[12.5px] leading-[1.45] ${row.summaryAccent ? "text-[#4A30B0]" : "text-[#46443E]"}`}
          style={clampStyle}
        >
          {row.summary}
        </div>
      </div>
    );
  }

  const answerSourceLabel = row.answerSource === "draft" ? "Draft answer" : "Submitted answer";

  return (
    <div className="min-w-0">
      <div className="flex min-w-0 items-center gap-1.5 text-[10.5px] uppercase tracking-[0.03em] text-[#87857C]" style={T.monoLabel}>
        <span className="shrink-0">{answerSourceLabel}</span>
        {row.answerPrompt ? (
          <>
            <span className="shrink-0 text-[#B6B3A8]">·</span>
            <span className="min-w-0 truncate">{row.answerPrompt}</span>
          </>
        ) : null}
      </div>
      <div className="mt-1.5 text-[13px] leading-[1.45] text-[#1B1B18]" style={clampStyle}>
        {row.answerPreview}
      </div>
      <div
        className={`mt-1 text-[11.5px] leading-[1.35] ${row.summaryAccent ? "text-[#4A30B0]" : "text-[#87857C]"}`}
        style={singleLineClampStyle}
      >
        {row.summary}
      </div>
    </div>
  );
}
