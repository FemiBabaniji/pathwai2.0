import type { AcceleratorObjectProjectionRecord, AcceleratorSourceEvent } from "@/lib/accelerator/object-system";
import type { AcceleratorPrimitivePolicyDecision } from "@/lib/accelerator/primitives";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives";

export type AcceleratorOutputTargetKind =
  | "portal_projection"
  | "app_runtime"
  | "mcp_resource"
  | "vector_index"
  | "report_artifact"
  | "workflow_task"
  | "notification"
  | "external_writeback"
  | "customer_app_state";

export type AcceleratorOutputCitationPacket = {
  schema: "accelerator.output_citation_packet";
  version: 1;
  sourceEventId: string;
  externalSystemId: string;
  externalObjectId: string;
  objectId: string;
  primitiveRunId: string;
  policyDecisionId: string;
  releaseId: string;
  projectionId: string;
  freshnessStatus: "fresh" | "stale" | "unknown";
  redactionState: "hash_ref_only" | "redacted_summary" | "coarray_managed_copy";
};

export type AcceleratorOutputMaterializationReceipt = {
  schema: "accelerator.output_materialization_receipt";
  version: 1;
  receiptId: string;
  receiptHash: string;
  tenantId: string;
  dataPlaneId: string;
  runtimeScopeId: string;
  outputRouteId: string;
  targetKind: AcceleratorOutputTargetKind;
  targetSystemId: string | null;
  projectionTargetId: string | null;
  projectionId: string;
  sourceEventId: string;
  objectId: string;
  primitiveRunId: string;
  policyDecisionId: string;
  requiredCitationPolicy: "strict";
  requiredPolicyClass: string;
  materializationStatus: "materialized" | "blocked";
  citationPacket: AcceleratorOutputCitationPacket;
  outputRef: string;
  materializedAt: string;
};

export type AcceleratorOutputMaterializationPayloadDescriptor = {
  schema: "accelerator.output_materialization_payload";
  version: 1;
  targetKind: AcceleratorOutputTargetKind;
  outputRef: string;
  mediaType: string;
  payload: Record<string, unknown>;
};

export type AcceleratorOutputMaterializationArtifact = {
  schema: "accelerator.output_materialization_artifact";
  version: 1;
  artifactId: string;
  receiptId: string;
  outputRef: string;
  payloadHash: string;
  tenantId: string;
  dataPlaneId: string;
  runtimeScopeId: string;
  outputRouteId: string;
  targetKind: AcceleratorOutputTargetKind;
  targetSystemId: string | null;
  projectionTargetId: string | null;
  projectionId: string;
  sourceEventId: string;
  objectId: string;
  primitiveRunId: string;
  releaseId: string;
  policyDecisionId: string;
  mediaType: string;
  payload: Record<string, unknown>;
  citationPacket: AcceleratorOutputCitationPacket;
  materializedAt: string;
};

export type AcceleratorOutputRoute = {
  schema: "accelerator.output_route";
  version: 1;
  outputRouteId: string;
  tenantId: string;
  dataPlaneId: string;
  runtimeScopeId: string;
  projectionTargetId: string | null;
  targetKind: AcceleratorOutputTargetKind;
  targetSystemId: string | null;
  requiredCitationPolicy: "strict";
  requiredPolicyClass: string;
};

export function buildOutputRoute(args: Omit<AcceleratorOutputRoute, "schema" | "version" | "outputRouteId" | "projectionTargetId"> & {
  outputRouteId?: string | null;
  projectionTargetId?: string | null;
}): AcceleratorOutputRoute {
  return {
    schema: "accelerator.output_route",
    version: 1,
    outputRouteId: args.outputRouteId ?? `output_route_${hashAcceleratorPrimitiveValue(args).slice(0, 32)}`,
    tenantId: args.tenantId,
    dataPlaneId: args.dataPlaneId,
    runtimeScopeId: args.runtimeScopeId,
    targetKind: args.targetKind,
    targetSystemId: args.targetSystemId,
    projectionTargetId: args.projectionTargetId ?? null,
    requiredCitationPolicy: args.requiredCitationPolicy,
    requiredPolicyClass: args.requiredPolicyClass,
  };
}

export function requiredPolicyClassForOutputTargetKind(targetKind: AcceleratorOutputTargetKind) {
  if (targetKind === "external_writeback") return "accelerator.writeback.propose";
  return `accelerator.output.${targetKind}.materialize`;
}

export function assertOutputRouteStrictGovernance(route: AcceleratorOutputRoute) {
  if (route.requiredCitationPolicy !== "strict") {
    throw new Error(`Output route ${route.outputRouteId} must require strict citation policy.`);
  }
  const expectedPolicyClass = requiredPolicyClassForOutputTargetKind(route.targetKind);
  if (route.requiredPolicyClass !== expectedPolicyClass) {
    throw new Error(`Output route ${route.outputRouteId} policy class ${route.requiredPolicyClass} does not match ${expectedPolicyClass}.`);
  }
  if (!route.projectionTargetId) {
    throw new Error(`Output route ${route.outputRouteId} must bind to an exact projection target.`);
  }
  if (route.targetKind === "external_writeback") {
    if (!route.targetSystemId) {
      throw new Error("External writeback output routes require a target system.");
    }
  } else if (route.targetSystemId) {
    throw new Error(`Output route ${route.outputRouteId} cannot bind a target system unless it is external_writeback.`);
  }
  return route;
}

export function buildStrictCitationPacket(args: {
  sourceEvent: AcceleratorSourceEvent;
  projection: AcceleratorObjectProjectionRecord;
  policyDecision: Pick<AcceleratorPrimitivePolicyDecision, "decisionId" | "allowed">;
  freshnessStatus?: AcceleratorOutputCitationPacket["freshnessStatus"];
}): AcceleratorOutputCitationPacket {
  if (!args.policyDecision.allowed) {
    throw new Error("Output citation packet cannot be built from a denied policy decision.");
  }
  const authorityRef = args.sourceEvent.externalAuthorityRef;
  if (!authorityRef) throw new Error("Strict output citation requires external authority ref.");
  if (!args.projection.projectionId || !args.projection.primitiveRunId || !args.projection.releaseId) {
    throw new Error("Strict output citation requires projection, primitive run, and release lineage.");
  }

  return {
    schema: "accelerator.output_citation_packet",
    version: 1,
    sourceEventId: args.sourceEvent.sourceEventId,
    externalSystemId: authorityRef.externalSystemId,
    externalObjectId: authorityRef.externalObjectId,
    objectId: args.projection.objectId,
    primitiveRunId: args.projection.primitiveRunId,
    policyDecisionId: args.policyDecision.decisionId,
    releaseId: args.projection.releaseId,
    projectionId: args.projection.projectionId,
    freshnessStatus: args.freshnessStatus ?? "fresh",
    redactionState: args.sourceEvent.payloadStoragePolicy ?? "coarray_managed_copy",
  };
}

export function buildOutputMaterializationReceipt(args: {
  route: AcceleratorOutputRoute;
  sourceEvent: AcceleratorSourceEvent;
  projection: AcceleratorObjectProjectionRecord;
  policyDecision: Pick<AcceleratorPrimitivePolicyDecision, "decisionId" | "allowed">;
  outputRef: string;
  materializedAt?: string | null;
}): AcceleratorOutputMaterializationReceipt {
  if (args.route.requiredCitationPolicy !== "strict") {
    throw new Error("Only strict output citation policy is supported for external data-plane materialization.");
  }
  assertOutputRouteStrictGovernance(args.route);
  const dataPlaneId = args.projection.dataPlaneId ?? args.sourceEvent.dataPlaneId;
  const runtimeScopeId = args.projection.runtimeScopeId ?? args.sourceEvent.runtimeScopeId;
  if (!dataPlaneId || !runtimeScopeId) {
    throw new Error("Output materialization receipt requires dataPlaneId and runtimeScopeId.");
  }
  assertOutputRouteMatchesProjection({
    route: args.route,
    sourceEvent: args.sourceEvent,
    projection: args.projection,
    dataPlaneId,
    runtimeScopeId,
  });
  const citationPacket = buildStrictCitationPacket({
    sourceEvent: args.sourceEvent,
    projection: args.projection,
    policyDecision: args.policyDecision,
  });
  const materializedAt = args.materializedAt ?? new Date().toISOString();
  const receiptHash = hashAcceleratorPrimitiveValue({
    route: args.route,
    projectionId: args.projection.projectionId,
    citationPacket,
    outputRef: args.outputRef,
    materializedAt,
  });

  return {
    schema: "accelerator.output_materialization_receipt",
    version: 1,
    receiptId: `output_receipt_${receiptHash.slice(0, 32)}`,
    receiptHash,
    tenantId: args.route.tenantId,
    dataPlaneId,
    runtimeScopeId,
    outputRouteId: args.route.outputRouteId,
    targetKind: args.route.targetKind,
    targetSystemId: args.route.targetSystemId,
    projectionTargetId: args.route.projectionTargetId ?? args.projection.projectionTargetId ?? null,
    projectionId: args.projection.projectionId,
    sourceEventId: args.sourceEvent.sourceEventId,
    objectId: args.projection.objectId,
    primitiveRunId: args.projection.primitiveRunId,
    policyDecisionId: args.policyDecision.decisionId,
    requiredCitationPolicy: args.route.requiredCitationPolicy,
    requiredPolicyClass: args.route.requiredPolicyClass,
    materializationStatus: "materialized",
    citationPacket,
    outputRef: args.outputRef,
    materializedAt,
  };
}

function assertOutputRouteMatchesProjection(args: {
  route: AcceleratorOutputRoute;
  sourceEvent: AcceleratorSourceEvent;
  projection: AcceleratorObjectProjectionRecord;
  dataPlaneId: string;
  runtimeScopeId: string;
}) {
  if (args.route.tenantId !== args.sourceEvent.tenantId || args.route.tenantId !== args.projection.tenantId) {
    throw new Error("Output route tenant does not match projection/source scope.");
  }
  if (args.route.dataPlaneId !== args.dataPlaneId || args.route.runtimeScopeId !== args.runtimeScopeId) {
    throw new Error("Output route data plane/runtime scope does not match projection scope.");
  }
  const projectionTargetKind = resolveProjectionOutputTargetKind(args.projection);
  if (args.route.targetKind !== projectionTargetKind) {
    throw new Error(`Output route target ${args.route.targetKind} does not match projection target ${projectionTargetKind}.`);
  }
  if (args.route.projectionTargetId !== args.projection.projectionTargetId) {
    throw new Error("Output route projection target does not match projection.");
  }
  const authorityRef = args.sourceEvent.externalAuthorityRef;
  if (args.route.targetKind === "external_writeback") {
    if (!args.route.targetSystemId) {
      throw new Error("External writeback output routes require a target system.");
    }
    if (!authorityRef || authorityRef.externalSystemId !== args.route.targetSystemId) {
      throw new Error("External writeback route target system must match source authority.");
    }
  }
}

export function resolveProjectionOutputTargetKind(
  projection: Pick<AcceleratorObjectProjectionRecord, "channel" | "projectionTargetKind">,
): AcceleratorOutputTargetKind {
  if (isOutputTargetKind(projection.projectionTargetKind)) return projection.projectionTargetKind;
  return PROJECTION_CHANNEL_TARGET_KIND[projection.channel];
}

function isOutputTargetKind(value: unknown): value is AcceleratorOutputTargetKind {
  return typeof value === "string" && OUTPUT_TARGET_KINDS.has(value as AcceleratorOutputTargetKind);
}

const OUTPUT_TARGET_KINDS = new Set<AcceleratorOutputTargetKind>([
  "portal_projection",
  "app_runtime",
  "mcp_resource",
  "vector_index",
  "report_artifact",
  "workflow_task",
  "notification",
  "external_writeback",
  "customer_app_state",
]);

const PROJECTION_CHANNEL_TARGET_KIND: Record<AcceleratorObjectProjectionRecord["channel"], AcceleratorOutputTargetKind> = {
  "object_projection.pack": "portal_projection",
  "object_projection.widget": "portal_projection",
  "object_projection.app_runtime": "app_runtime",
  "object_projection.mcp_resource": "mcp_resource",
  "object_projection.vector_chunk": "vector_index",
  "object_projection.block_pocket": "mcp_resource",
  "object_projection.records": "portal_projection",
  "object_projection.notification": "notification",
  "object_projection.external_writeback": "external_writeback",
  "object_projection.report_artifact": "report_artifact",
  "object_projection.workflow_task": "workflow_task",
  "object_projection.customer_vector_index": "vector_index",
  "object_projection.customer_app_state": "customer_app_state",
};
