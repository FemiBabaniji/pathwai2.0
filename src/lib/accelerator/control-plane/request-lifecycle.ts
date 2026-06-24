import {
  AcceleratorPrimitiveRuntime,
  type AcceleratorPrimitiveActor,
  type AcceleratorPrimitiveRunRecord,
  type AcceleratorPrimitiveRunStore,
  type AcceleratorPrimitiveScope,
} from "@/lib/accelerator/primitives";
import type {
  AcceleratorControlPlaneStore,
  AcceleratorRequestBlock,
  AcceleratorRequestChannel,
  ControlPlaneScope,
} from "./contracts";
import { registerAcceleratorControlPlanePrimitiveHandlers } from "./runtime";

export type AcceleratorRequestLifecycleResponseSource =
  | "portal_form"
  | "portal_upload"
  | "webhook"
  | "message"
  | "manual";

export type AcceleratorRequestLifecycleRunInput = {
  store: AcceleratorControlPlaneStore;
  actor: AcceleratorPrimitiveActor;
  runtimeScope: AcceleratorPrimitiveScope;
  scope: ControlPlaneScope;
  objectId: string;
  requesterId?: string | null;
  ownerId?: string | null;
  dueAt?: string | null;
  blocks: readonly AcceleratorRequestBlock[];
  dispatch?: {
    channel: AcceleratorRequestChannel;
    recipient: string;
    scheduledAt?: string | null;
  } | null;
  response?: {
    sourceKind: AcceleratorRequestLifecycleResponseSource;
    respondentId?: string | null;
    payload: Record<string, unknown>;
    rawPayloadRef?: string | null;
  } | null;
  evaluatePolicy?: Record<string, unknown> | null;
  runtime?: AcceleratorPrimitiveRuntime | null;
  runStore?: AcceleratorPrimitiveRunStore | null;
  now?: () => string;
};

export type AcceleratorRequestLifecycleRunResult = {
  schema: "accelerator.request_lifecycle_run";
  version: 1;
  requestId: string;
  dispatchId: string | null;
  sourceEventId: string | null;
  completionStatus: string;
  nextAction: string | null;
  missingBlockIds: readonly string[];
  staleEvidenceKeys: readonly string[];
  timelineEventCount: number;
  primitiveRuns: readonly Pick<AcceleratorPrimitiveRunRecord, "primitiveId" | "runId" | "status">[];
};

export async function runAcceleratorRequestLifecyclePrimitives(
  args: AcceleratorRequestLifecycleRunInput,
): Promise<AcceleratorRequestLifecycleRunResult> {
  const runtime = args.runtime ?? new AcceleratorPrimitiveRuntime();
  const capturedRuns: AcceleratorPrimitiveRunRecord[] = [];
  registerAcceleratorControlPlanePrimitiveHandlers({ runtime, store: args.store, now: args.now });
  const runStore = wrapRunStore(args.runStore ?? null, capturedRuns);
  const runPrimitive = (primitiveId: string, input: Record<string, unknown>) => (
    runtime.run<Record<string, unknown>, Record<string, unknown>>({
      primitiveId,
      actor: args.actor,
      scope: args.runtimeScope,
      input,
      store: runStore,
    })
  );

  const request = await runPrimitive("accelerator.request.create", {
    ...args.scope,
    objectId: args.objectId,
    requesterId: args.requesterId ?? null,
    ownerId: args.ownerId ?? null,
    dueAt: args.dueAt ?? null,
    blocks: args.blocks,
  });
  const requestId = readString(request.requestId, "requestId");
  const dispatch = args.dispatch
    ? await runPrimitive("accelerator.request.dispatch", {
        ...args.scope,
        requestId,
        channel: args.dispatch.channel,
        recipient: args.dispatch.recipient,
        scheduledAt: args.dispatch.scheduledAt ?? null,
      })
    : null;
  const response = args.response
    ? await runPrimitive("accelerator.request.capture_response", {
        ...args.scope,
        requestId,
        sourceKind: args.response.sourceKind,
        respondentId: args.response.respondentId ?? null,
        payload: args.response.payload,
        rawPayloadRef: args.response.rawPayloadRef ?? null,
      })
    : null;
  const completion = await runPrimitive("accelerator.request.evaluate_completion", {
    ...args.scope,
    requestId,
    policy: args.evaluatePolicy ?? {},
  });
  const timeline = await runPrimitive("accelerator.lineage.read_timeline", {
    ...args.scope,
    requestId,
  });

  return {
    schema: "accelerator.request_lifecycle_run",
    version: 1,
    requestId,
    dispatchId: readNullableString(dispatch?.dispatchId),
    sourceEventId: readNullableString(response?.sourceEventId),
    completionStatus: readString(completion.status, "completion.status"),
    nextAction: readNullableString(completion.nextAction),
    missingBlockIds: readStringArray(completion.missingBlockIds),
    staleEvidenceKeys: readStringArray(completion.staleEvidenceKeys),
    timelineEventCount: readNumber(timeline.eventCount),
    primitiveRuns: capturedRuns
      .filter((record) => record.status === "succeeded")
      .map(({ primitiveId, runId, status }) => ({ primitiveId, runId, status })),
  };
}

function wrapRunStore(
  runStore: AcceleratorPrimitiveRunStore | null,
  capturedRuns: AcceleratorPrimitiveRunRecord[],
): AcceleratorPrimitiveRunStore {
  return {
    ...(runStore?.readIdempotentRun
      ? { readIdempotentRun: (key: string) => runStore.readIdempotentRun?.(key) ?? null }
      : {}),
    rememberIdempotency: async (key, inputHash, runId) => {
      await runStore?.rememberIdempotency(key, inputHash, runId);
    },
    recordRun: async (record) => {
      capturedRuns.push(record);
      await runStore?.recordRun(record);
    },
  };
}

function readString(value: unknown, label: string) {
  if (typeof value === "string" && value.length > 0) return value;
  throw new Error(`Request lifecycle primitive result missing ${label}.`);
}

function readNullableString(value: unknown) {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function readStringArray(value: unknown) {
  return Array.isArray(value)
    ? value.filter((entry): entry is string => typeof entry === "string")
    : [];
}

function readNumber(value: unknown) {
  return typeof value === "number" ? value : 0;
}
