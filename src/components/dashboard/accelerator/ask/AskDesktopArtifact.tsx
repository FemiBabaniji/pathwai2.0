"use client";

import type { AskArtifact } from "@/lib/accelerator/ask";
import {
  AcceleratorWorkspaceTable,
  AcceleratorWorkspaceTableCell,
  AcceleratorWorkspaceTableRow,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspaceTable";
import { AskRecordListArtifact } from "./AskRecordListArtifact";

export function AskDesktopArtifact({ artifact }: { artifact: AskArtifact }) {
  if (artifact.kind === "metric_cards") {
    return (
      <div className="grid gap-px overflow-hidden rounded-[12px] border border-[rgba(27,27,24,0.08)] bg-[rgba(27,27,24,0.08)] sm:grid-cols-2 xl:grid-cols-4">
        {artifact.items.map((item) => (
          <div key={item.label} className="bg-white px-4 py-4">
            <div className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#87857C]">{item.label}</div>
            <div className="mt-1 text-[22px] font-medium tracking-[-0.02em] text-[#1B1B18]">{item.value}</div>
            {item.detail ? <div className={`mt-1 text-[11.5px] ${item.tone === "warning" ? "text-[#B07300]" : item.tone === "success" ? "text-[#1F7A4D]" : "text-[#87857C]"}`}>{item.detail}</div> : null}
          </div>
        ))}
      </div>
    );
  }

  if (artifact.kind === "bar_chart") {
    const max = artifact.rows.reduce((highest, row) => Math.max(highest, row.value), 0) || 1;
    return (
      <div className="rounded-[12px] border border-[rgba(27,27,24,0.08)] bg-white px-5 py-4">
        <div className="mb-4 flex items-baseline justify-between gap-3">
          <h3 className="text-[13px] font-medium text-[#1B1B18]">{artifact.title}</h3>
          {artifact.meta ? <span className="text-[11.5px] text-[#87857C]">{artifact.meta}</span> : null}
        </div>
        <div className="space-y-3">
          {artifact.rows.map((row) => (
            <div key={row.label} className="grid grid-cols-[110px_minmax(0,1fr)_44px] items-center gap-3 text-[12.5px]">
              <span className="truncate text-[#46443E]">{row.label}</span>
              <div className="h-2 overflow-hidden rounded-full bg-[#F6F5F2]">
                <div className={`h-full rounded-full ${row.tone === "warning" ? "bg-[#B07300]" : "bg-[#1B1B18]"}`} style={{ width: `${Math.max(6, Math.round((row.value / max) * 100))}%` }} />
              </div>
              <span className="text-right font-medium text-[#1B1B18]">{row.value}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (artifact.kind === "record_list") return <AskRecordListArtifact artifact={artifact} />;

  return (
    <div className="overflow-hidden rounded-[12px] border border-[rgba(27,27,24,0.08)] bg-white">
      <div className="flex items-center justify-between border-b border-[rgba(27,27,24,0.08)] px-4 py-3">
        <h3 className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#87857C]">{artifact.title}</h3>
        {artifact.meta ? <span className="text-[12px] text-[#87857C]">{artifact.meta}</span> : null}
      </div>
      <AcceleratorWorkspaceTable
        className="rounded-none border-0"
        columns={artifact.columns.map((column) => ({
          key: column.key,
          label: column.label,
        }))}
        minWidth="640px"
      >
        {artifact.rows.map((row, rowIndex) => (
          <AcceleratorWorkspaceTableRow key={rowIndex}>
            {artifact.columns.map((column) => (
              <AcceleratorWorkspaceTableCell key={column.key} className="align-top text-[12.5px] text-[#1B1B18]">
                {row[column.key] ?? ""}
              </AcceleratorWorkspaceTableCell>
            ))}
          </AcceleratorWorkspaceTableRow>
        ))}
      </AcceleratorWorkspaceTable>
    </div>
  );
}
