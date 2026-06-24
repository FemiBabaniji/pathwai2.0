"use client";

import type { AskArtifact } from "@/lib/accelerator/ask";
import { AskRecordListArtifact } from "./AskRecordListArtifact";

export function AskMobileArtifact({ artifact }: { artifact: AskArtifact }) {
  if (artifact.kind === "metric_cards") {
    return (
      <div className="grid grid-cols-2 overflow-hidden rounded-[14px] border border-[rgba(27,27,24,0.08)] bg-white">
        {artifact.items.map((item, index) => (
          <div key={item.label} className={`px-[14px] py-3 ${index % 2 === 0 ? "border-r border-[rgba(27,27,24,0.08)]" : ""} ${index < 2 ? "border-b border-[rgba(27,27,24,0.08)]" : ""}`}>
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.04em] text-[#87857C]">{item.label}</div>
            <div className="mt-1 text-[22px] font-semibold tracking-[-0.015em] text-[#1B1B18]">{item.value}</div>
            {item.detail ? <div className={`mt-1 text-[11px] ${item.tone === "warning" ? "text-[#B07300]" : item.tone === "success" ? "text-[#1F7A4D]" : "text-[#87857C]"}`}>{item.detail}</div> : null}
          </div>
        ))}
      </div>
    );
  }

  if (artifact.kind === "bar_chart") {
    const max = artifact.rows.reduce((highest, row) => Math.max(highest, row.value), 0) || 1;
    return (
      <div className="rounded-[14px] border border-[rgba(27,27,24,0.08)] bg-white px-4 py-[14px]">
        <div className="mb-[14px] flex items-baseline justify-between gap-3">
          <h3 className="text-[13px] font-semibold text-[#1B1B18]">{artifact.title}</h3>
          {artifact.meta ? <span className="shrink-0 whitespace-nowrap text-[11px] text-[#87857C]">{artifact.meta}</span> : null}
        </div>
        <div className="space-y-[10px]">
          {artifact.rows.map((row) => (
            <div key={row.label} className="grid grid-cols-[100px_minmax(0,1fr)_24px] items-center gap-[10px] text-[12px]">
              <span className="truncate text-[#46443E]">{row.label}</span>
              <div className="h-2 overflow-hidden rounded-full bg-[#F6F5F2]">
                <div className={`h-full rounded-full ${row.tone === "warning" ? "bg-[#B07300]" : "bg-[#1B1B18]"}`} style={{ width: `${Math.max(0, Math.round((row.value / max) * 100))}%` }} />
              </div>
              <span className="text-right font-semibold text-[#1B1B18]">{row.value}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (artifact.kind === "record_list") return <AskRecordListArtifact artifact={artifact} mobile />;

  return (
    <div className="overflow-hidden rounded-[14px] border border-[rgba(27,27,24,0.08)] bg-white">
      <div className="flex items-center justify-between border-b border-[rgba(27,27,24,0.08)] px-[14px] py-[10px]">
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#87857C]">{artifact.title}</h3>
        {artifact.meta ? <span className="text-[11px] text-[#46443E]">{artifact.meta}</span> : null}
      </div>
      <div>
        {artifact.rows.map((row, rowIndex) => (
          <div key={rowIndex} className={`px-[14px] py-3 ${rowIndex === artifact.rows.length - 1 ? "" : "border-b border-[rgba(27,27,24,0.08)]"}`}>
            <div className="grid gap-[6px]">
              {artifact.columns.map((column) => (
                <div key={column.key} className="grid grid-cols-[96px_minmax(0,1fr)] gap-3 text-[12px]">
                  <span className="text-[#87857C]">{column.label}</span>
                  <span className="text-[#1B1B18]">{row[column.key] ?? ""}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
