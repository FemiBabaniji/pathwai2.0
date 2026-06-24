import {
  signalAcceleratorSourceEventIngestionTemporalWorkflow,
  startAcceleratorSourceEventIngestionTemporalWorkflow,
  type AcceleratorTemporalClientLike,
} from "@/lib/accelerator/orchestration/temporal/client";
import { buildAcceleratorSourceEventIngestionTemporalPlan, type AcceleratorSourceEventIngestionTemporalInput } from "@/lib/accelerator/orchestration/temporal/source-event-workflow-contracts";
import { isAcceleratorTemporalWorkflowAlreadyStarted } from "@/lib/accelerator/orchestration/temporal/workflow-start";

export async function startOrSignalMemberIntakeTemporalWorkflow(args: {
  client: AcceleratorTemporalClientLike;
  input: AcceleratorSourceEventIngestionTemporalInput;
  payload: Record<string, unknown>;
}) {
  const plan = buildAcceleratorSourceEventIngestionTemporalPlan(args.input);
  try {
    const started = await startAcceleratorSourceEventIngestionTemporalWorkflow(args);
    const signaled = await signalExistingOrReturnError(args);
    if (!signaled.ok) return signaled;
    return {
      ok: true,
      runId: started.runId,
      workflowId: started.workflowId,
    } as const;
  } catch (error) {
    if (!isAcceleratorTemporalWorkflowAlreadyStarted(error)) {
      return { ok: false, error } as const;
    }
    const signaled = await signalExistingOrReturnError(args);
    if (!signaled.ok) return signaled;
    return {
      ok: true,
      runId: null,
      workflowId: plan.workflowId,
    } as const;
  }
}

async function signalExistingOrReturnError(args: {
  client: AcceleratorTemporalClientLike;
  input: AcceleratorSourceEventIngestionTemporalInput;
  payload: Record<string, unknown>;
}) {
  try {
    await signalExisting(args);
    return { ok: true } as const;
  } catch (error) {
    return { ok: false, error } as const;
  }
}

function signalExisting(args: {
  client: AcceleratorTemporalClientLike;
  input: AcceleratorSourceEventIngestionTemporalInput;
  payload: Record<string, unknown>;
}) {
  return signalAcceleratorSourceEventIngestionTemporalWorkflow({
    client: args.client,
    input: args.input,
    payload: args.payload,
    signalName: "source_event_received",
  });
}
