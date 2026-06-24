import type {
  AcceleratorSolutionEditorPayload,
  AcceleratorSolutionMetricContractRow,
  AcceleratorSolutionPortalBlockDesignerState,
  AcceleratorWorkspaceIconTone,
} from "./solutions-client-contracts";

export function buildMetricContractRows(
  solution: AcceleratorSolutionEditorPayload,
  blockRows: AcceleratorSolutionPortalBlockDesignerState["blockRows"],
): readonly AcceleratorSolutionMetricContractRow[] {
  const sourceMapping = solution.sourceMappings.find((mapping) => mapping.sourceKind === "airtable")
    ?? solution.sourceMappings[0]
    ?? null;
  const sourceName = sourceMapping
    ? sourceMetadata(sourceMapping.sourceKind, sourceMapping.fieldMappings.length).split(" · ")[0]
    : "source_event";
  const hasDocuments = blockRows.some((block) => block.widgetId === "documents");
  const hasActions = blockRows.some((block) => block.runtimeKind === "action_workflow");

  return [
    metricContract("source_freshness", "Source freshness", `Sync age across ${sourceName}`, "lte", "15m", "success", "source_event.ingested_at"),
    metricContract("projection_freshness", "Projection freshness", "Lag on projection.outbox from event ingest to render", "lte", "2m", "success", "write_metric_snapshot"),
    metricContract("document_coverage", "Document coverage", hasDocuments ? "% of active members with required document workflow ready" : "Document workflow not selected", "gte", "95%", "warning", "document.request_upload"),
    metricContract("request_completion", "Request completion", hasActions ? "Primitive action requests completed within SLA" : "Action workflow not selected", "gte", "90%", "success", "accelerator.request.lifecycle"),
    metricContract("citation_accuracy", "Citation accuracy", "AI/MCP answers with verified citations", "gte", "90%", "default", "mcp.context.answer"),
    metricContract("operator_replay_rate", "Operator replay rate", "Failed Temporal runs requiring manual replay (rolling 7d)", "lte", "5%", "default", "temporal.replay.signal"),
  ];
}

function metricContract(
  metricKey: string,
  title: string,
  description: string,
  operator: "gte" | "lte",
  threshold: string,
  tone: AcceleratorWorkspaceIconTone,
  evaluatedBy: string,
): AcceleratorSolutionMetricContractRow {
  return {
    activityName: "write_metric_snapshot",
    contractId: `solution_metric_contract.${metricKey}`,
    description,
    evaluatedBy,
    metricKey,
    operator,
    primitive: "accelerator.solution.define_metrics",
    recordState: "persisted",
    requiredForPublish: true,
    temporalWorkflow: "accelerator.workflow.source_event_ingestion",
    threshold,
    title,
    tone,
    writesTo: "solution_metric_contracts",
  };
}

function sourceMetadata(sourceKind: string, fieldCount: number) {
  if (sourceKind === "airtable") return `base_CT_positions · ${fieldCount} fields synced`;
  if (sourceKind === "portal_upload") return "Member-submitted form · 0 fields defined";
  if (sourceKind === "portal_activity") return "accelerator.request primitive · system-provided";
  if (sourceKind === "manual") return "operator-only · free-text";
  if (sourceKind === "csv") return `member_roster.csv · ${fieldCount} fields synced`;
  return `${fieldCount} fields synced`;
}
