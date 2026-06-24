import type { RetryPolicy } from "@temporalio/common";
import type { AcceleratorTemporalActivities } from "./activities";

type ActivityName = keyof AcceleratorTemporalActivities;

export type AcceleratorActivityRetryPolicy = RetryPolicy & {
  maximumAttempts: number;
  initialInterval: string;
  maximumInterval: string;
};

const CONTRACT_NON_RETRYABLE = [
  "AuthorizationFailed",
  "OperatorReviewRequired",
  "StaleContract",
  "ValidationFailed",
];

export const ACCELERATOR_ACTIVITY_RETRY_POLICIES = {
  load_resource_through_primitive_db_context: retry(2, "1 second", "5 seconds", CONTRACT_NON_RETRYABLE),
  load_state_engine_runtime_context: retry(2, "1 second", "5 seconds", CONTRACT_NON_RETRYABLE),
  run_accelerator_primitive: retry(3, "2 seconds", "30 seconds", CONTRACT_NON_RETRYABLE),
  run_document_extraction: retry(3, "2 seconds", "30 seconds", CONTRACT_NON_RETRYABLE),
  write_workflow_block_run: retry(5, "2 seconds", "1 minute"),
  write_projection_status: retry(5, "2 seconds", "1 minute"),
  mark_document_ingestion_failed: retry(3, "2 seconds", "30 seconds", CONTRACT_NON_RETRYABLE),
  mark_document_extraction_failed: retry(3, "2 seconds", "30 seconds", CONTRACT_NON_RETRYABLE),
  schedule_next_step: retry(2, "1 second", "10 seconds", CONTRACT_NON_RETRYABLE),
  ingest_portal_source_event: retry(4, "2 seconds", "45 seconds", CONTRACT_NON_RETRYABLE),
  advance_portal_object_state: retry(4, "2 seconds", "45 seconds", CONTRACT_NON_RETRYABLE),
  run_portal_business_functions: retry(3, "3 seconds", "1 minute", CONTRACT_NON_RETRYABLE),
  materialize_projection_outbox: retry(6, "3 seconds", "45 seconds"),
  read_runtime_snapshot: retry(2, "1 second", "10 seconds"),
  write_metric_snapshot: retry(4, "2 seconds", "45 seconds"),
  mark_member_intake_workflow_failed: retry(3, "2 seconds", "30 seconds", CONTRACT_NON_RETRYABLE),
  instantiate_portal_app_runtime: retry(3, "2 seconds", "45 seconds", CONTRACT_NON_RETRYABLE),
  materialize_portal_app_hierarchy: retry(2, "1 second", "15 seconds", CONTRACT_NON_RETRYABLE),
  build_portal_app_package: retry(2, "1 second", "20 seconds", CONTRACT_NON_RETRYABLE),
  promote_portal_app_archive_to_object_store: retry(6, "5 seconds", "2 minutes"),
  verify_portal_app_archive_from_object_store: retry(4, "2 seconds", "45 seconds", CONTRACT_NON_RETRYABLE),
  persist_portal_app_artifact: retry(5, "2 seconds", "1 minute"),
  activate_portal_member_access: retry(4, "2 seconds", "45 seconds", ["AuthorizationFailed", "ValidationFailed"]),
  queue_portal_member_setup: retry(5, "2 seconds", "1 minute"),
  queue_shared_widget_sync: retry(4, "2 seconds", "45 seconds"),
  publish_portal_app_runtime: retry(5, "2 seconds", "1 minute", CONTRACT_NON_RETRYABLE),
  validate_portal_app_negation_audit: retry(2, "1 second", "20 seconds", CONTRACT_NON_RETRYABLE),
  execute_primitive_function_from_registry: retry(2, "2 seconds", "30 seconds", CONTRACT_NON_RETRYABLE),
  load_managed_object_runtime_context: retry(2, "1 second", "10 seconds", CONTRACT_NON_RETRYABLE),
  derive_managed_object_action_decision: retry(2, "1 second", "10 seconds", CONTRACT_NON_RETRYABLE),
  claim_managed_object_action: retry(3, "1 second", "15 seconds", CONTRACT_NON_RETRYABLE),
  record_managed_object_run: retry(5, "2 seconds", "1 minute"),
  advance_managed_object_state: retry(4, "2 seconds", "45 seconds", CONTRACT_NON_RETRYABLE),
  record_managed_object_receipt: retry(5, "2 seconds", "1 minute"),
  complete_managed_object_run: retry(5, "2 seconds", "1 minute"),
  fail_managed_object_run: retry(3, "2 seconds", "30 seconds", CONTRACT_NON_RETRYABLE),
  load_runtime_proposal_execution_context: retry(2, "1 second", "10 seconds", CONTRACT_NON_RETRYABLE),
  emit_runtime_proposal_execution: retry(5, "2 seconds", "1 minute"),
} satisfies Record<ActivityName, AcceleratorActivityRetryPolicy>;

export function retryPolicyForActivity<T extends ActivityName>(activityName: T) {
  return ACCELERATOR_ACTIVITY_RETRY_POLICIES[activityName];
}

function retry(
  maximumAttempts: number,
  initialInterval: string,
  maximumInterval: string,
  nonRetryableErrorTypes?: readonly string[],
): AcceleratorActivityRetryPolicy {
  return {
    maximumAttempts,
    initialInterval,
    maximumInterval,
    ...(nonRetryableErrorTypes ? { nonRetryableErrorTypes: [...nonRetryableErrorTypes] } : {}),
  };
}
