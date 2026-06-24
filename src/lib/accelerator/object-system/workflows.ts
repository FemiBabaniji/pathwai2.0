import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import type { AcceleratorPortalObject, AcceleratorPortalObjectClass } from "./portal-objects";
import type { AcceleratorSourceEvent } from "./source-events";

export const ACCELERATOR_OBJECT_WORKFLOW_REGISTRY_SCHEMA = "accelerator.object_workflow_registry";
export const ACCELERATOR_OBJECT_WORKFLOW_REGISTRY_VERSION = 1;

export const ACCELERATOR_OBJECT_WORKFLOW_IDS = [
  "accelerator.workflow.member_object_lifecycle",
  "accelerator.workflow.client_object_lifecycle",
  "accelerator.workflow.source_event_ingestion",
  "accelerator.workflow.object_projection_refresh",
] as const;

export type AcceleratorObjectWorkflowId = typeof ACCELERATOR_OBJECT_WORKFLOW_IDS[number];

export type AcceleratorObjectWorkflowBlockDefinition = {
  blockId: string;
  primitiveId: string;
  reason: string;
  requiresInputHash: true;
  requiresOutputHash: true;
  emits: readonly string[];
};

export type AcceleratorObjectWorkflowDefinition = {
  workflowDefinitionId: AcceleratorObjectWorkflowId;
  objectClasses: readonly AcceleratorPortalObjectClass[];
  replayKeyParts: readonly string[];
  durableEngine: "primitive_workflow_store";
  temporalReady: true;
  blocks: readonly AcceleratorObjectWorkflowBlockDefinition[];
};

export type AcceleratorObjectWorkflowHistoryEntry = {
  workflowDefinitionId: AcceleratorObjectWorkflowId;
  replayKey: string;
  sourceEventId: string;
  objectId: string;
  objectClass: AcceleratorPortalObjectClass;
  primitiveRunId: string;
  releaseId: string;
  reason: string;
};

export const ACCELERATOR_OBJECT_WORKFLOW_DEFINITIONS: readonly AcceleratorObjectWorkflowDefinition[] = [{
  workflowDefinitionId: "accelerator.workflow.member_object_lifecycle",
  objectClasses: ["member"],
  replayKeyParts: ["tenantId", "portalId", "sourceEventId", "payloadHash", "objectId"],
  durableEngine: "primitive_workflow_store",
  temporalReady: true,
  blocks: [
    workflowBlock("resolve_identity", "accelerator.object.resolve_identity", "resolve member identity"),
    workflowBlock("instantiate_or_merge", "accelerator.object.merge_source", "upsert member object"),
    workflowBlock("compute_readiness", "accelerator.function.execute", "compute member readiness"),
    workflowBlock("project_member", "accelerator.object.project", "refresh member projections"),
  ],
}, {
  workflowDefinitionId: "accelerator.workflow.client_object_lifecycle",
  objectClasses: ["client", "company"],
  replayKeyParts: ["tenantId", "portalId", "sourceEventId", "payloadHash", "objectId"],
  durableEngine: "primitive_workflow_store",
  temporalReady: true,
  blocks: [
    workflowBlock("resolve_identity", "accelerator.object.resolve_identity", "resolve client identity"),
    workflowBlock("apply_patch", "accelerator.object.apply_patch", "patch client object"),
    workflowBlock("update_pipeline", "accelerator.function.execute", "update pipeline stage"),
    workflowBlock("project_client", "accelerator.object.project", "refresh client projections"),
  ],
}, {
  workflowDefinitionId: "accelerator.workflow.source_event_ingestion",
  objectClasses: ["member", "client", "company", "request", "document", "evidence"],
  replayKeyParts: ["tenantId", "portalId", "sourceConnectorVersion", "payloadHash"],
  durableEngine: "primitive_workflow_store",
  temporalReady: true,
  blocks: [
    workflowBlock("capture_source", "accelerator.source.capture", "persist source event"),
    workflowBlock("normalize_source", "accelerator.source.normalize", "normalize source payload"),
    workflowBlock("resolve_identity", "accelerator.object.resolve_identity", "resolve object identity"),
  ],
}, {
  workflowDefinitionId: "accelerator.workflow.object_projection_refresh",
  objectClasses: ["member", "client", "company", "request", "document", "evidence"],
  replayKeyParts: ["tenantId", "portalId", "objectId", "releaseId", "projectionChannels"],
  durableEngine: "primitive_workflow_store",
  temporalReady: true,
  blocks: [
    workflowBlock("execute_business_function", "accelerator.function.execute", "emit projection effects"),
    workflowBlock("project_object", "accelerator.object.project", "materialize projection channels"),
    workflowBlock("route_mcp_context", "accelerator.route.object_mcp_context", "refresh MCP object resource"),
  ],
}];

export function listAcceleratorObjectWorkflowDefinitions() {
  return [...ACCELERATOR_OBJECT_WORKFLOW_DEFINITIONS];
}

export function getAcceleratorObjectWorkflowDefinition(workflowDefinitionId: AcceleratorObjectWorkflowId) {
  return ACCELERATOR_OBJECT_WORKFLOW_DEFINITIONS
    .find((workflow) => workflow.workflowDefinitionId === workflowDefinitionId)
    ?? null;
}

export function buildAcceleratorSourceEventReplayKey(sourceEvent: AcceleratorSourceEvent) {
  return hashAcceleratorPrimitiveValue({
    tenantId: sourceEvent.tenantId,
    portalId: sourceEvent.portalId,
    sourceEventId: sourceEvent.sourceEventId,
    sourceConnectorVersion: sourceEvent.sourceConnectorVersion,
    payloadHash: sourceEvent.payloadHash,
  });
}

export function buildAcceleratorObjectWorkflowHistoryEntry(args: {
  workflowDefinitionId: AcceleratorObjectWorkflowId;
  sourceEvent: AcceleratorSourceEvent;
  object: AcceleratorPortalObject;
  primitiveRunId: string;
  releaseId: string;
  reason: string;
}): AcceleratorObjectWorkflowHistoryEntry {
  return {
    workflowDefinitionId: args.workflowDefinitionId,
    replayKey: buildAcceleratorSourceEventReplayKey(args.sourceEvent),
    sourceEventId: args.sourceEvent.sourceEventId,
    objectId: args.object.objectId,
    objectClass: args.object.objectClass,
    primitiveRunId: args.primitiveRunId,
    releaseId: args.releaseId,
    reason: args.reason,
  };
}

function workflowBlock(
  blockId: string,
  primitiveId: string,
  reason: string,
): AcceleratorObjectWorkflowBlockDefinition {
  return {
    blockId,
    primitiveId,
    reason,
    requiresInputHash: true,
    requiresOutputHash: true,
    emits: [`${blockId}.completed`],
  };
}
