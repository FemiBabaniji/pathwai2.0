import type { SupabaseClient } from "@supabase/supabase-js";
import type { ClientPortalSolutionMetricContract } from "@/lib/accelerator/solutions/metric-contracts";
import type {
  AcceleratorRuntimeSnapshotActivityResult,
  AcceleratorSourceEventTemporalRuntimeContext,
  AcceleratorStateEngineProjectionActivityResult,
} from "./source-event-activities";
import type { AcceleratorSourceEventIngestionTemporalInput } from "./source-event-workflow-contracts";

export type AcceleratorMetricSnapshotActivityResult = {
  schema: "accelerator.temporal.metric_snapshot_activity_result";
  version: 1;
  evaluatedAt: string;
  evaluations: readonly AcceleratorMetricContractEvaluation[];
};

export type AcceleratorMetricContractEvaluation = {
  contractId: string;
  measuredValue: string | null;
  metricKey: string;
  status: "failed" | "not_evaluated" | "passed";
  threshold: string;
};

export async function writeSourceEventMetricSnapshot(args: {
  context: AcceleratorSourceEventTemporalRuntimeContext;
  db: SupabaseClient | null;
  input: AcceleratorSourceEventIngestionTemporalInput;
  now: () => string;
  projection: AcceleratorStateEngineProjectionActivityResult;
  snapshot: AcceleratorRuntimeSnapshotActivityResult;
}): Promise<AcceleratorMetricSnapshotActivityResult> {
  const evaluatedAt = args.now();
  const evaluations = (args.input.metricContracts ?? []).map((contract) => evaluateContract({
    contract,
    evaluatedAt,
    input: args.input,
    projection: args.projection,
    snapshot: args.snapshot,
  }));

  if (args.db && evaluations.length > 0) {
    for (const evaluation of evaluations) {
      const { error } = await args.db
        .from("solution_metric_contracts")
        .update({
          last_evaluated_at: evaluatedAt,
          last_evaluation_json: evaluation,
          last_status: evaluation.status,
          updated_at: evaluatedAt,
        })
        .eq("contract_id", evaluation.contractId)
        .eq("tenant_id", args.input.tenantId);
      if (error) throw new Error(`Failed to write metric snapshot: ${error.message}`);
    }
  }

  return {
    schema: "accelerator.temporal.metric_snapshot_activity_result",
    version: 1,
    evaluatedAt,
    evaluations,
  };
}

function evaluateContract(args: {
  contract: ClientPortalSolutionMetricContract;
  evaluatedAt: string;
  input: AcceleratorSourceEventIngestionTemporalInput;
  projection: AcceleratorStateEngineProjectionActivityResult;
  snapshot: AcceleratorRuntimeSnapshotActivityResult;
}): AcceleratorMetricContractEvaluation {
  const measured = measuredValue(args);
  return {
    contractId: args.contract.contractId,
    measuredValue: measured === null ? null : `${measured}`,
    metricKey: args.contract.metricKey,
    status: measured === null ? "not_evaluated" : evaluateNumeric(args.contract, measured),
    threshold: `${args.contract.operator} ${args.contract.threshold}`,
  };
}

function measuredValue(args: {
  contract: ClientPortalSolutionMetricContract;
  evaluatedAt: string;
  input: AcceleratorSourceEventIngestionTemporalInput;
  projection: AcceleratorStateEngineProjectionActivityResult;
  snapshot: AcceleratorRuntimeSnapshotActivityResult;
}) {
  if (args.contract.metricKey === "source_freshness" && args.input.occurredAt) {
    return minutesBetween(args.input.occurredAt, args.evaluatedAt);
  }
  if (args.contract.metricKey === "projection_freshness") {
    return minutesBetween(args.projection.freshnessAt, args.evaluatedAt);
  }
  if (args.contract.metricKey === "request_completion") {
    return args.snapshot.transitionCount > 0 ? 100 : null;
  }
  return null;
}

function evaluateNumeric(contract: ClientPortalSolutionMetricContract, measured: number) {
  const threshold = Number.parseFloat(contract.threshold);
  if (!Number.isFinite(threshold)) return "not_evaluated";
  return contract.operator === "lte"
    ? measured <= threshold ? "passed" : "failed"
    : measured >= threshold ? "passed" : "failed";
}

function minutesBetween(start: string, end: string) {
  const startMs = Date.parse(start);
  const endMs = Date.parse(end);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) return null;
  return Math.max(0, Math.round((endMs - startMs) / 60000));
}
