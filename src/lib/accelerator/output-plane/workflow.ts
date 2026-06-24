import type { AcceleratorObjectProjectionRecord, AcceleratorSourceEvent } from "@/lib/accelerator/object-system";
import type {
  AcceleratorOutputMaterializationPayloadDescriptor,
  AcceleratorOutputRoute,
} from "./contracts";

export function buildWorkflowOutputPayload(args: {
  route: AcceleratorOutputRoute;
  sourceEvent: AcceleratorSourceEvent;
  projection: AcceleratorObjectProjectionRecord;
  outputRef: string;
}): AcceleratorOutputMaterializationPayloadDescriptor {
  if (args.route.targetKind !== "workflow_task" && args.route.targetKind !== "notification") {
    throw new Error(`Workflow materializer cannot handle ${args.route.targetKind}.`);
  }
  const runtimeScopeId = args.projection.runtimeScopeId ?? args.sourceEvent.runtimeScopeId ?? null;
  return {
    schema: "accelerator.output_materialization_payload",
    version: 1,
    targetKind: args.route.targetKind,
    outputRef: args.outputRef,
    mediaType: args.route.targetKind === "workflow_task"
      ? "application/vnd.coarray.workflow-task+json"
      : "application/vnd.coarray.notification+json",
    payload: {
      schema: "accelerator.output.workflow",
      version: 1,
      targetKind: args.route.targetKind,
      tenantId: args.projection.tenantId,
      dataPlaneId: args.projection.dataPlaneId ?? args.sourceEvent.dataPlaneId ?? null,
      runtimeScopeId,
      projectionTargetId: args.route.projectionTargetId ?? args.projection.projectionTargetId ?? null,
      projectionId: args.projection.projectionId,
      projectionChannel: args.projection.channel,
      objectId: args.projection.objectId,
      sourceEventId: args.projection.sourceEventId,
      primitiveRunId: args.projection.primitiveRunId,
      releaseId: args.projection.releaseId,
      queueName: `accelerator.workflow.${runtimeScopeId ?? "runtime"}`,
      taskRef: args.outputRef,
      citationRequired: true,
    },
  };
}
