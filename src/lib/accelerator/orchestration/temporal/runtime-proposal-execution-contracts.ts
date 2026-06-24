import { hashAcceleratorPrimitiveValue } from "../../primitives/stable-hash";
import {
  ACCELERATOR_TEMPORAL_TASK_QUEUE,
  buildAcceleratorTemporalWorkflowId,
} from "./contracts";

export const ACCELERATOR_RUNTIME_PROPOSAL_EXECUTION_TEMPORAL_WORKFLOW = "accelerator.workflow.runtime_proposal_execution";
export const ACCELERATOR_RUNTIME_PROPOSAL_EXECUTION_TEMPORAL_WORKER_WORKFLOW = "acceleratorWorkflowRuntimeProposalExecution";

export type AcceleratorRuntimeProposalExecutionTemporalInput = {
  tenantId: string;
  proposalId: string;
  actorId: string | null;
  inputHash: string;
  temporalWorkflowId?: string | null;
};

export type AcceleratorRuntimeProposalExecutionKind =
  | "deliverable"
  | "questionnaire"
  | "portal_update"
  | "writeback";

export type AcceleratorRuntimeProposalExecutionWorkflowResult = {
  schema: "accelerator.temporal.runtime_proposal_execution_workflow_result";
  version: 1;
  status: "completed";
  workflowType: typeof ACCELERATOR_RUNTIME_PROPOSAL_EXECUTION_TEMPORAL_WORKFLOW;
  proposalId: string;
  executionId: string;
  executionKind: AcceleratorRuntimeProposalExecutionKind;
  receiptId: string;
};

export type AcceleratorRuntimeProposalExecutionTemporalPlan = {
  workflowType: typeof ACCELERATOR_RUNTIME_PROPOSAL_EXECUTION_TEMPORAL_WORKFLOW;
  workerWorkflowType: typeof ACCELERATOR_RUNTIME_PROPOSAL_EXECUTION_TEMPORAL_WORKER_WORKFLOW;
  taskQueue: typeof ACCELERATOR_TEMPORAL_TASK_QUEUE;
  workflowId: string;
  input: AcceleratorRuntimeProposalExecutionTemporalInput;
  activities: readonly (
    | "load_runtime_proposal_execution_context"
    | "emit_runtime_proposal_execution"
  )[];
  failureRecordTargets: readonly string[];
};

export function buildAcceleratorRuntimeProposalExecutionTemporalPlan(
  input: AcceleratorRuntimeProposalExecutionTemporalInput,
): AcceleratorRuntimeProposalExecutionTemporalPlan {
  const workflowId = buildAcceleratorTemporalWorkflowId({
    workflowType: ACCELERATOR_RUNTIME_PROPOSAL_EXECUTION_TEMPORAL_WORKFLOW,
    tenantId: input.tenantId,
    portalId: "managed-object-runtime",
    sourceEventId: "runtime-proposal-execution",
    entityId: `${input.proposalId}:${hashAcceleratorPrimitiveValue(input).slice(0, 12)}`,
  });
  return {
    workflowType: ACCELERATOR_RUNTIME_PROPOSAL_EXECUTION_TEMPORAL_WORKFLOW,
    workerWorkflowType: ACCELERATOR_RUNTIME_PROPOSAL_EXECUTION_TEMPORAL_WORKER_WORKFLOW,
    taskQueue: ACCELERATOR_TEMPORAL_TASK_QUEUE,
    workflowId,
    input: {
      ...input,
      temporalWorkflowId: input.temporalWorkflowId ?? workflowId,
    },
    activities: [
      "load_runtime_proposal_execution_context",
      "emit_runtime_proposal_execution",
    ],
    failureRecordTargets: [
      "accelerator_managed_object_runtime_proposals",
      "accelerator_managed_object_runtime_executions",
      "accelerator_managed_object_receipts",
    ],
  };
}
