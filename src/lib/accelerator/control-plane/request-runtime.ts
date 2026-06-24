import {
  parseAcceleratorPrimitiveSchema,
  type AcceleratorPrimitiveHandler,
} from "@/lib/accelerator/primitives";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import type {
  AcceleratorControlPlaneStore,
  AcceleratorRequestBlock,
  AcceleratorRequestChannel,
  AcceleratorRequestCompletion,
  AcceleratorRequestRecord,
  ControlPlaneScope,
} from "./contracts";

type RequestPrimitiveHandlerMap = Record<string, AcceleratorPrimitiveHandler<Record<string, unknown>, Record<string, unknown>>>;

export function createAcceleratorRequestPrimitiveHandlers(args: {
  store: () => AcceleratorControlPlaneStore;
  now: () => string;
}): RequestPrimitiveHandlerMap {
  return {
    "accelerator.request.create": (input) => createRequest(args.store(), input, args.now),
    "accelerator.request.dispatch": (input) => dispatchRequest(args.store(), input, args.now),
    "accelerator.request.capture_response": (input) => captureRequestResponse(args.store(), input, args.now),
    "accelerator.request.evaluate_completion": (input) => evaluateRequestCompletion(args.store(), input, args.now),
  };
}

async function createRequest(
  store: AcceleratorControlPlaneStore,
  input: unknown,
  now: () => string,
) {
  const parsed = parseInput("accelerator.request.create.input", input);
  const createdAt = now();
  const request: AcceleratorRequestRecord = {
    schema: "accelerator.request",
    version: 1,
    requestId: `request_${hashAcceleratorPrimitiveValue(parsed).slice(0, 32)}`,
    ...scopeOf(parsed),
    objectId: readRequiredString(parsed.objectId, "objectId"),
    requesterId: readString(parsed.requesterId),
    ownerId: readString(parsed.ownerId),
    status: "created",
    dueAt: readString(parsed.dueAt),
    blocks: readRequestBlocks(parsed.blocks),
    policy: readRecord(parsed.policy),
    createdAt,
    updatedAt: createdAt,
  };
  await store.recordRequest(request);
  return parseOutput("accelerator.request.create.output", {
    ...scopeOf(parsed),
    requestId: request.requestId,
    status: request.status,
    blockCount: request.blocks.length,
    createdAt,
  });
}

async function dispatchRequest(
  store: AcceleratorControlPlaneStore,
  input: unknown,
  now: () => string,
) {
  const parsed = parseInput("accelerator.request.dispatch.input", input);
  const requestId = readRequiredString(parsed.requestId, "requestId");
  const scheduledAt = readString(parsed.scheduledAt);
  const request = await requireRequest(store, requestId);
  const dispatchedAt = scheduledAt ? null : now();
  const dispatchId = `dispatch_${hashAcceleratorPrimitiveValue(parsed).slice(0, 32)}`;
  await store.recordDispatch({
    schema: "accelerator.request_dispatch",
    version: 1,
    dispatchId,
    requestId,
    ...scopeOf(parsed),
    channel: readRequestChannel(parsed.channel),
    recipient: readRequiredString(parsed.recipient, "recipient"),
    status: dispatchedAt ? "sent" : "queued",
    scheduledAt,
    dispatchedAt,
  });
  await store.recordRequest({ ...request, status: "dispatched", updatedAt: dispatchedAt ?? scheduledAt ?? now() });
  return parseOutput("accelerator.request.dispatch.output", {
    ...scopeOf(parsed),
    requestId,
    dispatchId,
    status: dispatchedAt ? "sent" : "queued",
    channel: readRequestChannel(parsed.channel),
    dispatchedAt,
  });
}

async function captureRequestResponse(
  store: AcceleratorControlPlaneStore,
  input: unknown,
  now: () => string,
) {
  const parsed = parseInput("accelerator.request.capture_response.input", input);
  const requestId = readRequiredString(parsed.requestId, "requestId");
  const request = await requireRequest(store, requestId);
  const capturedAt = now();
  const responseId = readString(parsed.responseId) ?? `response_${hashAcceleratorPrimitiveValue(parsed).slice(0, 32)}`;
  const sourceEventId = `source_event_${hashAcceleratorPrimitiveValue({
    requestId,
    responseId,
    payload: parsed.payload,
    rawPayloadRef: parsed.rawPayloadRef,
  }).slice(0, 32)}`;
  await store.recordResponse({
    schema: "accelerator.request_response",
    version: 1,
    responseId,
    requestId,
    ...scopeOf(parsed),
    sourceEventId,
    respondentId: readString(parsed.respondentId),
    payload: readRecord(parsed.payload),
    capturedAt,
  });
  await store.recordRequest({ ...request, status: "partially_completed", updatedAt: capturedAt });
  return parseOutput("accelerator.request.capture_response.output", {
    ...scopeOf(parsed),
    requestId,
    responseId,
    sourceEventId,
    capturedAt,
  });
}

async function evaluateRequestCompletion(
  store: AcceleratorControlPlaneStore,
  input: unknown,
  now: () => string,
) {
  const parsed = parseInput("accelerator.request.evaluate_completion.input", input);
  const requestId = readRequiredString(parsed.requestId, "requestId");
  const request = await requireRequest(store, requestId);
  const responses = await store.listResponses(requestId);
  const missingBlockIds = request.blocks
    .filter((block) => block.required && !responses.some((response) => responseSatisfiesBlock(response.payload, block)))
    .map((block) => block.blockId);
  const staleEvidenceKeys = readStringArray(readRecord(parsed.policy).staleEvidenceKeys);
  const status = completionStatus({ missingBlockIds, staleEvidenceKeys });
  const completion: AcceleratorRequestCompletion = {
    schema: "accelerator.request_completion",
    version: 1,
    requestId: request.requestId,
    ...scopeOf(parsed),
    status,
    missingBlockIds,
    staleEvidenceKeys,
    nextAction: status === "completed" ? "none" : status === "operator_review_required" ? "operator_review" : "nudge",
    evaluatedAt: readString(parsed.freshnessAt) ?? now(),
  };
  await store.recordCompletion(completion);
  await store.recordRequest({ ...request, status: completion.status, updatedAt: completion.evaluatedAt });
  return parseOutput("accelerator.request.evaluate_completion.output", completion);
}

async function requireRequest(store: AcceleratorControlPlaneStore, requestId: string) {
  const request = await store.readRequest(requestId);
  if (!request) throw new Error(`Control-plane request not found: ${requestId}`);
  return request;
}

function parseInput(schemaName: string, input: unknown) {
  return parseAcceleratorPrimitiveSchema(schemaName, input) as Record<string, unknown>;
}

function parseOutput(schemaName: string, output: unknown) {
  return parseAcceleratorPrimitiveSchema(schemaName, output) as Record<string, unknown>;
}

function scopeOf(value: Record<string, unknown>): ControlPlaneScope {
  return {
    tenantId: readRequiredString(value.tenantId, "tenantId"),
    portalId: readRequiredString(value.portalId, "portalId"),
    releaseId: readRequiredString(value.releaseId, "releaseId"),
  };
}

function completionStatus(args: {
  missingBlockIds: readonly string[];
  staleEvidenceKeys: readonly string[];
}): AcceleratorRequestCompletion["status"] {
  if (args.staleEvidenceKeys.length > 0) return "stale";
  if (args.missingBlockIds.length > 0) return "partially_completed";
  return "completed";
}

function responseSatisfiesBlock(payload: Record<string, unknown>, block: AcceleratorRequestBlock) {
  return Boolean(payload[block.blockId] ?? (block.evidenceKey ? payload[block.evidenceKey] : null));
}

const REQUEST_BLOCK_TYPES = [
  "question",
  "upload",
  "embedded_request",
  "acknowledgement",
] as const;

const REQUEST_CHANNELS = [
  "email",
  "portal_notification",
  "slack",
  "discord",
  "webhook",
] as const;

function readRequestBlocks(value: unknown): AcceleratorRequestBlock[] {
  if (!Array.isArray(value)) throw new Error("Control-plane primitive missing request blocks.");
  return value.map((entry, index) => {
    const record = readRecord(entry);
    return {
      blockId: readRequiredString(record.blockId, `blocks[${index}].blockId`),
      blockType: readEnum(record.blockType, REQUEST_BLOCK_TYPES, `blocks[${index}].blockType`),
      prompt: readRequiredString(record.prompt, `blocks[${index}].prompt`),
      required: typeof record.required === "boolean" ? record.required : true,
      evidenceKey: readString(record.evidenceKey),
    };
  });
}

function readRequestChannel(value: unknown): AcceleratorRequestChannel {
  return readEnum(value, REQUEST_CHANNELS, "channel");
}

function readString(value: unknown) {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function readRequiredString(value: unknown, label: string) {
  const text = readString(value);
  if (!text) throw new Error(`Control-plane primitive missing ${label}.`);
  return text;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function readStringArray(value: unknown) {
  return Array.isArray(value)
    ? value.filter((entry): entry is string => typeof entry === "string")
    : [];
}

function readEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  label: string,
): T {
  if (typeof value === "string" && allowed.includes(value as T)) return value as T;
  throw new Error(`Control-plane primitive has invalid ${label}.`);
}
