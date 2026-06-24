import { hashAcceleratorPrimitiveValue } from "./stable-hash";

export const ACCELERATOR_PROJECTION_STATUS_SCHEMA = "accelerator.derived_projection_status";
export const ACCELERATOR_PROJECTION_STATUS_VERSION = 1;

export type AcceleratorDerivedProjectionKind = "pack" | "widget" | "vector" | "mcp" | "records";
export type AcceleratorDerivedProjectionStatus = "pending" | "applied" | "failed" | "stale";

export type AcceleratorProjectionStatusRecord = {
  schema: typeof ACCELERATOR_PROJECTION_STATUS_SCHEMA;
  version: typeof ACCELERATOR_PROJECTION_STATUS_VERSION;
  projectionId: string;
  projectionKind: AcceleratorDerivedProjectionKind;
  status: AcceleratorDerivedProjectionStatus;
  tenantId: string;
  portalId: string | null;
  resourceId: string;
  sourcePrimitiveRunId: string;
  sourceWorkflowRunId: string | null;
  sourceEventId: string | null;
  releaseId: string;
  inputHash: string | null;
  outputHash: string | null;
  errorClass: string | null;
  errorMessage: string | null;
  occurredAt: string | null;
  acceptedAt: string | null;
  indexedAt: string | null;
  staleReason: string | null;
};

export function buildAcceleratorProjectionStatusRecord(args: {
  projectionKind: AcceleratorDerivedProjectionKind;
  status?: AcceleratorDerivedProjectionStatus;
  tenantId: string;
  portalId?: string | null;
  resourceId: string;
  sourcePrimitiveRunId: string;
  sourceWorkflowRunId?: string | null;
  sourceEventId?: string | null;
  releaseId: string;
  inputHash?: string | null;
  outputHash?: string | null;
  errorClass?: string | null;
  errorMessage?: string | null;
  occurredAt?: string | null;
  acceptedAt?: string | null;
  indexedAt?: string | null;
  staleReason?: string | null;
}): AcceleratorProjectionStatusRecord {
  const projectionId = `projection:${hashAcceleratorPrimitiveValue({
    projectionKind: args.projectionKind,
    tenantId: args.tenantId,
    portalId: args.portalId ?? null,
    resourceId: args.resourceId,
    sourcePrimitiveRunId: args.sourcePrimitiveRunId,
    releaseId: args.releaseId,
  }).slice(0, 24)}`;

  return {
    schema: ACCELERATOR_PROJECTION_STATUS_SCHEMA,
    version: ACCELERATOR_PROJECTION_STATUS_VERSION,
    projectionId,
    projectionKind: args.projectionKind,
    status: args.status ?? "pending",
    tenantId: args.tenantId,
    portalId: args.portalId ?? null,
    resourceId: args.resourceId,
    sourcePrimitiveRunId: args.sourcePrimitiveRunId,
    sourceWorkflowRunId: args.sourceWorkflowRunId ?? null,
    sourceEventId: args.sourceEventId ?? null,
    releaseId: args.releaseId,
    inputHash: args.inputHash ?? null,
    outputHash: args.outputHash ?? null,
    errorClass: args.errorClass ?? null,
    errorMessage: args.errorMessage ?? null,
    occurredAt: args.occurredAt ?? null,
    acceptedAt: args.acceptedAt ?? null,
    indexedAt: args.indexedAt ?? null,
    staleReason: args.staleReason ?? null,
  };
}

export function buildAcceleratorProjectionStatusSet(args: {
  tenantId: string;
  portalId?: string | null;
  sourcePrimitiveRunId: string;
  sourceWorkflowRunId?: string | null;
  sourceEventId?: string | null;
  releaseId: string;
  inputHash?: string | null;
  occurredAt?: string | null;
  acceptedAt?: string | null;
}) {
  return ([
    ["pack", "resource.pack_store"],
    ["widget", "resource.pack_store"],
    ["vector", "resource.vector_store"],
    ["mcp", "resource.mcp_adapter"],
    ["records", "resource.portal_state_store"],
  ] as const).map(([projectionKind, resourceId]) => buildAcceleratorProjectionStatusRecord({
    projectionKind,
    resourceId,
    tenantId: args.tenantId,
    portalId: args.portalId ?? null,
    sourcePrimitiveRunId: args.sourcePrimitiveRunId,
    sourceWorkflowRunId: args.sourceWorkflowRunId ?? null,
    sourceEventId: args.sourceEventId ?? null,
    releaseId: args.releaseId,
    inputHash: args.inputHash ?? null,
    occurredAt: args.occurredAt ?? null,
    acceptedAt: args.acceptedAt ?? null,
  }));
}

export function markAcceleratorProjectionStale(
  record: AcceleratorProjectionStatusRecord,
  args: { reason: string; failedAt?: string | null; errorClass?: string | null; errorMessage?: string | null },
) {
  return {
    ...record,
    status: "stale" as const,
    indexedAt: args.failedAt ?? record.indexedAt,
    staleReason: args.reason,
    errorClass: args.errorClass ?? record.errorClass,
    errorMessage: args.errorMessage ?? record.errorMessage,
  };
}

export function markAcceleratorProjectionFailed(
  record: AcceleratorProjectionStatusRecord,
  args: { reason: string; failedAt?: string | null; errorClass?: string | null; errorMessage?: string | null },
) {
  return {
    ...record,
    status: "failed" as const,
    indexedAt: args.failedAt ?? record.indexedAt,
    staleReason: args.reason,
    errorClass: args.errorClass ?? record.errorClass,
    errorMessage: args.errorMessage ?? record.errorMessage,
  };
}
