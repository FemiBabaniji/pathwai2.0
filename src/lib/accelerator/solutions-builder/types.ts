export type SolutionBuilderUiTone =
  | "accent"
  | "danger"
  | "default"
  | "success"
  | "warning";

export type SolutionBuilderStatus =
  | "blocked"
  | "draft"
  | "failed"
  | "instantiated"
  | "not_configured"
  | "not_run"
  | "published"
  | "publishing"
  | "ready"
  | "rolled_back"
  | "unknown"
  | "warning";

export type SolutionBuilderFilter =
  | "all"
  | "attention"
  | "drafts"
  | "published"
  | "running";

export type SolutionBuilderBlockSize = "M" | "S" | "Wide";

export type SolutionBuilderRunStepStatus =
  | "blocked"
  | "done"
  | "failed"
  | "pending"
  | "running";

export type SolutionBuilderPrimitiveName =
  | "accelerator.portal.blueprint_update"
  | "accelerator.portal.instantiate_solution"
  | "accelerator.projection.materialize_outbox"
  | "accelerator.release.bind_graph"
  | "accelerator.request.create"
  | "accelerator.request.dispatch"
  | "accelerator.snapshot.read_runtime"
  | "accelerator.solution.bind_connector"
  | "accelerator.solution.create_draft"
  | "accelerator.solution.define_metrics"
  | "accelerator.solution.list"
  | "accelerator.solution.publish_release"
  | "accelerator.solution.start_instantiation"
  | "accelerator.workflow.solution_instantiation";

export type SolutionBuilderTableState<TRow> = {
  filteredRows: readonly TRow[];
  rowCount: number;
  selectedId: string | null;
  totalCount: number;
  visibleRows: readonly TRow[];
  visibleRowCount: number;
};

export type SolutionBuilderSolutionRow = {
  freshnessLabel: string;
  id: string;
  lastRunLabel: string;
  memberClass: string;
  nextActionLabel: string;
  primitive: SolutionBuilderPrimitiveName;
  releaseVersion: string;
  searchTokens: readonly string[];
  slug: string;
  status: SolutionBuilderStatus;
  tenantInitials: string;
  tenantName: string;
  tenantSlug: string;
  title: string;
};

export type SolutionBuilderDraftBinding = {
  description: string;
  id: string;
  label: string;
  primitive: SolutionBuilderPrimitiveName;
  required: boolean;
  source: string;
  status: SolutionBuilderStatus;
};

export type SolutionBuilderBlockRow = {
  blockType: "chart" | "documents" | "metric" | "requests" | "tasks";
  id: string;
  order: number;
  primitive: SolutionBuilderPrimitiveName;
  required: boolean;
  size: SolutionBuilderBlockSize;
  source: string;
  status: SolutionBuilderStatus;
  title: string;
};

export type SolutionBuilderMetricContract = {
  comparator: "<=" | ">=";
  id: string;
  metricKey: string;
  primitive: SolutionBuilderPrimitiveName;
  required: boolean;
  source: string;
  status: SolutionBuilderStatus;
  threshold: string;
  title: string;
};

export type SolutionBuilderReleaseCheck = {
  detail: string;
  id: string;
  label: string;
  required: boolean;
  status: SolutionBuilderStatus;
};

export type SolutionBuilderDiffRow = {
  id: string;
  operation: "add" | "modify" | "remove";
  value: string;
};

export type SolutionBuilderRunStep = {
  activity: string;
  detail: string;
  durationLabel: string;
  id: string;
  primitive: SolutionBuilderPrimitiveName;
  status: SolutionBuilderRunStepStatus;
};

export type SolutionBuilderRuntimeWidget = {
  id: string;
  label: string;
  primitive: SolutionBuilderPrimitiveName;
  readonly: true;
  source: string;
  status: SolutionBuilderStatus;
  value: string;
};

export type SolutionBuilderModel = {
  blocks: readonly SolutionBuilderBlockRow[];
  bindings: readonly SolutionBuilderDraftBinding[];
  diffRows: readonly SolutionBuilderDiffRow[];
  metrics: readonly SolutionBuilderMetricContract[];
  releaseChecks: readonly SolutionBuilderReleaseCheck[];
  runId: string;
  runSteps: readonly SolutionBuilderRunStep[];
  solutions: readonly SolutionBuilderSolutionRow[];
  tenantRuntime: {
    memberName: string;
    publicUrl: string;
    tenantName: string;
    widgets: readonly SolutionBuilderRuntimeWidget[];
  };
};
