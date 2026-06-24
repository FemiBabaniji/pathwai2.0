import {
  buildWorkspaceTableState,
  type AcceleratorWorkspaceFilterDefinition,
} from "@/lib/accelerator/workspace-table-primitives";
import type {
  SolutionBuilderBlockRow,
  SolutionBuilderFilter,
  SolutionBuilderMetricContract,
  SolutionBuilderReleaseCheck,
  SolutionBuilderRunStep,
  SolutionBuilderRunStepStatus,
  SolutionBuilderSolutionRow,
  SolutionBuilderStatus,
  SolutionBuilderTableState,
  SolutionBuilderUiTone,
  SolutionBuilderRuntimeWidget,
} from "./types";

export const SOLUTION_BUILDER_ALLOWED_STATUSES: readonly SolutionBuilderStatus[] = [
  "blocked",
  "draft",
  "failed",
  "instantiated",
  "not_configured",
  "not_run",
  "published",
  "publishing",
  "ready",
  "rolled_back",
  "unknown",
  "warning",
];

export const SOLUTION_BUILDER_FILTERS: readonly AcceleratorWorkspaceFilterDefinition<
  SolutionBuilderFilter,
  SolutionBuilderSolutionRow
>[] = [
  { id: "all", label: "All" },
  { id: "drafts", label: "Drafts", matches: (row) => row.status === "draft" },
  { id: "published", label: "Published", matches: (row) => row.status === "published" || row.status === "instantiated" },
  { id: "running", label: "Running", matches: (row) => row.status === "publishing" },
  { id: "attention", label: "Needs attention", matches: (row) => ["blocked", "failed", "warning"].includes(row.status) },
];

export function buildSolutionsBuilderTableState(args: {
  activeFilterId?: SolutionBuilderFilter;
  rows: readonly SolutionBuilderSolutionRow[];
  searchQuery?: string | null;
  selectedId?: string | null;
}): SolutionBuilderTableState<SolutionBuilderSolutionRow> & {
  filterTabs: ReturnType<typeof buildWorkspaceTableState<SolutionBuilderFilter, SolutionBuilderSolutionRow>>["filterTabs"];
} {
  return buildWorkspaceTableState({
    activeFilterId: args.activeFilterId ?? "all",
    filters: SOLUTION_BUILDER_FILTERS,
    readId: (row) => row.id,
    readSearchParts: (row) => [
      row.title,
      row.slug,
      row.tenantName,
      row.tenantSlug,
      row.memberClass,
      row.status,
      row.releaseVersion,
      row.searchTokens,
    ],
    rows: args.rows,
    searchQuery: args.searchQuery,
    selectedId: args.selectedId,
  });
}

export function normalizeSourceStatus(value: string): SolutionBuilderStatus {
  const normalized = value.trim().toLowerCase().replace(/\s+/g, "_");
  const statusMap: Record<string, SolutionBuilderStatus> = {
    bound: "ready",
    degraded: "warning",
    installed: "instantiated",
    instantiating: "publishing",
    optional: "not_configured",
    published: "published",
  };

  return statusMap[normalized] ?? (isSolutionBuilderStatus(normalized) ? normalized : "unknown");
}

export function isSolutionBuilderStatus(value: string): value is SolutionBuilderStatus {
  return SOLUTION_BUILDER_ALLOWED_STATUSES.includes(value as SolutionBuilderStatus);
}

export function readSolutionBuilderStatusLabel(status: SolutionBuilderStatus) {
  const labels: Record<SolutionBuilderStatus, string> = {
    blocked: "Blocked",
    draft: "Draft",
    failed: "Failed",
    instantiated: "Instantiated",
    not_configured: "Not configured",
    not_run: "Not run",
    published: "Published",
    publishing: "Publishing",
    ready: "Ready",
    rolled_back: "Rolled back",
    unknown: "Unknown",
    warning: "Warning",
  };

  return labels[status];
}

export function readSolutionBuilderStatusTone(status: SolutionBuilderStatus): SolutionBuilderUiTone {
  if (["instantiated", "published", "ready"].includes(status)) return "success";
  if (["blocked", "failed"].includes(status)) return "danger";
  if (["publishing"].includes(status)) return "accent";
  if (["not_configured", "not_run", "warning"].includes(status)) return "warning";
  return "default";
}

export function readRunStepStatusTone(status: SolutionBuilderRunStepStatus): SolutionBuilderUiTone {
  if (status === "done") return "success";
  if (status === "failed" || status === "blocked") return "danger";
  if (status === "running") return "accent";
  return "default";
}

export function buildReleaseReadinessState(rows: readonly SolutionBuilderReleaseCheck[]) {
  const requiredRows = rows.filter((row) => row.required);
  const blockingRows = requiredRows.filter((row) => row.status !== "ready");

  return {
    blockingRows,
    canPublish: blockingRows.length === 0,
    passedCount: requiredRows.length - blockingRows.length,
    requiredCount: requiredRows.length,
  };
}

export function buildBlockOrderState(blocks: readonly SolutionBuilderBlockRow[]) {
  const orderedBlocks = [...blocks].sort((left, right) => left.order - right.order);
  const duplicateOrders = orderedBlocks
    .map((block) => block.order)
    .filter((order, index, orders) => orders.indexOf(order) !== index);
  const unboundBlocks = orderedBlocks.filter((block) => block.required && block.status !== "ready");

  return {
    duplicateOrders,
    orderedBlocks,
    ready: duplicateOrders.length === 0 && unboundBlocks.length === 0,
    unboundBlocks,
  };
}

export function buildMetricContractState(metrics: readonly SolutionBuilderMetricContract[]) {
  const requiredMetrics = metrics.filter((metric) => metric.required);
  const blockedMetrics = requiredMetrics.filter((metric) => !["ready", "warning"].includes(metric.status));

  return {
    blockedMetrics,
    requiredCount: requiredMetrics.length,
    ready: blockedMetrics.length === 0,
  };
}

export function buildTemporalRunState(steps: readonly SolutionBuilderRunStep[]) {
  const activeStep = steps.find((step) => step.status === "running") ?? null;
  const failedStep = steps.find((step) => step.status === "failed" || step.status === "blocked") ?? null;
  const completedCount = steps.filter((step) => step.status === "done").length;

  return {
    activeStep,
    completedCount,
    failedStep,
    progressLabel: `${completedCount} of ${steps.length} activities complete`,
    replayRequired: Boolean(failedStep),
  };
}

export function assertTenantRuntimeIsReadOnly(widgets: readonly SolutionBuilderRuntimeWidget[]) {
  const mutableWidget = widgets.find((widget) => widget.readonly !== true);
  if (mutableWidget) {
    throw new Error(`Tenant runtime widget must be read-only: ${mutableWidget.id}`);
  }

  return widgets;
}
