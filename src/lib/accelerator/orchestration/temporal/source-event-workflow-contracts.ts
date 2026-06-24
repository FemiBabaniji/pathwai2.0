import type {
  AcceleratorExternalAuthorityRef,
  AcceleratorPortalObjectClass,
  AcceleratorSourcePayloadStoragePolicy,
  AcceleratorSourceKind,
} from "@/lib/accelerator/object-system";
import type { AcceleratorProjectionTargetKind } from "@/lib/accelerator/state-engine";
import type { ClientPortalSolutionMetricContract } from "@/lib/accelerator/solutions/metric-contracts";
import { hashAcceleratorPrimitiveValue } from "../../primitives/stable-hash";
import {
  ACCELERATOR_TEMPORAL_TASK_QUEUE,
  buildAcceleratorTemporalWorkflowId,
} from "./contracts";

export const ACCELERATOR_SOURCE_EVENT_INGESTION_TEMPORAL_WORKFLOW =
  "accelerator.workflow.source_event_ingestion";
export const ACCELERATOR_SOURCE_EVENT_INGESTION_TEMPORAL_WORKER_WORKFLOW =
  "acceleratorWorkflowSourceEventIngestion";

export type AcceleratorSourceEventIngestionTemporalInput = {
  tenantId: string;
  portalId: string | null;
  dataPlaneId?: string | null;
  runtimeScopeId?: string | null;
  projectionTargetId?: string | null;
  projectionTargetKind?: AcceleratorProjectionTargetKind | null;
  releaseId: string;
  blueprintId?: string;
  blueprintReleaseId?: string | null;
  contractLanguageManifestHash?: string;
  sourceKind: AcceleratorSourceKind;
  objectClass: AcceleratorPortalObjectClass;
  externalId: string | null;
  externalAuthorityRef?: AcceleratorExternalAuthorityRef | null;
  rawPayloadRef: string | null;
  customerRawPayloadRef?: string | null;
  payloadStoragePolicy?: AcceleratorSourcePayloadStoragePolicy | null;
  redactedPayloadPreview?: Record<string, unknown> | null;
  normalizedPayload: Record<string, unknown>;
  sourceIntake?: AcceleratorMemberIntakeSourceEventMetadata | null;
  businessFunctionIds: readonly string[];
  metricContracts?: readonly ClientPortalSolutionMetricContract[];
  inputHash: string;
  actorId: string | null;
  occurredAt?: string | null;
};

export type AcceleratorMemberIntakeSourceEventMetadata = {
  actor: "registered_member";
  blockStringHash: string;
  contractId: string;
  intakeRequestId: string;
  intakeSubmissionId: string;
  memberEmail: string | null;
  memberUserId: string;
  questionnaireId: string;
  requestBlockId: string;
  sourceIntakePlanId: string;
  sourceMappingId: string;
  submittedAt: string;
  submissionId: string;
  widgetRequirements: readonly AcceleratorMemberIntakeWidgetProjectionRequirement[];
};

export type AcceleratorMemberIntakeWidgetProjectionRequirement = {
  blockId: string;
  instanceId: string;
  mappingId: string;
  projectionPrimitiveId: string;
  sourceKind: string;
  widgetId: string;
};

export type AcceleratorSourceEventIngestionTemporalActivityName =
  | "load_state_engine_runtime_context"
  | "ingest_portal_source_event"
  | "advance_portal_object_state"
  | "run_portal_business_functions"
  | "materialize_projection_outbox"
  | "read_runtime_snapshot"
  | "write_metric_snapshot"
  | "mark_member_intake_workflow_failed";

export type AcceleratorSourceEventIngestionTemporalPlan = {
  workflowType: typeof ACCELERATOR_SOURCE_EVENT_INGESTION_TEMPORAL_WORKFLOW;
  workerWorkflowType: typeof ACCELERATOR_SOURCE_EVENT_INGESTION_TEMPORAL_WORKER_WORKFLOW;
  taskQueue: typeof ACCELERATOR_TEMPORAL_TASK_QUEUE;
  workflowId: string;
  input: AcceleratorSourceEventIngestionTemporalInput;
  activities: readonly AcceleratorSourceEventIngestionTemporalActivityName[];
  signals: readonly ("source_event_received" | "connector_credentials_rotated" | "release_published" | "replay_requested")[];
  queries: readonly ("current_orchestration_state" | "projection_freshness")[];
  timers: readonly ("connector_retry_backoff" | "projection_freshness_deadline")[];
  failureRecordTargets: readonly string[];
};

export function buildAcceleratorSourceEventIngestionTemporalPlan(
  input: AcceleratorSourceEventIngestionTemporalInput,
): AcceleratorSourceEventIngestionTemporalPlan {
  return {
    workflowType: ACCELERATOR_SOURCE_EVENT_INGESTION_TEMPORAL_WORKFLOW,
    workerWorkflowType: ACCELERATOR_SOURCE_EVENT_INGESTION_TEMPORAL_WORKER_WORKFLOW,
    taskQueue: ACCELERATOR_TEMPORAL_TASK_QUEUE,
    workflowId: buildAcceleratorTemporalWorkflowId({
      workflowType: ACCELERATOR_SOURCE_EVENT_INGESTION_TEMPORAL_WORKFLOW,
      tenantId: input.tenantId,
      portalId: runtimeWorkflowScopeId(input),
      sourceEventId: sourceEventIdentity(input),
      entityId: input.objectClass,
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
      "mark_member_intake_workflow_failed",
    ],
    signals: [
      "source_event_received",
      "connector_credentials_rotated",
      "release_published",
      "replay_requested",
    ],
    queries: ["current_orchestration_state", "projection_freshness"],
    timers: ["connector_retry_backoff", "projection_freshness_deadline"],
    failureRecordTargets: [
      "accelerator_source_events",
      "accelerator_portal_objects",
      "accelerator_portal_object_events",
      "accelerator_primitive_runs",
      "accelerator_runtime_state_transitions",
      "accelerator_projection_outbox",
      "accelerator_object_projections",
      "solution_metric_contracts",
    ],
  };
}

function sourceEventIdentity(input: AcceleratorSourceEventIngestionTemporalInput) {
  const semanticIdentity = input.externalId ?? "payload";
  return `source-event:${semanticIdentity}:${hashAcceleratorPrimitiveValue({
    tenantId: input.tenantId,
    portalId: input.portalId,
    dataPlaneId: input.dataPlaneId ?? null,
    runtimeScopeId: input.runtimeScopeId ?? null,
    releaseId: input.releaseId,
    sourceKind: input.sourceKind,
    sourceIntake: input.sourceIntake ?? null,
    normalizedPayload: input.normalizedPayload,
    inputHash: input.inputHash,
    semanticIdentity,
  }).slice(0, 24)}`;
}

function runtimeWorkflowScopeId(input: AcceleratorSourceEventIngestionTemporalInput) {
  return input.portalId ?? input.runtimeScopeId ?? input.dataPlaneId ?? "portal-null";
}
