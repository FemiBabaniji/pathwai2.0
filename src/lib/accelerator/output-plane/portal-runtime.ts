import type { AcceleratorObjectProjectionRecord, AcceleratorSourceEvent } from "@/lib/accelerator/object-system";
import type {
  AcceleratorOutputMaterializationPayloadDescriptor,
  AcceleratorOutputRoute,
} from "./contracts";

export function buildPortalRuntimeOutputPayload(args: {
  route: AcceleratorOutputRoute;
  sourceEvent: AcceleratorSourceEvent;
  projection: AcceleratorObjectProjectionRecord;
  outputRef: string;
}): AcceleratorOutputMaterializationPayloadDescriptor {
  if (!["portal_projection", "app_runtime", "customer_app_state"].includes(args.route.targetKind)) {
    throw new Error(`Portal runtime materializer cannot handle ${args.route.targetKind}.`);
  }
  return {
    schema: "accelerator.output_materialization_payload",
    version: 1,
    targetKind: args.route.targetKind,
    outputRef: args.outputRef,
    mediaType: "application/vnd.coarray.portal-runtime+json",
    payload: {
      schema: "accelerator.output.portal_runtime",
      version: 1,
      targetKind: args.route.targetKind,
      tenantId: args.projection.tenantId,
      portalId: args.projection.portalId,
      dataPlaneId: args.projection.dataPlaneId ?? args.sourceEvent.dataPlaneId ?? null,
      runtimeScopeId: args.projection.runtimeScopeId ?? args.sourceEvent.runtimeScopeId ?? null,
      projectionTargetId: args.route.projectionTargetId ?? args.projection.projectionTargetId ?? null,
      projectionId: args.projection.projectionId,
      projectionChannel: args.projection.channel,
      objectId: args.projection.objectId,
      sourceEventId: args.projection.sourceEventId,
      primitiveRunId: args.projection.primitiveRunId,
      releaseId: args.projection.releaseId,
      freshnessAt: args.projection.freshnessAt,
      renderRef: args.outputRef,
      citationRequired: true,
    },
  };
}
