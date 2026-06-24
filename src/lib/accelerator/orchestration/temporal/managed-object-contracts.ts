import type { ManagedObjectState } from "@/lib/accelerator/managed-objects";
import { hashAcceleratorPrimitiveValue } from "../../primitives/stable-hash";
import {
  ACCELERATOR_TEMPORAL_TASK_QUEUE,
  buildAcceleratorTemporalWorkflowId,
} from "./contracts";

export const ACCELERATOR_MANAGED_OBJECT_LIFECYCLE_TEMPORAL_WORKFLOW = "accelerator.workflow.managed_object_lifecycle";
export const ACCELERATOR_MANAGED_OBJECT_LIFECYCLE_TEMPORAL_WORKER_WORKFLOW = "acceleratorWorkflowManagedObjectLifecycle";

export type AcceleratorManagedObjectLifecycleTemporalInput = {
  tenantId: string;
  managedObjectId: string;
  archetypeId: string;
  requestedAction: string;
  targetState: ManagedObjectState;
  actorId: string | null;
  inputHash: string;
  temporalWorkflowId?: string | null;
};

export type AcceleratorManagedObjectLifecycleTemporalPlan = {
  workflowType: typeof ACCELERATOR_MANAGED_OBJECT_LIFECYCLE_TEMPORAL_WORKFLOW;
  workerWorkflowType: typeof ACCELERATOR_MANAGED_OBJECT_LIFECYCLE_TEMPORAL_WORKER_WORKFLOW;
  taskQueue: typeof ACCELERATOR_TEMPORAL_TASK_QUEUE;
  workflowId: string;
  input: AcceleratorManagedObjectLifecycleTemporalInput;
  activities: readonly (
    | "load_managed_object_runtime_context"
    | "derive_managed_object_action_decision"
    | "claim_managed_object_action"
    | "record_managed_object_run"
    | "advance_managed_object_state"
    | "record_managed_object_receipt"
    | "complete_managed_object_run"
    | "fail_managed_object_run"
  )[];
  signals: readonly ("managed_object_source_event_received" | "operator_review_completed" | "replay_requested")[];
  queries: readonly ("current_orchestration_state" | "managed_object_runtime_context")[];
  failureRecordTargets: readonly string[];
};

export type AcceleratorManagedObjectLifecycleWorkflowResult = {
  schema: "accelerator.temporal.managed_object_lifecycle_workflow_result";
  version: 1;
  status: "completed";
  workflowType: typeof ACCELERATOR_MANAGED_OBJECT_LIFECYCLE_TEMPORAL_WORKFLOW;
  managedObjectId: string;
  fromState: ManagedObjectState;
  toState: ManagedObjectState;
  action: string;
  transitionId: string;
  receiptId: string;
};

export function buildAcceleratorManagedObjectLifecycleTemporalPlan(
  input: AcceleratorManagedObjectLifecycleTemporalInput,
): AcceleratorManagedObjectLifecycleTemporalPlan {
  const workflowId = buildAcceleratorTemporalWorkflowId({
    workflowType: ACCELERATOR_MANAGED_OBJECT_LIFECYCLE_TEMPORAL_WORKFLOW,
    tenantId: input.tenantId,
    portalId: "managed-object-runtime",
    sourceEventId: input.requestedAction,
    entityId: `${input.managedObjectId}:${hashAcceleratorPrimitiveValue(input).slice(0, 12)}`,
  });
  return {
    workflowType: ACCELERATOR_MANAGED_OBJECT_LIFECYCLE_TEMPORAL_WORKFLOW,
    workerWorkflowType: ACCELERATOR_MANAGED_OBJECT_LIFECYCLE_TEMPORAL_WORKER_WORKFLOW,
    taskQueue: ACCELERATOR_TEMPORAL_TASK_QUEUE,
    workflowId,
    input: {
      ...input,
      temporalWorkflowId: input.temporalWorkflowId ?? workflowId,
    },
    activities: [
      "load_managed_object_runtime_context",
      "derive_managed_object_action_decision",
      "claim_managed_object_action",
      "record_managed_object_run",
      "advance_managed_object_state",
      "record_managed_object_receipt",
      "complete_managed_object_run",
      "fail_managed_object_run",
    ],
    signals: ["managed_object_source_event_received", "operator_review_completed", "replay_requested"],
    queries: ["current_orchestration_state", "managed_object_runtime_context"],
    failureRecordTargets: [
      "accelerator_managed_objects",
      "accelerator_managed_object_state_transitions",
      "accelerator_managed_object_receipts",
    ],
  };
}
