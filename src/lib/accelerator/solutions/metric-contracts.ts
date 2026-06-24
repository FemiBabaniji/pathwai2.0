import type { AcceleratorSourceKind } from "@/lib/accelerator/object-system/source-events";
import type { PortalBlockInstance } from "@/lib/accelerator/portal-builder/blueprints";
import type { PortalSourceMapping } from "@/lib/accelerator/portal-builder/source-mappings";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";

export type ClientPortalSolutionMetricContract = {
  activityName: "write_metric_snapshot";
  contractId: string;
  description: string;
  evaluatedBy: string;
  metricKey: string;
  operator: "gte" | "lte";
  primitive: "accelerator.solution.define_metrics";
  recordState: "persisted" | "proposed";
  requiredForPublish: boolean;
  temporalWorkflow: "accelerator.workflow.source_event_ingestion";
  threshold: string;
  title: string;
  tone: "accent" | "coral" | "default" | "info" | "success" | "warning";
  writesTo: "solution_metric_contracts";
};

export function buildDefaultClientPortalMetricContracts(args: {
  blockInstances: readonly PortalBlockInstance[];
  solutionId: string;
  sourceMappings: readonly PortalSourceMapping[];
  tenantId: string;
}): ClientPortalSolutionMetricContract[] {
  const sourceMapping = args.sourceMappings.find((mapping) => mapping.sourceKind === "airtable")
    ?? args.sourceMappings[0]
    ?? null;
  const sourceName = sourceMapping ? sourceContractTarget(sourceMapping.sourceKind, sourceMapping.fieldMappings.length) : "source_event";
  const hasDocuments = args.blockInstances.some((instance) => instance.widgetId === "documents");
  const hasActions = args.blockInstances.some((instance) => (
    ["documents", "latest_activity", "open_to"].includes(instance.widgetId)
  ));

  return [
    metricContract(args, "source_freshness", "Source freshness", `Sync age across ${sourceName}`, "lte", "15m", "success", "source_event.ingested_at"),
    metricContract(args, "projection_freshness", "Projection freshness", "Lag on projection.outbox from event ingest to render", "lte", "2m", "success", "write_metric_snapshot"),
    metricContract(args, "document_coverage", "Document coverage", hasDocuments ? "% of active members with required document workflow ready" : "Document workflow not selected", "gte", "95%", "warning", "document.request_upload"),
    metricContract(args, "request_completion", "Request completion", hasActions ? "Primitive action requests completed within SLA" : "Action workflow not selected", "gte", "90%", "success", "accelerator.request.lifecycle"),
    metricContract(args, "citation_accuracy", "Citation accuracy", "AI/MCP answers with verified citations", "gte", "90%", "default", "mcp.context.answer"),
    metricContract(args, "operator_replay_rate", "Operator replay rate", "Failed Temporal runs requiring manual replay (rolling 7d)", "lte", "5%", "default", "temporal.replay.signal"),
  ];
}

export function normalizeClientPortalMetricContracts(
  contracts: readonly unknown[] | null,
): ClientPortalSolutionMetricContract[] | null {
  if (!contracts) return null;
  return contracts.map((contract) => normalizeMetricContract(contract));
}

export function readMetricContractsFromMetadata(
  metadata: Record<string, unknown>,
): ClientPortalSolutionMetricContract[] | null {
  const value = metadata.solution_metric_contracts;
  return Array.isArray(value) ? normalizeClientPortalMetricContracts(value) : null;
}

export function isExplicitMetricThreshold(value: string) {
  return /^([1-9]\d*|0)(\.\d+)?(%|ms|s|m|h|d)$/.test(value.trim());
}

function metricContract(
  args: { solutionId: string; tenantId: string },
  metricKey: string,
  title: string,
  description: string,
  operator: "gte" | "lte",
  threshold: string,
  tone: ClientPortalSolutionMetricContract["tone"],
  evaluatedBy: string,
): ClientPortalSolutionMetricContract {
  return {
    activityName: "write_metric_snapshot",
    contractId: `solution_metric_contract_${hashAcceleratorPrimitiveValue({
      metricKey,
      solutionId: args.solutionId,
      tenantId: args.tenantId,
    }).slice(0, 24)}`,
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

function normalizeMetricContract(value: unknown): ClientPortalSolutionMetricContract {
  const record = readRecord(value);
  const operator = record.operator === "lte" ? "lte" : record.operator === "gte" ? "gte" : null;
  if (!operator) throw new Error("Metric contract operator must be gte or lte.");
  const threshold = readString(record.threshold);
  if (!isExplicitMetricThreshold(threshold)) {
    throw new Error(`Metric contract ${readString(record.metricKey)} threshold must include an explicit unit.`);
  }
  return {
    activityName: "write_metric_snapshot",
    contractId: readString(record.contractId),
    description: readString(record.description),
    evaluatedBy: readString(record.evaluatedBy),
    metricKey: readString(record.metricKey),
    operator,
    primitive: "accelerator.solution.define_metrics",
    recordState: record.recordState === "proposed" ? "proposed" : "persisted",
    requiredForPublish: record.requiredForPublish !== false,
    temporalWorkflow: "accelerator.workflow.source_event_ingestion",
    threshold,
    title: readString(record.title),
    tone: readTone(record.tone),
    writesTo: "solution_metric_contracts",
  };
}

function sourceContractTarget(sourceKind: AcceleratorSourceKind, fieldCount: number) {
  if (sourceKind === "airtable") return "base_CT_positions";
  if (sourceKind === "csv") return `csv_import.${fieldCount}_fields`;
  if (sourceKind === "portal_upload") return "portal_upload.statements";
  if (sourceKind === "portal_activity") return "request.*";
  return sourceKind;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function readString(value: unknown) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error("Metric contract contains an empty required field.");
  }
  return value.trim();
}

function readTone(value: unknown): ClientPortalSolutionMetricContract["tone"] {
  switch (value) {
    case "accent":
    case "coral":
    case "info":
    case "success":
    case "warning":
      return value;
    default:
      return "default";
  }
}
