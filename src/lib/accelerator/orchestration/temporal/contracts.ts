import { hashAcceleratorPrimitiveValue } from "../../primitives/stable-hash";
import type { PortalBlueprint, PortalBlueprintRelease } from "@/lib/accelerator/portal-builder";
import type { PortalFunctionBinding } from "@/lib/accelerator/portal-builder/function-bindings";
import type { PortalSourceMapping } from "@/lib/accelerator/portal-builder/source-mappings";
import type { AcceleratorConnectorBindingInput, PortalInstanceAccessPolicy } from "@/lib/accelerator/state-engine";
import type { AcceleratorSolutionSourceIntakePlan } from "@/lib/accelerator/solutions/source-intake-contracts";
import type { AcceleratorSourceEventIngestionTemporalActivityName } from "./source-event-workflow-contracts";

export const ACCELERATOR_TEMPORAL_TASK_QUEUE = "accelerator-primitives";
export const ACCELERATOR_DOCUMENT_INGESTION_TEMPORAL_WORKFLOW = "accelerator.workflow.document_ingestion";
export const ACCELERATOR_DOCUMENT_INGESTION_TEMPORAL_WORKER_WORKFLOW = "acceleratorWorkflowDocumentIngestion";
export const ACCELERATOR_DOCUMENT_EXTRACTION_TEMPORAL_WORKFLOW = "accelerator.workflow.document_extraction";
export const ACCELERATOR_DOCUMENT_EXTRACTION_TEMPORAL_WORKER_WORKFLOW = "acceleratorWorkflowDocumentExtraction";
export const ACCELERATOR_PORTAL_APP_PROVISIONING_TEMPORAL_WORKFLOW = "accelerator.workflow.portal_app_provisioning";
export const ACCELERATOR_PORTAL_APP_PROVISIONING_TEMPORAL_WORKER_WORKFLOW = "acceleratorWorkflowPortalAppProvisioning";
export const ACCELERATOR_MIPAD_PORTAL_OBJECT_TEMPORAL_WORKFLOW = "accelerator.workflow.mipad_portal_object";
export const ACCELERATOR_MIPAD_PORTAL_OBJECT_TEMPORAL_WORKER_WORKFLOW = "acceleratorWorkflowMipadPortalObject";

export const ACCELERATOR_TEMPORAL_DOCUMENT_INGESTION_SIGNALS = [
  "document_uploaded",
  "answer_edited",
  "portal_published",
  "reindex_requested",
] as const;

export const ACCELERATOR_TEMPORAL_DOCUMENT_INGESTION_QUERIES = [
  "current_orchestration_state",
  "projection_freshness",
] as const;

export const ACCELERATOR_TEMPORAL_DOCUMENT_INGESTION_TIMERS = [
  "freshness_deadline",
  "reindex_delay",
  "stale_projection_timeout",
  "retention_deadline",
] as const;

export type AcceleratorTemporalDocumentIngestionSignal =
  typeof ACCELERATOR_TEMPORAL_DOCUMENT_INGESTION_SIGNALS[number];

export type AcceleratorTemporalDocumentIngestionQuery =
  typeof ACCELERATOR_TEMPORAL_DOCUMENT_INGESTION_QUERIES[number];

export type AcceleratorTemporalDocumentIngestionTimer =
  typeof ACCELERATOR_TEMPORAL_DOCUMENT_INGESTION_TIMERS[number];

export type AcceleratorDocumentIngestionTemporalInput = {
  tenantId: string;
  portalId: string;
  sourceEventId: string;
  entityId: string;
  fileRef: string;
  processingFileRef?: string | null;
  label?: string | null;
  contentType?: string | null;
  contentHash?: string | null;
  documentAssetId?: string | null;
  managedObjectId?: string | null;
  memberId?: string | null;
  sourceDocumentId?: string | null;
  storagePath?: string | null;
  accessPolicySnapshot?: Record<string, unknown> | null;
  primitiveReleaseId: string;
  inputHash: string;
  actorId: string | null;
};

export type AcceleratorDocumentExtractionTemporalInput = {
  tenantId: string;
  portalId: string;
  managedObjectId: string;
  memberId: string | null;
  documentAssetId: string;
  extractionSchemaId: string;
  extractionRunId: string;
  schemaVersion: number;
  sourceEventId: string | null;
  inputHash: string;
  actorId: string | null;
};

export type AcceleratorTemporalActivityName =
  | "load_resource_through_primitive_db_context"
  | "run_accelerator_primitive"
  | "write_workflow_block_run"
  | "write_projection_status"
  | "schedule_next_step";

export type AcceleratorTemporalDocumentExtractionPlan = {
  workflowType: typeof ACCELERATOR_DOCUMENT_EXTRACTION_TEMPORAL_WORKFLOW;
  workerWorkflowType: typeof ACCELERATOR_DOCUMENT_EXTRACTION_TEMPORAL_WORKER_WORKFLOW;
  taskQueue: typeof ACCELERATOR_TEMPORAL_TASK_QUEUE;
  workflowId: string;
  input: AcceleratorDocumentExtractionTemporalInput;
  activities: readonly ("run_document_extraction" | "mark_document_extraction_failed")[];
  queries: readonly ("current_orchestration_state" | "extraction_result")[];
  timers: readonly ("extraction_deadline")[];
  failureRecordTargets: readonly string[];
};

export type AcceleratorTemporalDocumentIngestionPlan = {
  workflowType: typeof ACCELERATOR_DOCUMENT_INGESTION_TEMPORAL_WORKFLOW;
  workerWorkflowType: typeof ACCELERATOR_DOCUMENT_INGESTION_TEMPORAL_WORKER_WORKFLOW;
  taskQueue: typeof ACCELERATOR_TEMPORAL_TASK_QUEUE;
  workflowId: string;
  input: AcceleratorDocumentIngestionTemporalInput;
  activities: readonly AcceleratorTemporalActivityName[];
  signals: readonly AcceleratorTemporalDocumentIngestionSignal[];
  queries: readonly AcceleratorTemporalDocumentIngestionQuery[];
  timers: readonly AcceleratorTemporalDocumentIngestionTimer[];
  failureRecordTargets: readonly string[];
};

export type AcceleratorPortalAppProvisioningTemporalInput = {
  tenantId: string;
  tenantSlug: string;
  portalId: string;
  solutionId: string;
  solutionSlug: string;
  blueprint: PortalBlueprint;
  blueprintRelease: PortalBlueprintRelease;
  sourceMappings: readonly PortalSourceMapping[];
  functionBindings: readonly PortalFunctionBinding[];
  connectorBindings?: readonly AcceleratorConnectorBindingInput[];
  sourceIntakePlan?: AcceleratorSolutionSourceIntakePlan | null;
  accessPolicy?: PortalInstanceAccessPolicy | null;
  instantiatedAt?: string | null;
  actorId: string | null;
  inputHash: string;
  publishIntentEvidenceHash?: string | null;
  publishIntentId?: string | null;
};

export type AcceleratorPortalAppProvisioningTemporalPlan = {
  workflowType: typeof ACCELERATOR_PORTAL_APP_PROVISIONING_TEMPORAL_WORKFLOW;
  workerWorkflowType: typeof ACCELERATOR_PORTAL_APP_PROVISIONING_TEMPORAL_WORKER_WORKFLOW;
  taskQueue: typeof ACCELERATOR_TEMPORAL_TASK_QUEUE;
  workflowId: string;
  input: AcceleratorPortalAppProvisioningTemporalInput;
  activities: readonly (
    "instantiate_portal_app_runtime"
    | "materialize_portal_app_hierarchy"
    | "build_portal_app_package"
    | "promote_portal_app_archive_to_object_store"
    | "verify_portal_app_archive_from_object_store"
    | "persist_portal_app_artifact"
    | "activate_portal_member_access"
    | "queue_portal_member_setup"
    | "validate_portal_app_negation_audit"
    | "queue_shared_widget_sync"
    | "publish_portal_app_runtime"
  )[];
  queries: readonly (
    "current_orchestration_state"
    | "app_runtime_hierarchy"
    | "app_package"
    | "portal_app_archive_promotion"
    | "portal_app_archive_verification"
    | "portal_app_durable_outputs"
    | "production_negation_audit"
    | "shared_widget_sync"
  )[];
  timers: readonly ("shared_widget_sync_backoff" | "member_setup_timeout")[];
  failureRecordTargets: readonly string[];
};

export type AcceleratorMipadPortalObjectTemporalInput = {
  tenantId: string;
  tenantSlug: string;
  portalId: string;
  portalSlug: string;
  solutionId: string;
  solutionReleaseId: string;
  sourceEventId: string;
  objectId: string;
  honoreeId: string;
  actorId: string | null;
  inputHash: string;
};

export type AcceleratorMipadPortalObjectTemporalPlan = {
  workflowType: typeof ACCELERATOR_MIPAD_PORTAL_OBJECT_TEMPORAL_WORKFLOW;
  workerWorkflowType: typeof ACCELERATOR_MIPAD_PORTAL_OBJECT_TEMPORAL_WORKER_WORKFLOW;
  taskQueue: typeof ACCELERATOR_TEMPORAL_TASK_QUEUE;
  workflowId: string;
  input: AcceleratorMipadPortalObjectTemporalInput;
  activities: readonly AcceleratorSourceEventIngestionTemporalActivityName[];
  signals: readonly ("source_event_received" | "connector_credentials_rotated" | "release_published" | "replay_requested")[];
  queries: readonly (
    "current_orchestration_state"
    | "portal_object_hierarchy"
    | "mcp_projection_freshness"
  )[];
  timers: readonly ("connector_retry_backoff" | "projection_freshness_deadline" | "member_nudge_delay")[];
  hierarchyResourceScopes: readonly string[];
  failureRecordTargets: readonly string[];
};

export function buildAcceleratorTemporalWorkflowId(args: {
  workflowType: string;
  tenantId: string;
  portalId: string;
  sourceEventId: string;
  entityId: string;
}) {
  const identityHash = hashAcceleratorPrimitiveValue(args).slice(0, 24);
  return [
    args.workflowType,
    args.tenantId,
    args.portalId,
    args.sourceEventId,
    args.entityId,
    identityHash,
  ].map(sanitizeTemporalWorkflowIdPart).join(":");
}

export function buildAcceleratorDocumentIngestionTemporalPlan(
  input: AcceleratorDocumentIngestionTemporalInput,
): AcceleratorTemporalDocumentIngestionPlan {
  return {
    workflowType: ACCELERATOR_DOCUMENT_INGESTION_TEMPORAL_WORKFLOW,
    workerWorkflowType: ACCELERATOR_DOCUMENT_INGESTION_TEMPORAL_WORKER_WORKFLOW,
    taskQueue: ACCELERATOR_TEMPORAL_TASK_QUEUE,
    workflowId: buildAcceleratorTemporalWorkflowId({
      workflowType: ACCELERATOR_DOCUMENT_INGESTION_TEMPORAL_WORKFLOW,
      tenantId: input.tenantId,
      portalId: input.portalId,
      sourceEventId: input.sourceEventId,
      entityId: input.entityId,
    }),
    input,
    activities: [
      "load_resource_through_primitive_db_context",
      "run_accelerator_primitive",
      "write_workflow_block_run",
      "write_projection_status",
      "schedule_next_step",
    ],
    signals: ACCELERATOR_TEMPORAL_DOCUMENT_INGESTION_SIGNALS,
    queries: ACCELERATOR_TEMPORAL_DOCUMENT_INGESTION_QUERIES,
    timers: ACCELERATOR_TEMPORAL_DOCUMENT_INGESTION_TIMERS,
    failureRecordTargets: [
      "accelerator_primitive_runs",
      "accelerator_workflow_runs",
      "accelerator_workflow_block_runs",
      "accelerator_projection_statuses",
    ],
  };
}

export function buildAcceleratorDocumentExtractionTemporalPlan(
  input: AcceleratorDocumentExtractionTemporalInput,
): AcceleratorTemporalDocumentExtractionPlan {
  return {
    workflowType: ACCELERATOR_DOCUMENT_EXTRACTION_TEMPORAL_WORKFLOW,
    workerWorkflowType: ACCELERATOR_DOCUMENT_EXTRACTION_TEMPORAL_WORKER_WORKFLOW,
    taskQueue: ACCELERATOR_TEMPORAL_TASK_QUEUE,
    workflowId: buildAcceleratorTemporalWorkflowId({
      workflowType: ACCELERATOR_DOCUMENT_EXTRACTION_TEMPORAL_WORKFLOW,
      tenantId: input.tenantId,
      portalId: input.portalId,
      sourceEventId: input.extractionRunId,
      entityId: input.documentAssetId,
    }),
    input,
    activities: [
      "run_document_extraction",
      "mark_document_extraction_failed",
    ],
    queries: ["current_orchestration_state", "extraction_result"],
    timers: ["extraction_deadline"],
    failureRecordTargets: [
      "accelerator_document_extraction_runs",
      "accelerator_document_context_chunks",
      "accelerator_document_surface_bindings",
    ],
  };
}

export function buildAcceleratorPortalAppProvisioningTemporalPlan(
  input: AcceleratorPortalAppProvisioningTemporalInput,
): AcceleratorPortalAppProvisioningTemporalPlan {
  return {
    workflowType: ACCELERATOR_PORTAL_APP_PROVISIONING_TEMPORAL_WORKFLOW,
    workerWorkflowType: ACCELERATOR_PORTAL_APP_PROVISIONING_TEMPORAL_WORKER_WORKFLOW,
    taskQueue: ACCELERATOR_TEMPORAL_TASK_QUEUE,
    workflowId: buildAcceleratorTemporalWorkflowId({
      workflowType: ACCELERATOR_PORTAL_APP_PROVISIONING_TEMPORAL_WORKFLOW,
      tenantId: input.tenantId,
      portalId: input.portalId,
      sourceEventId: input.blueprintRelease.releaseId,
      entityId: buildPortalAppProvisioningEntityId(input),
    }),
    input,
    activities: [
      "instantiate_portal_app_runtime",
      "materialize_portal_app_hierarchy",
      "build_portal_app_package",
      "promote_portal_app_archive_to_object_store",
      "verify_portal_app_archive_from_object_store",
      "persist_portal_app_artifact",
      "activate_portal_member_access",
      "queue_portal_member_setup",
      "queue_shared_widget_sync",
      "validate_portal_app_negation_audit",
      "publish_portal_app_runtime",
    ],
    queries: [
      "current_orchestration_state",
      "app_runtime_hierarchy",
      "app_package",
      "portal_app_archive_promotion",
      "portal_app_archive_verification",
      "portal_app_durable_outputs",
      "production_negation_audit",
      "shared_widget_sync",
    ],
    timers: ["shared_widget_sync_backoff", "member_setup_timeout"],
    failureRecordTargets: [
      "accelerator_portal_instances",
      "accelerator_release_graph",
      "accelerator_runtime_state_transitions",
      "object_store.portal_app_archives",
      "accelerator_portal_app_artifacts",
      "accelerator_portal_member_access_jobs",
      "accelerator_shared_widget_sync_jobs",
      "accelerator_primitive_runs",
    ],
  };
}

function buildPortalAppProvisioningEntityId(input: AcceleratorPortalAppProvisioningTemporalInput) {
  return input.publishIntentEvidenceHash
    ? `${input.solutionId}:publish-intent:${input.publishIntentEvidenceHash.slice(0, 24)}`
    : input.solutionId;
}

export function buildAcceleratorMipadPortalObjectTemporalPlan(
  input: AcceleratorMipadPortalObjectTemporalInput,
): AcceleratorMipadPortalObjectTemporalPlan {
  return {
    workflowType: ACCELERATOR_MIPAD_PORTAL_OBJECT_TEMPORAL_WORKFLOW,
    workerWorkflowType: ACCELERATOR_MIPAD_PORTAL_OBJECT_TEMPORAL_WORKER_WORKFLOW,
    taskQueue: ACCELERATOR_TEMPORAL_TASK_QUEUE,
    workflowId: buildAcceleratorTemporalWorkflowId({
      workflowType: ACCELERATOR_MIPAD_PORTAL_OBJECT_TEMPORAL_WORKFLOW,
      tenantId: input.tenantId,
      portalId: input.portalId,
      sourceEventId: input.sourceEventId,
      entityId: input.objectId,
    }),
    input,
    activities: [
      "load_state_engine_runtime_context",
      "ingest_portal_source_event",
      "advance_portal_object_state",
      "run_portal_business_functions",
      "materialize_projection_outbox",
      "read_runtime_snapshot",
      "write_metric_snapshot",
    ],
    signals: [
      "source_event_received",
      "connector_credentials_rotated",
      "release_published",
      "replay_requested",
    ],
    queries: [
      "current_orchestration_state",
      "portal_object_hierarchy",
      "mcp_projection_freshness",
    ],
    timers: [
      "connector_retry_backoff",
      "projection_freshness_deadline",
      "member_nudge_delay",
    ],
    hierarchyResourceScopes: [
      `tenant:${input.tenantId}`,
      `portal:${input.portalId}`,
      `portal_object:${input.objectId}`,
      `honoree:${input.honoreeId}`,
    ],
    failureRecordTargets: [
      "accelerator_source_events",
      "accelerator_portal_objects",
      "accelerator_primitive_runs",
      "accelerator_workflow_runs",
      "accelerator_workflow_block_runs",
      "accelerator_object_projections",
      "accelerator_projection_statuses",
    ],
  };
}

export function buildAcceleratorTemporalActivityIdempotencyKeys(
  plan: Pick<AcceleratorTemporalDocumentIngestionPlan, "workflowId" | "input">,
) {
  const base = `${plan.workflowId}:${plan.input.inputHash}`;
  return {
    blockTokens: `${base}:block_tokens`,
    documentChunks: `${base}:document_chunks`,
    vectorRows: `${base}:vector_rows`,
  };
}

export function assertAcceleratorTemporalRetryIdentity(args: {
  previous: Pick<AcceleratorTemporalDocumentIngestionPlan, "workflowId" | "input">;
  next: Pick<AcceleratorTemporalDocumentIngestionPlan, "workflowId" | "input">;
}) {
  if (args.previous.workflowId !== args.next.workflowId) {
    return { allowed: false as const, reason: "workflow_id_mismatch" };
  }

  if (args.previous.input.inputHash !== args.next.input.inputHash) {
    return { allowed: false as const, reason: "input_hash_mismatch" };
  }

  return { allowed: true as const, reason: null };
}

function sanitizeTemporalWorkflowIdPart(value: string) {
  return value.trim().replace(/[^a-zA-Z0-9_.:-]+/g, "_").slice(0, 96);
}
