import type { SupabaseClient } from "@supabase/supabase-js";
import { readSupabaseErrorMessage } from "./utils";
import type { ClientPortalSolutionDraft } from "./types";

export async function upsertClientPortalSolutionMetricContracts(args: {
  db: SupabaseClient;
  draft: ClientPortalSolutionDraft;
  updatedAt: string;
}) {
  if (args.draft.metricContracts.length === 0) return;

  const { error } = await args.db.from("solution_metric_contracts").upsert(
    args.draft.metricContracts.map((contract) => ({
      activity_name: contract.activityName,
      contract_id: contract.contractId,
      contract_json: contract,
      description: contract.description,
      evaluated_by: contract.evaluatedBy,
      metric_key: contract.metricKey,
      operator: contract.operator,
      portal_id: args.draft.portalId,
      primitive: contract.primitive,
      record_state: contract.recordState,
      release_id: args.draft.blueprintRelease?.releaseId ?? null,
      required_for_publish: contract.requiredForPublish,
      solution_design_session_id: args.draft.solutionDesignSessionId,
      solution_id: args.draft.solutionId,
      solution_slug: args.draft.solutionSlug,
      temporal_workflow: contract.temporalWorkflow,
      tenant_id: args.draft.tenantId,
      threshold: contract.threshold,
      title: contract.title,
      updated_at: args.updatedAt,
      writes_to: contract.writesTo,
    })),
    { onConflict: "contract_id" },
  );

  if (error) {
    throw new Error(`Failed to persist solution metric contracts: ${readSupabaseErrorMessage(error)}`);
  }
}
