import {
  buildAcceleratorTemporalSearchAttributes,
  startAcceleratorTemporalWorkflowOrReturnExisting,
  TEMPORAL_IDEMPOTENT_START,
  type AcceleratorTemporalClientLike,
} from "./workflow-start";
import {
  buildAcceleratorManagedObjectLifecycleTemporalPlan,
  type AcceleratorManagedObjectLifecycleTemporalInput,
} from "./managed-object-contracts";

export async function startAcceleratorManagedObjectLifecycleTemporalWorkflow(args: {
  client: AcceleratorTemporalClientLike;
  input: AcceleratorManagedObjectLifecycleTemporalInput;
}) {
  const plan = buildAcceleratorManagedObjectLifecycleTemporalPlan(args.input);
  const { handle, started, attached, attachedExecution } = await startAcceleratorTemporalWorkflowOrReturnExisting({
    client: args.client,
    workflowType: plan.workerWorkflowType,
    options: {
      taskQueue: plan.taskQueue,
      workflowId: plan.workflowId,
      args: [plan.input],
      memo: {
        tenantId: plan.input.tenantId,
        managedObjectId: plan.input.managedObjectId,
        archetypeId: plan.input.archetypeId,
        requestedAction: plan.input.requestedAction,
        workflowType: plan.workflowType,
      },
      searchAttributes: buildAcceleratorTemporalSearchAttributes({
        tenantId: plan.input.tenantId,
        portalId: null,
        objectId: plan.input.managedObjectId,
        failureClass: "none",
      }),
      ...TEMPORAL_IDEMPOTENT_START,
    },
  });

  return {
    workflowId: handle.workflowId,
    runId: readTemporalRunId(handle, attachedExecution),
    plan,
    started,
    attached,
    attachedExecution: attachedExecution ?? null,
  };
}

function readTemporalRunId(
  handle: { firstExecutionRunId?: string | null },
  attachedExecution: unknown,
) {
  if (typeof handle.firstExecutionRunId === "string" && handle.firstExecutionRunId.trim()) {
    return handle.firstExecutionRunId;
  }
  const record = attachedExecution && typeof attachedExecution === "object" && !Array.isArray(attachedExecution)
    ? attachedExecution as Record<string, unknown>
    : null;
  return typeof record?.runId === "string" ? record.runId : null;
}
