import type { AcceleratorObjectProjectionRecord, AcceleratorSourceEvent } from "@/lib/accelerator/object-system";
import type { AcceleratorPrimitivePolicyDecision } from "@/lib/accelerator/primitives";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives";
import {
  buildOutputMaterializationReceipt,
  type AcceleratorOutputMaterializationArtifact,
  type AcceleratorOutputMaterializationPayloadDescriptor,
  type AcceleratorOutputMaterializationReceipt,
  type AcceleratorOutputRoute,
  type AcceleratorOutputTargetKind,
} from "./contracts";
import { buildExternalWritebackOutputPayload } from "./external-writeback";
import { buildMcpVectorOutputPayload } from "./mcp-vector";
import { assertOutputPayloadDataMinimized } from "./payload-minimization";
import { buildPortalRuntimeOutputPayload } from "./portal-runtime";
import { buildReportArtifactOutputPayload } from "./report";
import { buildWorkflowOutputPayload } from "./workflow";

export type AcceleratorMaterializedOutput = {
  receipt: AcceleratorOutputMaterializationReceipt;
  artifact: AcceleratorOutputMaterializationArtifact;
};

export function buildDeterministicOutputRef(args: {
  targetKind: AcceleratorOutputTargetKind;
  outputRouteId: string;
  objectId: string;
  primitiveRunId: string;
  releaseId: string;
  effectId?: string | null;
  projectionId?: string | null;
}) {
  const stableSuffix = hashAcceleratorPrimitiveValue({
    outputRouteId: args.outputRouteId,
    objectId: args.objectId,
    primitiveRunId: args.primitiveRunId,
    releaseId: args.releaseId,
    effectId: args.effectId ?? null,
    projectionId: args.projectionId ?? null,
  }).slice(0, 32);
  return `${args.targetKind}://${args.outputRouteId}/${stableSuffix}`;
}

export function buildMaterializedOutput(args: {
  route: AcceleratorOutputRoute;
  sourceEvent: AcceleratorSourceEvent;
  projection: AcceleratorObjectProjectionRecord;
  policyDecision: Pick<AcceleratorPrimitivePolicyDecision, "decisionId" | "allowed">;
  materializedAt?: string | null;
  outputRef?: string | null;
}): AcceleratorMaterializedOutput {
  const descriptor = buildOutputPayloadDescriptor({
    route: args.route,
    sourceEvent: args.sourceEvent,
    projection: args.projection,
    outputRef: args.outputRef ?? args.projection.outputRef,
  });
  assertOutputPayloadDescriptor(args.route, descriptor);
  const receipt = buildOutputMaterializationReceipt({
    route: args.route,
    sourceEvent: args.sourceEvent,
    projection: args.projection,
    policyDecision: args.policyDecision,
    outputRef: descriptor.outputRef,
    materializedAt: args.materializedAt,
  });

  return {
    receipt,
    artifact: buildOutputMaterializationArtifact({
      receipt,
      descriptor,
      projection: args.projection,
    }),
  };
}

function buildOutputPayloadDescriptor(args: {
  route: AcceleratorOutputRoute;
  sourceEvent: AcceleratorSourceEvent;
  projection: AcceleratorObjectProjectionRecord;
  outputRef?: string | null;
}): AcceleratorOutputMaterializationPayloadDescriptor {
  const outputRef = args.outputRef ?? buildDeterministicOutputRef({
    targetKind: args.route.targetKind,
    outputRouteId: args.route.outputRouteId,
    objectId: args.projection.objectId,
    primitiveRunId: args.projection.primitiveRunId,
    releaseId: args.projection.releaseId,
    projectionId: args.projection.projectionId,
  });
  if (args.route.targetKind === "portal_projection" || args.route.targetKind === "app_runtime" || args.route.targetKind === "customer_app_state") {
    return buildPortalRuntimeOutputPayload({ ...args, outputRef });
  }
  if (args.route.targetKind === "mcp_resource" || args.route.targetKind === "vector_index") {
    return buildMcpVectorOutputPayload({ ...args, outputRef });
  }
  if (args.route.targetKind === "report_artifact") {
    return buildReportArtifactOutputPayload({ ...args, outputRef });
  }
  if (args.route.targetKind === "workflow_task" || args.route.targetKind === "notification") {
    return buildWorkflowOutputPayload({ ...args, outputRef });
  }
  return buildExternalWritebackOutputPayload({ ...args, outputRef });
}

function buildOutputMaterializationArtifact(args: {
  receipt: AcceleratorOutputMaterializationReceipt;
  descriptor: AcceleratorOutputMaterializationPayloadDescriptor;
  projection: AcceleratorObjectProjectionRecord;
}): AcceleratorOutputMaterializationArtifact {
  const payloadHash = hashAcceleratorPrimitiveValue(args.descriptor.payload);
  const artifactHash = hashAcceleratorPrimitiveValue({
    receiptId: args.receipt.receiptId,
    targetKind: args.receipt.targetKind,
    outputRef: args.descriptor.outputRef,
    payloadHash,
  });
  return {
    schema: "accelerator.output_materialization_artifact",
    version: 1,
    artifactId: `output_artifact_${artifactHash.slice(0, 32)}`,
    receiptId: args.receipt.receiptId,
    outputRef: args.descriptor.outputRef,
    payloadHash,
    tenantId: args.receipt.tenantId,
    dataPlaneId: args.receipt.dataPlaneId,
    runtimeScopeId: args.receipt.runtimeScopeId,
    outputRouteId: args.receipt.outputRouteId,
    targetKind: args.receipt.targetKind,
    targetSystemId: args.receipt.targetSystemId,
    projectionTargetId: args.receipt.projectionTargetId,
    projectionId: args.receipt.projectionId,
    sourceEventId: args.receipt.sourceEventId,
    objectId: args.receipt.objectId,
    primitiveRunId: args.receipt.primitiveRunId,
    releaseId: args.projection.releaseId,
    policyDecisionId: args.receipt.policyDecisionId,
    mediaType: args.descriptor.mediaType,
    payload: args.descriptor.payload,
    citationPacket: args.receipt.citationPacket,
    materializedAt: args.receipt.materializedAt,
  };
}

function assertOutputPayloadDescriptor(
  route: AcceleratorOutputRoute,
  descriptor: AcceleratorOutputMaterializationPayloadDescriptor,
) {
  if (descriptor.targetKind !== route.targetKind) {
    throw new Error(`Output materializer returned ${descriptor.targetKind} for route target ${route.targetKind}.`);
  }
  if (!descriptor.outputRef) {
    throw new Error(`Output materializer for ${route.targetKind} returned an empty output ref.`);
  }
  assertOutputPayloadDataMinimized(descriptor.payload, {
    label: "Output materializer",
  });
}

export type AcceleratorOutputReceiptStore = {
  recordOutputMaterializationReceipt: (receipt: AcceleratorOutputMaterializationReceipt) => Promise<void> | void;
  listOutputMaterializationReceipts: (scope: {
    tenantId: string;
    dataPlaneId?: string | null;
    runtimeScopeId?: string | null;
  }) => Promise<readonly AcceleratorOutputMaterializationReceipt[]> | readonly AcceleratorOutputMaterializationReceipt[];
};

export function createInMemoryOutputReceiptStore(): AcceleratorOutputReceiptStore {
  const receipts = new Map<string, AcceleratorOutputMaterializationReceipt>();
  return {
    recordOutputMaterializationReceipt: (receipt) => {
      receipts.set(receipt.receiptId, receipt);
    },
    listOutputMaterializationReceipts: (scope) => [...receipts.values()].filter((receipt) => (
      receipt.tenantId === scope.tenantId
      && (scope.dataPlaneId === undefined || receipt.dataPlaneId === scope.dataPlaneId)
      && (scope.runtimeScopeId === undefined || receipt.runtimeScopeId === scope.runtimeScopeId)
    )),
  };
}
