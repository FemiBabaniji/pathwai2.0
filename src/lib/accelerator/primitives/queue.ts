import type { KnownQueueJobName, QueueJobPayload } from "@/lib/queue/types";
import type { AcceleratorPrimitiveHandlerContext } from "./runtime";
import { hashAcceleratorPrimitiveValue } from "./stable-hash";

export const ACCELERATOR_PRIMITIVE_QUEUE_PAYLOAD_SCHEMA = "accelerator.primitive_queue_payload";
export const ACCELERATOR_PRIMITIVE_QUEUE_PAYLOAD_VERSION = 1;

export type AcceleratorPrimitiveQueueMetadata = {
  schema: typeof ACCELERATOR_PRIMITIVE_QUEUE_PAYLOAD_SCHEMA;
  version: typeof ACCELERATOR_PRIMITIVE_QUEUE_PAYLOAD_VERSION;
  primitiveId: string;
  primitiveRunId: string;
  workflowRunId: string | null;
  releaseId: string;
  inputHash: string;
  idempotencyKey: string;
  policyDecisionId: string;
  enqueuedAt: string;
};

export type AcceleratorPrimitiveQueueContext = Pick<
  AcceleratorPrimitiveHandlerContext,
  "runId" | "contract" | "release" | "inputHash" | "idempotencyKey" | "policy"
> & Partial<Pick<AcceleratorPrimitiveHandlerContext, "actor" | "scope" | "cacheTags" | "observability">>;

export function buildAcceleratorPrimitiveQueueMetadata(args: {
  context: AcceleratorPrimitiveQueueContext;
  workflowRunId?: string | null;
  enqueuedAt?: string | null;
}): AcceleratorPrimitiveQueueMetadata {
  return {
    schema: ACCELERATOR_PRIMITIVE_QUEUE_PAYLOAD_SCHEMA,
    version: ACCELERATOR_PRIMITIVE_QUEUE_PAYLOAD_VERSION,
    primitiveId: args.context.contract.primitiveId,
    primitiveRunId: args.context.runId,
    workflowRunId: args.workflowRunId ?? null,
    releaseId: args.context.release.releaseId,
    inputHash: args.context.inputHash,
    idempotencyKey: args.context.idempotencyKey,
    policyDecisionId: args.context.policy.decisionId,
    enqueuedAt: args.enqueuedAt ?? new Date().toISOString(),
  };
}

export function wrapPrimitiveQueuePayload<Name extends KnownQueueJobName>(
  payload: QueueJobPayload<Name>,
  metadata: AcceleratorPrimitiveQueueMetadata,
): QueueJobPayload<Name> & { _primitiveQueue: AcceleratorPrimitiveQueueMetadata } {
  return {
    ...payload,
    _primitiveQueue: metadata,
  };
}

export function buildAcceleratorPrimitiveQueueIdempotencyKey(args: {
  primitiveId: string;
  tenantId: string;
  portalId?: string | null;
  actorId?: string | null;
  sourceEventId?: string | null;
  input?: unknown;
}) {
  const source = args.sourceEventId ?? hashAcceleratorPrimitiveValue(args.input ?? null);
  return [
    args.primitiveId,
    args.tenantId,
    args.portalId ?? "global",
    args.actorId ?? "system",
    source,
  ].join(":");
}

export function buildPrimitiveDeadLetterReplayJob(args: {
  jobId: string;
  jobName: KnownQueueJobName;
  primitiveId: string;
  releaseId: string;
  workflowRunId?: string | null;
  inputHash?: string | null;
  payload: Record<string, unknown>;
  reason: string;
}) {
  return {
    replayOfJobId: args.jobId,
    replayJobName: args.jobName,
    primitiveId: args.primitiveId,
    releaseId: args.releaseId,
    workflowRunId: args.workflowRunId ?? null,
    inputHash: args.inputHash ?? null,
    replayReason: args.reason,
    payloadHash: hashAcceleratorPrimitiveValue(args.payload),
    requestedAt: new Date().toISOString(),
  };
}
