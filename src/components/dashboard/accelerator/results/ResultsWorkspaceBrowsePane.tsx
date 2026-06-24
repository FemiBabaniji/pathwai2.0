"use client";

import { Columns2, FileText, LayoutGrid, Search } from "lucide-react";
import {
  DirectoryDesktopTable,
  DirectoryMobileCards,
} from "@/components/accelerator/network/DirectoryPageResults";
import {
  AcceleratorWorkspaceTableFilterButton,
  AcceleratorWorkspaceTableFilterGroup,
  AcceleratorWorkspaceTableFilterTabs,
  AcceleratorWorkspaceTableControls,
  AcceleratorWorkspaceTableIconButton,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspaceTableToolbar";
import type { ResultsWorkspaceUiConfig } from "./results-ui";
import {
  formatRelativeTime,
  type OperatorSurfaceData,
  type TableView,
} from "./results-workspace-model";
import { ResultsWorkspaceResultsTable } from "./ResultsWorkspaceResultsTable";

export function ResultsWorkspaceBrowsePane({
  activeSelectedDirectoryId,
  activeSelectedResultId,
  activeView,
  derived,
  filteredDirectoryMatches,
  filteredResultRows,
  highlightedDirectoryIds,
  referenceNowMs,
  searchQuery,
  showAllRows,
  uiConfig,
  visibleDirectoryMatches,
  visibleResultRows,
  onSearchQueryChange,
  onSelectDirectoryId,
  onSelectResultId,
  onSetActiveView,
  onShowAllRowsToggle,
  onShowToast,
}: {
  activeSelectedDirectoryId: string | null;
  activeSelectedResultId: string | null;
  activeView: TableView;
  derived: OperatorSurfaceData;
  filteredDirectoryMatches: typeof derived.directoryMatches;
  filteredResultRows: typeof derived.resultRows;
  highlightedDirectoryIds: ReadonlySet<string> | null;
  referenceNowMs: number;
  searchQuery: string;
  showAllRows: boolean;
  uiConfig: ResultsWorkspaceUiConfig;
  visibleDirectoryMatches: typeof derived.directoryMatches;
  visibleResultRows: typeof derived.resultRows;
  onSearchQueryChange: (value: string) => void;
  onSelectDirectoryId: (id: string) => void;
  onSelectResultId: (id: string) => void;
  onSetActiveView: (view: TableView) => void;
  onShowAllRowsToggle: () => void;
  onShowToast: (message: string) => void;
}) {
  const activeRowCount = activeView === "results" ? filteredResultRows.length : filteredDirectoryMatches.length;
  const visibleRowCount = activeView === "results" ? visibleResultRows.length : visibleDirectoryMatches.length;

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <AcceleratorWorkspaceTableFilterTabs<TableView>
            activeId={activeView}
            items={[
              {
                count: derived.submissionCount,
                icon: <FileText className="h-3 w-3" strokeWidth={1.7} />,
                id: "results",
                label: uiConfig.resultsTabLabel,
              },
              {
                count: derived.founderCount,
                icon: <LayoutGrid className="h-3 w-3" strokeWidth={1.7} />,
                id: "directory",
                label: uiConfig.directoryTabLabel,
              },
            ]}
            onChange={onSetActiveView}
          />

          <div className="text-[12px] text-[#87857C]">
            {activeView === "results" ? (
              <>
                <b className="font-medium text-[#46443E]">{derived.founderCount}</b> founders
                <span className="px-1 text-[#B6B3A8]">·</span>
                <b className="font-medium text-[#46443E]">{derived.submissionCount}</b> submissions
                <span className="px-1 text-[#B6B3A8]">·</span>
                last <b className="font-medium text-[#46443E]">{formatRelativeTime(derived.latestSubmissionAt, referenceNowMs)}</b>
              </>
            ) : (
              <>
                <b className="font-medium text-[#46443E]">{derived.founderCount}</b> founders
                {derived.stageBreakdown.slice(0, 3).map((entry) => (
                  <span key={entry.label}>
                    <span className="px-1 text-[#B6B3A8]">·</span>
                    <b className="font-medium text-[#46443E]">{entry.count}</b> {entry.label}
                  </span>
                ))}
              </>
            )}
          </div>
        </div>
      </div>

      <AcceleratorWorkspaceTableControls
        actions={(
          <AcceleratorWorkspaceTableIconButton onClick={() => onShowToast("Column controls are not wired on this surface yet")} title="Columns">
            <Columns2 className="h-3.5 w-3.5" strokeWidth={1.8} />
          </AcceleratorWorkspaceTableIconButton>
        )}
        onSearchChange={onSearchQueryChange}
        searchPlaceholder={activeView === "results"
          ? "Search founders, forms, or latest changes"
          : "Search founders, industries, or stages"}
        searchValue={searchQuery}
      >
        {activeView === "results" ? (
          <AcceleratorWorkspaceTableFilterGroup>
            <AcceleratorWorkspaceTableFilterButton active label="Form" onClick={() => onShowToast("Form filters are next on deck")} value="All" />
            <AcceleratorWorkspaceTableFilterButton label="Status" onClick={() => onShowToast("Status filters are next on deck")} value="All" />
            <AcceleratorWorkspaceTableFilterButton label="Reviewer" onClick={() => onShowToast("Reviewer filters are next on deck")} value="Anyone" />
            <AcceleratorWorkspaceTableFilterButton label="Date" onClick={() => onShowToast("Date filters are next on deck")} value="30 days" />
            <AcceleratorWorkspaceTableFilterButton label="AI flag" onClick={() => onShowToast("Signal filters are next on deck")} value="Any" />
          </AcceleratorWorkspaceTableFilterGroup>
        ) : (
          <AcceleratorWorkspaceTableFilterGroup>
            <AcceleratorWorkspaceTableFilterButton active label="Stage" onClick={() => onShowToast("Stage filters are next on deck")} value="All" />
            <AcceleratorWorkspaceTableFilterButton label="Industry" onClick={() => onShowToast("Industry filters are next on deck")} value="Any" />
            <AcceleratorWorkspaceTableFilterButton label="Cohort" onClick={() => onShowToast("Cohort filters are next on deck")} value="Any" />
            <AcceleratorWorkspaceTableFilterButton label="Last active" onClick={() => onShowToast("Last active filters are next on deck")} value="Any time" />
          </AcceleratorWorkspaceTableFilterGroup>
        )}
      </AcceleratorWorkspaceTableControls>

      {activeView === "directory" ? (
        filteredDirectoryMatches.length > 0 ? (
          <div className="flex flex-col gap-2">
            <DirectoryDesktopTable
              highlightedIds={highlightedDirectoryIds}
              matches={visibleDirectoryMatches}
              onSelect={(match) => onSelectDirectoryId(match.profile.id)}
              selectedId={activeSelectedDirectoryId}
              showMatchRank={false}
            />
            <DirectoryMobileCards
              highlightedIds={highlightedDirectoryIds}
              matches={visibleDirectoryMatches}
              onSelect={(match) => onSelectDirectoryId(match.profile.id)}
              showMatchRank={false}
            />
          </div>
        ) : (
          <EmptyPane
            description="Try clearing the search or widening the current browse state."
            title="No founders match this directory view"
          />
        )
      ) : (
        <ResultsWorkspaceResultsTable
          activeSelectedResultId={activeSelectedResultId}
          filteredResultRows={filteredResultRows}
          onSelectResultId={onSelectResultId}
          onShowToast={onShowToast}
          uiConfig={uiConfig}
          visibleResultRows={visibleResultRows}
        />
      )}

      <div className="flex items-center justify-between px-2 text-[11.5px] text-[#87857C]">
        <span>
          Showing <b className="font-medium text-[#46443E]">{visibleRowCount}</b> of{" "}
          <b className="font-medium text-[#46443E]">{activeRowCount}</b>
          <span className="px-1 text-[#B6B3A8]">·</span>
          Sorted by {activeView === "results" ? "submitted date" : "last activity"}
        </span>
        {activeRowCount > 7 ? (
          <button
            type="button"
            className="border-b border-[rgba(27,27,24,0.16)] pb-[1px] text-[#46443E] transition hover:border-[rgba(27,27,24,0.28)] hover:text-[#1B1B18]"
            onClick={onShowAllRowsToggle}
          >
            {showAllRows ? "Show less" : "Show all"}
          </button>
        ) : null}
      </div>
    </section>
  );
}

function EmptyPane({
  description,
  title,
}: {
  description: string;
  title: string;
}) {
  return (
    <div className="rounded-[10px] border border-[rgba(27,27,24,0.08)] bg-white px-5 py-10 text-center">
      <div className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-[#F6F5F2] text-[#87857C]">
        <Search className="h-4 w-4" strokeWidth={1.8} />
      </div>
      <div className="mt-3 text-[15px] font-medium text-[#1B1B18]">{title}</div>
      <div className="mt-1 text-[12.5px] text-[#87857C]">{description}</div>
    </div>
  );
}
