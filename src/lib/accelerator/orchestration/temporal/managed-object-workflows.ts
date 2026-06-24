import { defineQuery, defineSignal, proxyActivities, setHandler, upsertSearchAttributes } from "@temporalio/workflow";
import type {
  AcceleratorManagedObjectRunRecord,
  AcceleratorManagedObjectRuntimeContext,
  createAcceleratorManagedObjectTemporalActivities,
} from "./managed-object-activities";
import type { AcceleratorManagedObjectLifecycleTemporalInput } from "./managed-object-contracts";
import type {
  AcceleratorRuntimeProposalExecutionContext,
  createAcceleratorRuntimeProposalExecutionTemporalActivities,
} from "./runtime-proposal-execution-activities";
import type { AcceleratorRuntimeProposalExecutionTemporalInput } from "./runtime-proposal-execution-contracts";

type ManagedObjectWorkflowState = {
  workflowType: string;
  status: "started" | "running" | "completed" | "failed";
  currentStep: string;
  signals: readonly string[];
  primitiveRunId: string | null;
  projectionFreshnessAt: string | null;
};

const sourceEventReceivedSignal = defineSignal<[Record<string, unknown> | undefined]>("managed_object_source_event_received");
const operatorReviewCompletedSignal = defineSignal<[Record<string, unknown> | undefined]>("operator_review_completed");
const replayRequestedSignal = defineSignal<[Record<string, unknown> | undefined]>("replay_requested");
const currentStateQuery = defineQuery<ManagedObjectWorkflowState>("current_orchestration_state");
const runtimeContextQuery = defineQuery<AcceleratorManagedObjectRuntimeContext | null>("managed_object_runtime_context");

const activities = proxyActivities<ReturnType<typeof createAcceleratorManagedObjectTemporalActivities>>({
  startToCloseTimeout: "5 minutes",
  heartbeatTimeout: "30 seconds",
});

const runtimeProposalExecutionActivities = proxyActivities<ReturnType<typeof createAcceleratorRuntimeProposalExecutionTemporalActivities>>({
  startToCloseTimeout: "5 minutes",
  heartbeatTimeout: "30 seconds",
});

export async function acceleratorWorkflowManagedObjectLifecycle(
  input: AcceleratorManagedObjectLifecycleTemporalInput,
) {
  const state: ManagedObjectWorkflowState = {
    workflowType: "accelerator.workflow.managed_object_lifecycle",
    status: "started",
    currentStep: "load_managed_object_runtime_context",
    signals: [],
    primitiveRunId: null,
    projectionFreshnessAt: null,
  };
  let context: AcceleratorManagedObjectRuntimeContext | null = null;
  let run: AcceleratorManagedObjectRunRecord | null = null;

  setHandler(sourceEventReceivedSignal, () => {
    state.signals = [...state.signals, "managed_object_source_event_received"];
  });
  setHandler(operatorReviewCompletedSignal, () => {
    state.signals = [...state.signals, "operator_review_completed"];
  });
  setHandler(replayRequestedSignal, () => {
    state.signals = [...state.signals, "replay_requested"];
  });
  setHandler(currentStateQuery, () => state);
  setHandler(runtimeContextQuery, () => context);

  try {
    state.status = "running";
    context = await activities.load_managed_object_runtime_context(input);
    upsertSearchAttributes({ objectId: [input.managedObjectId], failureClass: ["none"] });
    state.currentStep = "derive_managed_object_action_decision";
    const decision = await activities.derive_managed_object_action_decision(context);
    state.currentStep = "claim_managed_object_action";
    const claim = await activities.claim_managed_object_action(context, decision);
    state.currentStep = "record_managed_object_run";
    run = await activities.record_managed_object_run(context, claim);
    state.primitiveRunId = run.primitiveRunId;
    state.currentStep = "advance_managed_object_state";
    const transition = await activities.advance_managed_object_state(context, claim, run);
    state.currentStep = "record_managed_object_receipt";
    const receipt = await activities.record_managed_object_receipt(context, claim, run, transition);
    state.currentStep = "complete_managed_object_run";
    await activities.complete_managed_object_run(context, run, receipt);
    state.currentStep = "completed";
    state.status = "completed";

    return {
      schema: "accelerator.temporal.managed_object_lifecycle_workflow_result",
      version: 1,
      status: "completed",
      workflowType: "accelerator.workflow.managed_object_lifecycle",
      managedObjectId: input.managedObjectId,
      fromState: transition.fromState,
      toState: transition.toState,
      action: transition.action,
      transitionId: transition.transitionId,
      receiptId: receipt.receiptId,
    } as const;
  } catch (error) {
    state.status = "failed";
    upsertSearchAttributes({ objectId: [input.managedObjectId], failureClass: ["managed_object_lifecycle_failed"] });
    if (context && run) {
      await activities.fail_managed_object_run(context, run, readWorkflowErrorMessage(error));
    }
    throw error;
  }
}

export async function acceleratorWorkflowRuntimeProposalExecution(
  input: AcceleratorRuntimeProposalExecutionTemporalInput,
) {
  const state: ManagedObjectWorkflowState = {
    workflowType: "accelerator.workflow.runtime_proposal_execution",
    status: "started",
    currentStep: "load_runtime_proposal_execution_context",
    signals: [],
    primitiveRunId: null,
    projectionFreshnessAt: null,
  };
  let context: AcceleratorRuntimeProposalExecutionContext | null = null;

  setHandler(currentStateQuery, () => state);

  try {
    state.status = "running";
    context = await runtimeProposalExecutionActivities.load_runtime_proposal_execution_context(input);
    upsertSearchAttributes({ objectId: [context.managedObject.managed_object_id], failureClass: ["none"] });
    state.currentStep = "emit_runtime_proposal_execution";
    const execution = await runtimeProposalExecutionActivities.emit_runtime_proposal_execution(context);
    state.primitiveRunId = execution.executionId;
    state.currentStep = "completed";
    state.status = "completed";

    return {
      schema: "accelerator.temporal.runtime_proposal_execution_workflow_result",
      version: 1,
      status: "completed",
      workflowType: "accelerator.workflow.runtime_proposal_execution",
      proposalId: input.proposalId,
      executionId: execution.executionId,
      executionKind: execution.executionKind,
      receiptId: execution.receiptId,
    } as const;
  } catch (error) {
    state.status = "failed";
    upsertSearchAttributes({ objectId: [input.proposalId], failureClass: ["runtime_proposal_execution_failed"] });
    throw error;
  }
}

function readWorkflowErrorMessage(error: unknown) {
  return error && typeof error === "object" && "message" in error && typeof error.message === "string"
    ? error.message
    : "Managed-object workflow failed.";
}
