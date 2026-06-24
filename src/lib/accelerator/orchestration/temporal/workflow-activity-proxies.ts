import { proxyActivities } from "@temporalio/workflow";
import type { AcceleratorTemporalActivities } from "./activities";
import { retryPolicyForActivity } from "./activity-retry-policies";

type ActivityNames = keyof AcceleratorTemporalActivities;
type ActivityGroup<T extends ActivityNames> = Pick<AcceleratorTemporalActivities, T>;

function activityProxy<T extends ActivityNames>(activityName: T) {
  return proxyActivities<ActivityGroup<T>>({
    startToCloseTimeout: "5 minutes",
    heartbeatTimeout: "30 seconds",
    retry: retryPolicyForActivity(activityName),
  });
}

const loadResourceContext = activityProxy("load_resource_through_primitive_db_context");
const loadStateEngineContext = activityProxy("load_state_engine_runtime_context");
export const contextActivities = {
  load_resource_through_primitive_db_context: loadResourceContext.load_resource_through_primitive_db_context,
  load_state_engine_runtime_context: loadStateEngineContext.load_state_engine_runtime_context,
} satisfies Pick<AcceleratorTemporalActivities,
  "load_resource_through_primitive_db_context" | "load_state_engine_runtime_context"
>;

const runPrimitive = activityProxy("run_accelerator_primitive");
const runDocumentExtraction = activityProxy("run_document_extraction");
const ingestSourceEvent = activityProxy("ingest_portal_source_event");
const advanceObjectState = activityProxy("advance_portal_object_state");
const runBusinessFunctions = activityProxy("run_portal_business_functions");
const instantiatePortalApp = activityProxy("instantiate_portal_app_runtime");
const materializeAppHierarchy = activityProxy("materialize_portal_app_hierarchy");
const buildAppPackage = activityProxy("build_portal_app_package");
const validateNegationAudit = activityProxy("validate_portal_app_negation_audit");
export const computeActivities = {
  run_accelerator_primitive: runPrimitive.run_accelerator_primitive,
  run_document_extraction: runDocumentExtraction.run_document_extraction,
  ingest_portal_source_event: ingestSourceEvent.ingest_portal_source_event,
  advance_portal_object_state: advanceObjectState.advance_portal_object_state,
  run_portal_business_functions: runBusinessFunctions.run_portal_business_functions,
  instantiate_portal_app_runtime: instantiatePortalApp.instantiate_portal_app_runtime,
  materialize_portal_app_hierarchy: materializeAppHierarchy.materialize_portal_app_hierarchy,
  build_portal_app_package: buildAppPackage.build_portal_app_package,
  validate_portal_app_negation_audit: validateNegationAudit.validate_portal_app_negation_audit,
} satisfies Pick<AcceleratorTemporalActivities,
  "run_accelerator_primitive"
  | "run_document_extraction"
  | "ingest_portal_source_event"
  | "advance_portal_object_state"
  | "run_portal_business_functions"
  | "instantiate_portal_app_runtime"
  | "materialize_portal_app_hierarchy"
  | "build_portal_app_package"
  | "validate_portal_app_negation_audit"
>;

const writeWorkflowBlockRun = activityProxy("write_workflow_block_run");
const writeProjectionStatus = activityProxy("write_projection_status");
const scheduleNextStep = activityProxy("schedule_next_step");
const markDocumentIngestionFailed = activityProxy("mark_document_ingestion_failed");
const markDocumentExtractionFailed = activityProxy("mark_document_extraction_failed");
const materializeProjectionOutbox = activityProxy("materialize_projection_outbox");
const readRuntimeSnapshot = activityProxy("read_runtime_snapshot");
const writeMetricSnapshot = activityProxy("write_metric_snapshot");
const markMemberIntakeFailed = activityProxy("mark_member_intake_workflow_failed");
const persistPortalArtifact = activityProxy("persist_portal_app_artifact");
const activateMemberAccess = activityProxy("activate_portal_member_access");
const queueMemberSetup = activityProxy("queue_portal_member_setup");
const queueSharedWidgetSync = activityProxy("queue_shared_widget_sync");
const publishPortalRuntime = activityProxy("publish_portal_app_runtime");
export const projectionActivities = {
  write_workflow_block_run: writeWorkflowBlockRun.write_workflow_block_run,
  write_projection_status: writeProjectionStatus.write_projection_status,
  schedule_next_step: scheduleNextStep.schedule_next_step,
  mark_document_ingestion_failed: markDocumentIngestionFailed.mark_document_ingestion_failed,
  mark_document_extraction_failed: markDocumentExtractionFailed.mark_document_extraction_failed,
  materialize_projection_outbox: materializeProjectionOutbox.materialize_projection_outbox,
  read_runtime_snapshot: readRuntimeSnapshot.read_runtime_snapshot,
  write_metric_snapshot: writeMetricSnapshot.write_metric_snapshot,
  mark_member_intake_workflow_failed: markMemberIntakeFailed.mark_member_intake_workflow_failed,
  persist_portal_app_artifact: persistPortalArtifact.persist_portal_app_artifact,
  activate_portal_member_access: activateMemberAccess.activate_portal_member_access,
  queue_portal_member_setup: queueMemberSetup.queue_portal_member_setup,
  queue_shared_widget_sync: queueSharedWidgetSync.queue_shared_widget_sync,
  publish_portal_app_runtime: publishPortalRuntime.publish_portal_app_runtime,
} satisfies Pick<AcceleratorTemporalActivities,
  "write_workflow_block_run"
  | "write_projection_status"
  | "schedule_next_step"
  | "mark_document_ingestion_failed"
  | "mark_document_extraction_failed"
  | "materialize_projection_outbox"
  | "read_runtime_snapshot"
  | "write_metric_snapshot"
  | "mark_member_intake_workflow_failed"
  | "persist_portal_app_artifact"
  | "activate_portal_member_access"
  | "queue_portal_member_setup"
  | "queue_shared_widget_sync"
  | "publish_portal_app_runtime"
>;

const promoteArchive = activityProxy("promote_portal_app_archive_to_object_store");
const verifyArchive = activityProxy("verify_portal_app_archive_from_object_store");
export const artifactActivities = {
  promote_portal_app_archive_to_object_store: promoteArchive.promote_portal_app_archive_to_object_store,
  verify_portal_app_archive_from_object_store: verifyArchive.verify_portal_app_archive_from_object_store,
} satisfies Pick<AcceleratorTemporalActivities,
  "promote_portal_app_archive_to_object_store"
  | "verify_portal_app_archive_from_object_store"
>;
