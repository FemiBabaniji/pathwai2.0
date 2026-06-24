export const ACCELERATOR_WORKFLOW_STATE_MODEL_SCHEMA = "accelerator.workflow_state_model_decision";
export const ACCELERATOR_WORKFLOW_STATE_MODEL_VERSION = 1;

export type AcceleratorPrimitiveWorkflowStateModel = "database_block_runs" | "xstate";

export function buildAcceleratorWorkflowStateModelDecision() {
  return {
    schema: ACCELERATOR_WORKFLOW_STATE_MODEL_SCHEMA,
    version: ACCELERATOR_WORKFLOW_STATE_MODEL_VERSION,
    selectedModel: "database_block_runs" as const,
    xstateAvailable: true,
    xstatePosition: "available_for_local_ui_or_simulation_not_primitive_runtime_state",
    durableStores: [
      "accelerator_workflow_runs",
      "accelerator_workflow_block_runs",
      "background_jobs",
      "accelerator_primitive_runs",
    ],
    disallowedParallelModels: [
      "xstate_interpreters_for_primitive_runtime_state",
      "in_memory_workflow_authority",
    ],
    rationale: [
      "Primitive workflows need durable retries, stale lock release, dead-letter replay, and SQL-auditable state.",
      "The existing queue and workflow block run tables already provide the operational state model.",
      "XState may describe UI-local or test simulation transitions, but it must not become a second primitive authority.",
    ],
  };
}

export function assertAcceleratorPrimitiveWorkflowStateModel(args: {
  requestedModel: AcceleratorPrimitiveWorkflowStateModel;
}) {
  const decision = buildAcceleratorWorkflowStateModelDecision();
  if (args.requestedModel !== decision.selectedModel) {
    return {
      allowed: false as const,
      reason: "primitive_workflow_state_model_mismatch",
      selectedModel: decision.selectedModel,
    };
  }

  return {
    allowed: true as const,
    reason: null,
    selectedModel: decision.selectedModel,
  };
}
