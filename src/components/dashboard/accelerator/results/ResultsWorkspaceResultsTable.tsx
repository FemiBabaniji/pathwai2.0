"use client";

import Link from "next/link";
import { ArrowUpRight, MoreHorizontal, Search } from "lucide-react";
import {
  AcceleratorWorkspaceTable,
  AcceleratorWorkspaceTableCell,
  AcceleratorWorkspaceTableEmptyState,
  AcceleratorWorkspaceTableRow,
  type AcceleratorWorkspaceTableColumn,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspaceTable";
import {
  AcceleratorWorkspaceActionButton,
  AcceleratorWorkspaceStatusPill,
  acceleratorWorkspaceActionClassName,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import type { ResultsWorkspaceUiConfig } from "./results-ui";
import { ResultsWorkspaceAnswerCell } from "./ResultsWorkspaceAnswerCell";
import {
  buildInitials,
  formatShortDate,
  readResultStatusLabel,
  readResultToneColors,
  type ResultRow,
} from "./results-workspace-model";

const RESULTS_TABLE_COLUMNS = [
  { key: "founder", label: "Founder", width: "26%" },
  { key: "request", label: "Request", width: "25%" },
  { key: "latestAnswer", label: "Latest answer", width: "36%" },
  { key: "next", label: "Next", width: "13%", align: "right" },
] satisfies readonly AcceleratorWorkspaceTableColumn[];

export function ResultsWorkspaceResultsTable({
  activeSelectedResultId,
  filteredResultRows,
  onSelectResultId,
  onShowToast,
  uiConfig,
  visibleResultRows,
}: {
  activeSelectedResultId: string | null;
  filteredResultRows: readonly ResultRow[];
  onSelectResultId: (resultId: string) => void;
  onShowToast: (message: string) => void;
  uiConfig: ResultsWorkspaceUiConfig;
  visibleResultRows: readonly ResultRow[];
}) {
  return (
    <AcceleratorWorkspaceTable
      columns={RESULTS_TABLE_COLUMNS}
      emptyState={filteredResultRows.length === 0 ? (
        <AcceleratorWorkspaceTableEmptyState>
          <div className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-[#F6F5F2] text-[#87857C]">
            <Search className="h-4 w-4" strokeWidth={1.8} />
          </div>
          <div className="mt-3 text-[15px] font-medium text-[#1B1B18]">No result rows match this view</div>
          <div className="mt-1 text-[12.5px] text-[#87857C]">{uiConfig.emptyStateDescription}</div>
        </AcceleratorWorkspaceTableEmptyState>
      ) : null}
      minWidth="860px"
    >
      {visibleResultRows.map((row) => (
        <ResultsWorkspaceResultTableRow
          key={row.id}
          row={row}
          selected={row.id === activeSelectedResultId}
          onSelectResultId={onSelectResultId}
          onShowToast={onShowToast}
        />
      ))}
    </AcceleratorWorkspaceTable>
  );
}

function ResultsWorkspaceResultTableRow({
  onSelectResultId,
  onShowToast,
  row,
  selected,
}: {
  onSelectResultId: (resultId: string) => void;
  onShowToast: (message: string) => void;
  row: ResultRow;
  selected: boolean;
}) {
  return (
    <AcceleratorWorkspaceTableRow
      onClick={() => onSelectResultId(row.id)}
      selected={selected}
    >
      <AcceleratorWorkspaceTableCell className="align-top" selectedAccent={selected}>
        <ResultFounderCell row={row} />
      </AcceleratorWorkspaceTableCell>
      <AcceleratorWorkspaceTableCell className="align-top">
        <ResultRequestCell row={row} />
      </AcceleratorWorkspaceTableCell>
      <AcceleratorWorkspaceTableCell className="align-top">
        <ResultsWorkspaceAnswerCell row={row} />
      </AcceleratorWorkspaceTableCell>
      <AcceleratorWorkspaceTableCell align="right" className="align-top">
        <ResultNextActionCell row={row} onShowToast={onShowToast} />
      </AcceleratorWorkspaceTableCell>
    </AcceleratorWorkspaceTableRow>
  );
}

function ResultFounderCell({ row }: { row: ResultRow }) {
  return (
    <div className="flex items-center gap-[10px]">
      <div className="grid h-[32px] w-[32px] shrink-0 place-items-center rounded-[6px] border border-[rgba(27,27,24,0.08)] bg-[#F6F5F2] text-[11px] font-semibold text-[#46443E]">
        {buildInitials(row.startupName, row.startupName)}
      </div>
      <div className="min-w-0">
        <div className="truncate text-[14px] font-medium tracking-[-0.01em] text-[#1B1B18]">
          {row.startupName}
        </div>
        <div className="truncate text-[11.5px] text-[#87857C]">
          {row.founderSubline || "Founder profile pending"}
        </div>
      </div>
    </div>
  );
}

function ResultRequestCell({ row }: { row: ResultRow }) {
  const tone = readResultToneColors(row.status);
  const pillTone = readResultStatusPillTone(row.status);

  return (
    <div className="min-w-0">
      <div className="truncate text-[12.5px] font-medium text-[#1B1B18]">{row.formTitle}</div>
      <div className="mt-1 flex min-w-0 flex-wrap items-center gap-1.5">
        <span className="text-[11px] text-[#87857C]">{formatShortDate(row.formDate)}</span>
        <span className="text-[11px] text-[#B6B3A8]">·</span>
        <AcceleratorWorkspaceStatusPill dotColor={tone.dot} style={{ color: tone.text }} tone={pillTone}>
          {readResultStatusLabel(row.status)}
        </AcceleratorWorkspaceStatusPill>
      </div>
      <div className="mt-1 truncate text-[11px] text-[#87857C]">{row.statusDetail}</div>
    </div>
  );
}

function ResultNextActionCell({
  onShowToast,
  row,
}: {
  onShowToast: (message: string) => void;
  row: ResultRow;
}) {
  const action = readResultNextAction(row);
  const linkClassName = `${acceleratorWorkspaceActionClassName} h-[30px] whitespace-nowrap px-2.5 text-[11.5px] no-underline`;

  if (row.openHref) {
    return (
      <Link
        aria-label={`${action.label} ${row.startupName}`}
        className={linkClassName}
        href={row.openHref}
        onClick={(event) => event.stopPropagation()}
      >
        <span>{action.label}</span>
        <ArrowUpRight className="h-3 w-3 shrink-0" strokeWidth={1.8} />
      </Link>
    );
  }

  return (
    <AcceleratorWorkspaceActionButton
      className="h-[30px] whitespace-nowrap px-2.5 text-[11.5px]"
      onClick={(event) => {
        event.stopPropagation();
        onShowToast(`${action.label} actions are next on deck`);
      }}
    >
      <span>{action.label}</span>
      <MoreHorizontal className="h-3 w-3 shrink-0" strokeWidth={1.8} />
    </AcceleratorWorkspaceActionButton>
  );
}

function readResultStatusPillTone(status: ResultRow["status"]): "default" | "success" | "warning" | "danger" | "accent" {
  switch (status) {
    case "review":
      return "accent";
    case "complete":
      return "success";
    case "failed":
      return "danger";
    case "partial":
      return "warning";
    default:
      return "default";
  }
}

function readResultNextAction(row: ResultRow) {
  if (row.openHref) {
    if (row.answerSource === "draft") return { label: "Open draft" };
    if (row.status === "review" || row.status === "complete") return { label: "Review" };
    return { label: "Open" };
  }

  switch (row.status) {
    case "failed":
      return { label: "Retry" };
    case "partial":
      return { label: "Follow up" };
    case "draft":
      return { label: "Queue" };
    default:
      return { label: "Open" };
  }
}
