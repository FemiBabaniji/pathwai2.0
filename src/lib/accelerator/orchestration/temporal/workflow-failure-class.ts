export type AcceleratorTemporalFailureClass =
  | "none"
  | "authorization_failed"
  | "business_function_failed"
  | "context_load_failed"
  | "document_extraction_failed"
  | "document_ingestion_failed"
  | "member_intake_failure_reopen_failed"
  | "member_access_activation_failed"
  | "member_setup_queue_failed"
  | "metric_snapshot_failed"
  | "object_advance_failed"
  | "operator_review_required"
  | "portal_app_provisioning_failed"
  | "portal_archive_promotion_failed"
  | "portal_archive_verification_failed"
  | "portal_artifact_persistence_failed"
  | "portal_negation_audit_failed"
  | "portal_runtime_packaging_failed"
  | "portal_runtime_hierarchy_failed"
  | "portal_runtime_instantiation_failed"
  | "projection_claim_conflict"
  | "projection_materialization_failed"
  | "runtime_snapshot_read_failed"
  | "shared_widget_sync_queue_failed"
  | "source_event_ingestion_failed"
  | "source_event_ingest_failed"
  | "source_event_resolution_blocked"
  | "temporal_activity_failed";

export function classifyTemporalFailure(
  error: unknown,
  fallback: Exclude<AcceleratorTemporalFailureClass, "none">,
  workflowStep?: string | null,
): Exclude<AcceleratorTemporalFailureClass, "none"> {
  const message = error instanceof Error ? error.message : String(error ?? "");
  const normalized = message.toLowerCase();
  if (normalized.includes("operator review")) return "operator_review_required";
  if (normalized.includes("projection outbox claim missed")) return "projection_claim_conflict";
  if (normalized.includes("relationship") || normalized.includes("permission") || normalized.includes("auth")) {
    return "authorization_failed";
  }
  if (normalized.includes("source event") && normalized.includes("requires")) {
    return "source_event_resolution_blocked";
  }
  if (normalized.includes("activity task")) return "temporal_activity_failed";
  const stepClass = classifyWorkflowStep(workflowStep);
  if (stepClass) return stepClass;
  if (normalized.includes("portal app package") || normalized.includes("archive")) {
    return "portal_runtime_packaging_failed";
  }
  return fallback;
}

function classifyWorkflowStep(
  step?: string | null,
): Exclude<AcceleratorTemporalFailureClass, "none"> | null {
  if (step === "load_state_engine_runtime_context") return "context_load_failed";
  if (step === "load_resource_through_primitive_db_context") return "context_load_failed";
  if (step === "run_accelerator_primitive") return "document_ingestion_failed";
  if (step === "run_document_extraction") return "document_extraction_failed";
  if (step === "ingest_portal_source_event") return "source_event_ingest_failed";
  if (step === "advance_portal_object_state") return "object_advance_failed";
  if (step === "run_portal_business_functions") return "business_function_failed";
  if (step === "materialize_projection_outbox") return "projection_materialization_failed";
  if (step === "read_runtime_snapshot") return "runtime_snapshot_read_failed";
  if (step === "write_metric_snapshot") return "metric_snapshot_failed";
  if (step === "instantiate_portal_app_runtime") return "portal_runtime_instantiation_failed";
  if (step === "materialize_portal_app_hierarchy") return "portal_runtime_hierarchy_failed";
  if (step === "build_portal_app_package") return "portal_runtime_packaging_failed";
  if (step === "promote_portal_app_archive_to_object_store") return "portal_archive_promotion_failed";
  if (step === "verify_portal_app_archive_from_object_store") return "portal_archive_verification_failed";
  if (step === "persist_portal_app_artifact") return "portal_artifact_persistence_failed";
  if (step === "activate_portal_member_access") return "member_access_activation_failed";
  if (step === "queue_portal_member_setup") return "member_setup_queue_failed";
  if (step === "queue_shared_widget_sync") return "shared_widget_sync_queue_failed";
  if (step === "validate_portal_app_negation_audit") return "portal_negation_audit_failed";
  return null;
}
