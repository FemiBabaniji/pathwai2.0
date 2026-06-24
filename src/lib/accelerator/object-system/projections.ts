import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";

export const ACCELERATOR_OBJECT_PROJECTION_SCHEMA = "accelerator.object_projection";
export const ACCELERATOR_OBJECT_PROJECTION_VERSION = 1;

export const ACCELERATOR_OBJECT_PROJECTION_CHANNELS = [
  "object_projection.pack",
  "object_projection.widget",
  "object_projection.app_runtime",
  "object_projection.mcp_resource",
  "object_projection.vector_chunk",
  "object_projection.block_pocket",
  "object_projection.records",
  "object_projection.notification",
  "object_projection.external_writeback",
  "object_projection.report_artifact",
  "object_projection.workflow_task",
  "object_projection.customer_vector_index",
  "object_projection.customer_app_state",
] as const;

export const ACCELERATOR_OBJECT_PROJECTION_STATUSES = [
  "pending",
  "succeeded",
  "stale",
  "failed",
] as const;

export type AcceleratorObjectProjectionChannel = typeof ACCELERATOR_OBJECT_PROJECTION_CHANNELS[number];
export type AcceleratorObjectProjectionStatus = typeof ACCELERATOR_OBJECT_PROJECTION_STATUSES[number];
export type AcceleratorObjectProjectionConsumer = "ui" | "mcp" | "ai" | "vector" | "worker" | "notification";

export type AcceleratorProjectionEffect = {
  effectId: string;
  channel: AcceleratorObjectProjectionChannel;
  reason: string;
  target:
    | "pack"
    | "widget"
    | "app_runtime"
    | "mcp"
    | "vector"
    | "block_pocket"
    | "records"
    | "notification"
    | "external_writeback"
    | "report_artifact"
    | "workflow_task"
    | "customer_vector_index"
    | "customer_app_state";
  freshnessTtlSeconds: number;
  requiredLineage: readonly ("source_event" | "portal_object" | "primitive_run" | "release")[];
};

export type AcceleratorObjectProjectionRecord = {
  schema: typeof ACCELERATOR_OBJECT_PROJECTION_SCHEMA;
  version: typeof ACCELERATOR_OBJECT_PROJECTION_VERSION;
  projectionId: string;
  channel: AcceleratorObjectProjectionChannel;
  tenantId: string;
  portalId: string | null;
  dataPlaneId?: string | null;
  runtimeScopeId?: string | null;
  projectionTargetId?: string | null;
  projectionTargetKind?: string | null;
  sourceEventId: string;
  objectId: string;
  primitiveRunId: string;
  releaseId: string;
  status: AcceleratorObjectProjectionStatus;
  freshnessAt: string;
  staleAt: string | null;
  failedAt: string | null;
  staleReason: string | null;
  outputRef: string | null;
};

export const ACCELERATOR_OBJECT_PROJECTION_CHANNEL_DEFINITIONS = [{
  channel: "object_projection.pack",
  consumers: ["ui", "ai", "worker"],
}, {
  channel: "object_projection.widget",
  consumers: ["ui", "ai"],
}, {
  channel: "object_projection.app_runtime",
  consumers: ["ui", "worker"],
}, {
  channel: "object_projection.mcp_resource",
  consumers: ["mcp", "ai"],
}, {
  channel: "object_projection.vector_chunk",
  consumers: ["vector", "ai"],
}, {
  channel: "object_projection.block_pocket",
  consumers: ["ai", "mcp"],
}, {
  channel: "object_projection.records",
  consumers: ["ui", "worker"],
}, {
  channel: "object_projection.notification",
  consumers: ["notification", "worker"],
}, {
  channel: "object_projection.external_writeback",
  consumers: ["worker"],
}, {
  channel: "object_projection.report_artifact",
  consumers: ["ui", "ai", "worker"],
}, {
  channel: "object_projection.workflow_task",
  consumers: ["worker", "notification"],
}, {
  channel: "object_projection.customer_vector_index",
  consumers: ["vector", "ai"],
}, {
  channel: "object_projection.customer_app_state",
  consumers: ["ui", "worker"],
}] as const satisfies readonly {
  channel: AcceleratorObjectProjectionChannel;
  consumers: readonly AcceleratorObjectProjectionConsumer[];
}[];

export function listAcceleratorObjectProjectionChannels() {
  return [...ACCELERATOR_OBJECT_PROJECTION_CHANNEL_DEFINITIONS];
}

export function buildAcceleratorProjectionEffect(args: {
  channel: AcceleratorObjectProjectionChannel;
  reason: string;
  freshnessTtlSeconds?: number;
}): AcceleratorProjectionEffect {
  return {
    effectId: `projection_effect_${hashAcceleratorPrimitiveValue(args).slice(0, 24)}`,
    channel: args.channel,
    reason: args.reason,
    target: PROJECTION_TARGETS[args.channel],
    freshnessTtlSeconds: args.freshnessTtlSeconds ?? 900,
    requiredLineage: ["source_event", "portal_object", "primitive_run", "release"],
  };
}

const PROJECTION_TARGETS: Record<AcceleratorObjectProjectionChannel, AcceleratorProjectionEffect["target"]> = {
  "object_projection.pack": "pack",
  "object_projection.widget": "widget",
  "object_projection.app_runtime": "app_runtime",
  "object_projection.mcp_resource": "mcp",
  "object_projection.vector_chunk": "vector",
  "object_projection.block_pocket": "block_pocket",
  "object_projection.records": "records",
  "object_projection.notification": "notification",
  "object_projection.external_writeback": "external_writeback",
  "object_projection.report_artifact": "report_artifact",
  "object_projection.workflow_task": "workflow_task",
  "object_projection.customer_vector_index": "customer_vector_index",
  "object_projection.customer_app_state": "customer_app_state",
};

export function buildAcceleratorObjectProjectionRecord(args: {
  channel: AcceleratorObjectProjectionChannel;
  tenantId: string;
  portalId?: string | null;
  dataPlaneId?: string | null;
  runtimeScopeId?: string | null;
  projectionTargetId?: string | null;
  projectionTargetKind?: string | null;
  sourceEventId: string;
  objectId: string;
  primitiveRunId: string;
  releaseId: string;
  status?: AcceleratorObjectProjectionStatus;
  freshnessAt?: string | null;
  outputRef?: string | null;
  staleReason?: string | null;
}) {
  const freshnessAt = args.freshnessAt ?? new Date().toISOString();
  const status = args.status ?? "pending";
  const hash = hashAcceleratorPrimitiveValue({
    channel: args.channel,
    sourceEventId: args.sourceEventId,
    objectId: args.objectId,
    outputRef: args.outputRef ?? null,
    primitiveRunId: args.primitiveRunId,
    releaseId: args.releaseId,
  });

  return {
    schema: ACCELERATOR_OBJECT_PROJECTION_SCHEMA,
    version: ACCELERATOR_OBJECT_PROJECTION_VERSION,
    projectionId: `object_projection_${hash.slice(0, 32)}`,
    channel: args.channel,
    tenantId: args.tenantId,
    portalId: args.portalId ?? null,
    dataPlaneId: args.dataPlaneId ?? null,
    runtimeScopeId: args.runtimeScopeId ?? null,
    projectionTargetId: args.projectionTargetId ?? null,
    projectionTargetKind: args.projectionTargetKind ?? null,
    sourceEventId: args.sourceEventId,
    objectId: args.objectId,
    primitiveRunId: args.primitiveRunId,
    releaseId: args.releaseId,
    status,
    freshnessAt,
    staleAt: status === "stale" ? freshnessAt : null,
    failedAt: status === "failed" ? freshnessAt : null,
    staleReason: args.staleReason ?? null,
    outputRef: args.outputRef ?? null,
  } satisfies AcceleratorObjectProjectionRecord;
}

export function buildAcceleratorProjectionCitation(record: AcceleratorObjectProjectionRecord) {
  return {
    sourceEventId: record.sourceEventId,
    objectId: record.objectId,
    primitiveRunId: record.primitiveRunId,
    releaseId: record.releaseId,
    projectionId: record.projectionId,
    channel: record.channel,
    runtimeScopeId: record.runtimeScopeId ?? null,
    projectionTargetId: record.projectionTargetId ?? null,
    projectionTargetKind: record.projectionTargetKind ?? null,
  };
}
