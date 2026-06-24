import { defineQuery, proxyActivities, setHandler, upsertSearchAttributes } from "@temporalio/workflow";
import type { createAcceleratorPrimitiveFunctionTemporalActivities } from "./primitive-function-activities";
import type {
  AcceleratorPrimitiveFunctionExecutionTemporalInput,
  AcceleratorPrimitiveFunctionExecutionWorkflowResult,
} from "./primitive-function-contracts";

const PRIMITIVE_FUNCTION_EXECUTION_WORKFLOW_TYPE = "accelerator.workflow.primitive_function_execution" as const;

type PrimitiveFunctionWorkflowState = {
  currentStep: string;
  primitiveRunId: string | null;
  projectionFreshnessAt: string | null;
  signals: readonly string[];
  status: "started" | "running" | "completed" | "failed";
  workflowType: string;
};

const currentStateQuery = defineQuery<PrimitiveFunctionWorkflowState>("current_orchestration_state");

const activities = proxyActivities<ReturnType<typeof createAcceleratorPrimitiveFunctionTemporalActivities>>({
  startToCloseTimeout: "10 minutes",
  heartbeatTimeout: "30 seconds",
});

export async function acceleratorWorkflowPrimitiveFunctionExecution(
  input: AcceleratorPrimitiveFunctionExecutionTemporalInput,
): Promise<AcceleratorPrimitiveFunctionExecutionWorkflowResult> {
  const state: PrimitiveFunctionWorkflowState = {
    workflowType: PRIMITIVE_FUNCTION_EXECUTION_WORKFLOW_TYPE,
    status: "started",
    currentStep: "execute_primitive_function_from_registry",
    signals: [],
    primitiveRunId: null,
    projectionFreshnessAt: null,
  };
  setHandler(currentStateQuery, () => state);

  try {
    state.status = "running";
    upsertSearchAttributes({
      appId: [input.appSlug ?? input.functionId],
      failureClass: ["none"],
      ...(input.managedObjectId ? { objectId: [input.managedObjectId] } : {}),
    });
    const execution = await activities.execute_primitive_function_from_registry(input);
    state.primitiveRunId = execution.invocationId;
    state.currentStep = "completed";
    state.status = "completed";

    return {
      schema: "accelerator.temporal.primitive_function_execution_workflow_result",
      version: 1,
      status: "completed",
      workflowType: PRIMITIVE_FUNCTION_EXECUTION_WORKFLOW_TYPE,
      artifactId: execution.artifactId ?? null,
      execution,
      functionId: execution.functionId,
      invocationId: execution.invocationId,
      operatorRoutePath: execution.operatorRoutePath ?? null,
      outputRef: execution.outputRef,
      profileCount: execution.profileCount ?? null,
      routePath: execution.routePath ?? null,
      tenantId: execution.tenantId,
      tenantSlug: execution.tenantSlug,
      temporalWorkflowId: execution.temporalWorkflowId ?? input.temporalWorkflowId ?? "",
    };
  } catch (error) {
    state.status = "failed";
    upsertSearchAttributes({
      appId: [input.appSlug ?? input.functionId],
      failureClass: ["primitive_function_execution_failed"],
      ...(input.managedObjectId ? { objectId: [input.managedObjectId] } : {}),
    });
    throw error;
  }
}
