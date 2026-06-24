import type { AcceleratorObjectProjectionRecord, AcceleratorSourceEvent } from "@/lib/accelerator/object-system";
import type {
  AcceleratorOutputMaterializationPayloadDescriptor,
  AcceleratorOutputRoute,
} from "./contracts";

export function buildMcpVectorOutputPayload(args: {
  route: AcceleratorOutputRoute;
  sourceEvent: AcceleratorSourceEvent;
  projection: AcceleratorObjectProjectionRecord;
  outputRef: string;
}): AcceleratorOutputMaterializationPayloadDescriptor {
  if (args.route.targetKind !== "mcp_resource" && args.route.targetKind !== "vector_index") {
    throw new Error(`MCP/vector materializer cannot handle ${args.route.targetKind}.`);
  }
  const runtimeScopeId = args.projection.runtimeScopeId ?? args.sourceEvent.runtimeScopeId ?? null;
  return {
    schema: "accelerator.output_materialization_payload",
    version: 1,
    targetKind: args.route.targetKind,
    outputRef: args.outputRef,
    mediaType: args.route.targetKind === "mcp_resource"
      ? "application/vnd.coarray.mcp-resource+json"
      : "application/vnd.coarray.vector-index+json",
    payload: {
      schema: "accelerator.output.mcp_vector",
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
      resourceUri: `coarray://${runtimeScopeId ?? "runtime"}/objects/${args.projection.objectId}/projections/${args.projection.projectionId}`,
      indexKey: `${runtimeScopeId ?? "runtime"}:${args.projection.objectId}:${args.projection.projectionId}`,
      citationRequired: true,
    },
  };
}
