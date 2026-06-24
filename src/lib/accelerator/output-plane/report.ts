import type { AcceleratorObjectProjectionRecord, AcceleratorSourceEvent } from "@/lib/accelerator/object-system";
import type {
  AcceleratorOutputMaterializationPayloadDescriptor,
  AcceleratorOutputRoute,
} from "./contracts";

export function buildReportArtifactOutputPayload(args: {
  route: AcceleratorOutputRoute;
  sourceEvent: AcceleratorSourceEvent;
  projection: AcceleratorObjectProjectionRecord;
  outputRef: string;
}): AcceleratorOutputMaterializationPayloadDescriptor {
  if (args.route.targetKind !== "report_artifact") {
    throw new Error(`Report materializer cannot handle ${args.route.targetKind}.`);
  }
  return {
    schema: "accelerator.output_materialization_payload",
    version: 1,
    targetKind: "report_artifact",
    outputRef: args.outputRef,
    mediaType: "application/vnd.coarray.report-artifact+json",
    payload: {
      schema: "accelerator.output.report_artifact",
      version: 1,
      tenantId: args.projection.tenantId,
      dataPlaneId: args.projection.dataPlaneId ?? args.sourceEvent.dataPlaneId ?? null,
      runtimeScopeId: args.projection.runtimeScopeId ?? args.sourceEvent.runtimeScopeId ?? null,
      projectionTargetId: args.route.projectionTargetId ?? args.projection.projectionTargetId ?? null,
      projectionId: args.projection.projectionId,
      projectionChannel: args.projection.channel,
      objectId: args.projection.objectId,
      sourceEventId: args.projection.sourceEventId,
      primitiveRunId: args.projection.primitiveRunId,
      releaseId: args.projection.releaseId,
      artifactRef: args.outputRef,
      artifactKind: "member_profile_enrichment_report",
      citationRequired: true,
    },
  };
}
