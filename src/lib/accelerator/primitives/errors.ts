import type { AcceleratorDerivedProjectionKind } from "./projection-status";
import { markAcceleratorProjectionStale, type AcceleratorProjectionStatusRecord } from "./projection-status";

export const ACCELERATOR_PRIMITIVE_ERROR_SCHEMA = "accelerator.primitive_error_semantics";
export const ACCELERATOR_PRIMITIVE_ERROR_VERSION = 1;

export type AcceleratorPrimitiveErrorClass =
  | "validation"
  | "policy"
  | "conflict"
  | "resource"
  | "timeout"
  | "projection"
  | "vector"
  | "mcp"
  | "unknown";

export const ACCELERATOR_PRIMITIVE_ERROR_CLASSES: readonly AcceleratorPrimitiveErrorClass[] = [
  "validation",
  "policy",
  "conflict",
  "resource",
  "timeout",
  "projection",
  "vector",
  "mcp",
  "unknown",
];

export function buildAcceleratorPrimitiveErrorSemantics(args: {
  errorClass: AcceleratorPrimitiveErrorClass;
  primitiveId: string;
  blockRunId?: string | null;
  retryableErrorClasses?: readonly string[];
  message?: string | null;
}) {
  const retryable = args.retryableErrorClasses?.includes(args.errorClass)
    ?? ["resource", "timeout", "projection", "vector", "mcp"].includes(args.errorClass);
  return {
    schema: ACCELERATOR_PRIMITIVE_ERROR_SCHEMA,
    version: ACCELERATOR_PRIMITIVE_ERROR_VERSION,
    primitiveId: args.primitiveId,
    blockRunId: args.blockRunId ?? null,
    errorClass: args.errorClass,
    retryable,
    productState: retryable ? "retrying_or_stale" : "requires_user_or_policy_action",
    message: args.message ?? null,
  };
}

export function buildAcceleratorProjectionStaleMarker(args: {
  projection: AcceleratorProjectionStatusRecord;
  projectionKind?: AcceleratorDerivedProjectionKind | null;
  reason: string;
  errorClass: AcceleratorPrimitiveErrorClass;
  message?: string | null;
  failedAt?: string | null;
}) {
  const stale = markAcceleratorProjectionStale(args.projection, {
    reason: args.reason,
    failedAt: args.failedAt ?? null,
    errorClass: args.errorClass,
    errorMessage: args.message ?? null,
  });
  return {
    schema: "accelerator.projection_stale_marker",
    version: 1,
    projectionId: stale.projectionId,
    projectionKind: args.projectionKind ?? stale.projectionKind,
    sourcePrimitiveRunId: stale.sourcePrimitiveRunId,
    releaseId: stale.releaseId,
    visibleState: "stale",
    reason: args.reason,
    errorClass: args.errorClass,
    retryable: buildAcceleratorPrimitiveErrorSemantics({
      primitiveId: `${stale.projectionKind}.projection`,
      errorClass: args.errorClass,
    }).retryable,
  };
}
