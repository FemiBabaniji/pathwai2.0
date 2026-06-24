"use client";

import { ExternalLink, Plus, Upload } from "lucide-react";
import { useMemo, useState } from "react";
import {
  AcceleratorWorkspaceActionButton,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import {
  AcceleratorWorkspaceTable,
  AcceleratorWorkspaceTableCell,
  AcceleratorWorkspaceTableColumn,
  AcceleratorWorkspaceTableNoticeRow,
  AcceleratorWorkspaceTableRow,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspaceTable";
import { AcceleratorWorkspaceTableControls } from "@/components/dashboard/accelerator/ui/AcceleratorWorkspaceTableToolbar";
import {
  buildSolutionsBuilderTableState,
  type SolutionBuilderFilter,
  type SolutionBuilderModel,
  type SolutionBuilderSolutionRow,
} from "@/lib/accelerator/solutions-builder";
import {
  SolutionBuilderInitials,
  SolutionBuilderMono,
  SolutionBuilderStatus,
  SolutionBuilderSurface,
} from "./SolutionBuilderPrimitives";

const SOLUTION_COLUMNS: readonly AcceleratorWorkspaceTableColumn[] = [
  { key: "solution", label: "Solution", width: "32%" },
  { key: "tenant", label: "Tenant", width: "20%" },
  { key: "status", label: "Status", width: "14%" },
  { key: "release", label: "Release", width: "10%" },
  { key: "lastRun", label: "Last run", width: "14%" },
  { key: "freshness", label: "Freshness", width: "10%" },
];

export function SolutionsBuilderIndexSurface({
  model,
}: {
  model: SolutionBuilderModel;
}) {
  const [activeFilterId, setActiveFilterId] = useState<SolutionBuilderFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(model.solutions[0]?.id ?? null);
  const tableState = useMemo(
    () => buildSolutionsBuilderTableState({
      activeFilterId,
      rows: model.solutions,
      searchQuery,
      selectedId,
    }),
    [activeFilterId, model.solutions, searchQuery, selectedId],
  );

  return (
    <SolutionBuilderSurface
      actions={(
        <>
          <AcceleratorWorkspaceActionButton>
            <Upload size={14} />
            Import
          </AcceleratorWorkspaceActionButton>
          <AcceleratorWorkspaceActionButton>
            <Plus size={14} />
            New solution
          </AcceleratorWorkspaceActionButton>
        </>
      )}
      description="Templates, tenant bindings, release state, instantiation runs, and runtime freshness."
      eyebrow="Superadmin / Accelerator"
      title="Solutions"
    >
      <div className="mb-3 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <AcceleratorWorkspaceTableControls<SolutionBuilderFilter>
          activeFilterId={activeFilterId}
          filters={tableState.filterTabs}
          onFilterChange={setActiveFilterId}
          onSearchChange={setSearchQuery}
          searchPlaceholder="Search solutions"
          searchValue={searchQuery}
        />
      </div>
      <AcceleratorWorkspaceTable columns={SOLUTION_COLUMNS} minWidth="860px">
        {tableState.visibleRows.length ? (
          tableState.visibleRows.map((row) => (
            <SolutionRow
              key={row.id}
              row={row}
              selected={row.id === tableState.selectedId}
              onSelect={() => setSelectedId(row.id)}
            />
          ))
        ) : (
          <AcceleratorWorkspaceTableNoticeRow colSpan={SOLUTION_COLUMNS.length}>
            No solutions match this view.
          </AcceleratorWorkspaceTableNoticeRow>
        )}
      </AcceleratorWorkspaceTable>
    </SolutionBuilderSurface>
  );
}

function SolutionRow({
  onSelect,
  row,
  selected,
}: {
  onSelect: () => void;
  row: SolutionBuilderSolutionRow;
  selected: boolean;
}) {
  return (
    <AcceleratorWorkspaceTableRow selected={selected} onClick={onSelect} tabIndex={0}>
      <AcceleratorWorkspaceTableCell selectedAccent={selected}>
        <div className="flex min-w-0 items-center gap-3">
          <SolutionBuilderInitials value={row.tenantInitials} />
          <div className="min-w-0">
            <div className="truncate text-[13px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
              {row.title}
            </div>
            <SolutionBuilderMono>{row.slug}</SolutionBuilderMono>
          </div>
        </div>
      </AcceleratorWorkspaceTableCell>
      <AcceleratorWorkspaceTableCell>
        <div className="truncate text-[13px]" style={{ color: "var(--color-bfn-ink)" }}>
          {row.tenantName}
        </div>
      </AcceleratorWorkspaceTableCell>
      <AcceleratorWorkspaceTableCell>
        <SolutionBuilderStatus status={row.status} />
      </AcceleratorWorkspaceTableCell>
      <AcceleratorWorkspaceTableCell>
        <SolutionBuilderMono>{row.releaseVersion}</SolutionBuilderMono>
      </AcceleratorWorkspaceTableCell>
      <AcceleratorWorkspaceTableCell>
        <span className="text-[12.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
          {row.lastRunLabel}
        </span>
      </AcceleratorWorkspaceTableCell>
      <AcceleratorWorkspaceTableCell>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
            {row.freshnessLabel}
          </span>
          <ExternalLink size={13} style={{ color: "var(--color-bfn-ink-4)" }} />
        </div>
      </AcceleratorWorkspaceTableCell>
    </AcceleratorWorkspaceTableRow>
  );
}
