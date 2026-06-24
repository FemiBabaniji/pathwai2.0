import type { AcceleratorPrimitiveFunctionExecutionResult } from "@/lib/accelerator/platform/primitive-function-system";
import { hashAcceleratorPrimitiveValue } from "../../primitives/stable-hash";
import {
  ACCELERATOR_TEMPORAL_TASK_QUEUE,
  buildAcceleratorTemporalWorkflowId,
} from "./contracts";

export const ACCELERATOR_PRIMITIVE_FUNCTION_EXECUTION_TEMPORAL_WORKFLOW = "accelerator.workflow.primitive_function_execution";
export const ACCELERATOR_PRIMITIVE_FUNCTION_EXECUTION_TEMPORAL_WORKER_WORKFLOW = "acceleratorWorkflowPrimitiveFunctionExecution";

export type AcceleratorPrimitiveFunctionExecutionTemporalInput = {
  actorId: string | null;
  appSlug?: string | null;
  functionId: string;
  generatedAt?: string | null;
  idempotencyKey?: string | null;
  inputHash: string;
  managedObjectId?: string | null;
  memberId?: string | null;
  primitiveRunId?: string | null;
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
  temporalWorkflowId?: string | null;
  toolName?: string | null;
};

export type AcceleratorPrimitiveFunctionExecutionWorkflowResult = {
  artifactId?: string | null;
  execution: AcceleratorPrimitiveFunctionExecutionResult;
  functionId: string;
  invocationId: string;
  operatorRoutePath?: string | null;
  outputRef: string;
  profileCount?: number | null;
  routePath?: string | null;
  schema: "accelerator.temporal.primitive_function_execution_workflow_result";
  status: "completed";
  tenantId: string;
  tenantSlug: string;
  temporalWorkflowId: string;
  version: 1;
  workflowType: typeof ACCELERATOR_PRIMITIVE_FUNCTION_EXECUTION_TEMPORAL_WORKFLOW;
};

export type AcceleratorPrimitiveFunctionExecutionTemporalPlan = {
  activities: readonly ["execute_primitive_function_from_registry"];
  failureRecordTargets: readonly string[];
  input: AcceleratorPrimitiveFunctionExecutionTemporalInput;
  taskQueue: typeof ACCELERATOR_TEMPORAL_TASK_QUEUE;
  workflowId: string;
  workflowType: typeof ACCELERATOR_PRIMITIVE_FUNCTION_EXECUTION_TEMPORAL_WORKFLOW;
  workerWorkflowType: typeof ACCELERATOR_PRIMITIVE_FUNCTION_EXECUTION_TEMPORAL_WORKER_WORKFLOW;
};

export function buildAcceleratorPrimitiveFunctionExecutionTemporalPlan(
  input: AcceleratorPrimitiveFunctionExecutionTemporalInput,
): AcceleratorPrimitiveFunctionExecutionTemporalPlan {
  const identityHash = hashAcceleratorPrimitiveValue({
    appSlug: input.appSlug ?? null,
    functionId: input.functionId,
    idempotencyKey: input.idempotencyKey ?? null,
    inputHash: input.inputHash,
    managedObjectId: input.managedObjectId ?? null,
    memberId: input.memberId ?? null,
    primitiveRunId: input.primitiveRunId ?? null,
    tenantId: input.tenantId,
  }).slice(0, 24);
  const workflowId = buildAcceleratorTemporalWorkflowId({
    workflowType: ACCELERATOR_PRIMITIVE_FUNCTION_EXECUTION_TEMPORAL_WORKFLOW,
    tenantId: input.tenantId,
    portalId: "primitive-functions",
    sourceEventId: input.functionId,
    entityId: `${input.appSlug ?? "default"}:${identityHash}`,
  });
  return {
    workflowType: ACCELERATOR_PRIMITIVE_FUNCTION_EXECUTION_TEMPORAL_WORKFLOW,
    workerWorkflowType: ACCELERATOR_PRIMITIVE_FUNCTION_EXECUTION_TEMPORAL_WORKER_WORKFLOW,
    taskQueue: ACCELERATOR_TEMPORAL_TASK_QUEUE,
    workflowId,
    input: {
      ...input,
      temporalWorkflowId: input.temporalWorkflowId ?? workflowId,
    },
    activities: ["execute_primitive_function_from_registry"],
    failureRecordTargets: [
      "accelerator_primitive_functions",
      "accelerator_tenant_primitive_function_bindings",
      "accelerator_primitive_function_invocations",
      "accelerator_directory_app_artifacts",
    ],
  };
}
