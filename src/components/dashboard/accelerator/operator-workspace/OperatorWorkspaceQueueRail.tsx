"use client";

import type { OperatorWorkspaceRecord } from "@/lib/accelerator/operator-workspace";
import {
  OperatorWorkspacePanel,
} from "./PathwaiOperatorWorkspacePrimitives";
import {
  type FilterOption,
  OperatorWorkspaceQueueControls,
  OperatorWorkspaceQueueResults,
} from "./operator-workspace-queue-rail-sections";
import type {
  WorkspaceAttentionFilter,
  WorkspaceStatusFilter,
} from "./workspace-types";

export function OperatorWorkspaceQueueRail(args: {
  activeQueueRefinements: readonly string[];
  attentionFilter: WorkspaceAttentionFilter;
  attentionFilters: readonly FilterOption<WorkspaceAttentionFilter>[];
  filteredRecords: readonly OperatorWorkspaceRecord[];
  hasActiveQueueRefinement: boolean;
  onAttentionFilterChange: (value: WorkspaceAttentionFilter) => void;
  onSearchQueryChange: (value: string) => void;
  onSelectPortal: (portalId: string) => void;
  onStatusFilterChange: (value: WorkspaceStatusFilter) => void;
  searchQuery: string;
  selectedPortalId: string | null;
  statusFilter: WorkspaceStatusFilter;
  statusFilters: readonly FilterOption<WorkspaceStatusFilter>[];
}) {
  const activeStatusLabel = args.statusFilters.find((filter) => filter.id === args.statusFilter)?.label ?? "All founders";
  const activeAttentionLabel = args.attentionFilters.find((filter) => filter.id === args.attentionFilter)?.label ?? "All reasons";
  const resultCountLabel = `${args.filteredRecords.length} founder record${args.filteredRecords.length === 1 ? "" : "s"} in view`;

  return (
    <OperatorWorkspacePanel
      padding="0"
      style={{
        gap: 0,
        overflow: "hidden",
      }}
    >
      <OperatorWorkspaceQueueControls
        attentionFilter={args.attentionFilter}
        attentionFilters={args.attentionFilters}
        filteredRecordCount={args.filteredRecords.length}
        onAttentionFilterChange={args.onAttentionFilterChange}
        onSearchQueryChange={args.onSearchQueryChange}
        onStatusFilterChange={args.onStatusFilterChange}
        searchQuery={args.searchQuery}
        statusFilter={args.statusFilter}
        statusFilters={args.statusFilters}
      />
      <OperatorWorkspaceQueueResults
        activeAttentionLabel={activeAttentionLabel}
        activeQueueRefinements={args.activeQueueRefinements}
        activeStatusLabel={activeStatusLabel}
        filteredRecords={args.filteredRecords}
        hasActiveQueueRefinement={args.hasActiveQueueRefinement}
        onSelectPortal={args.onSelectPortal}
        resultCountLabel={resultCountLabel}
        selectedPortalId={args.selectedPortalId}
      />
    </OperatorWorkspacePanel>
  );
}
