import type {
  AcceleratorReleaseGraph,
  AcceleratorReleaseGraphNode,
} from "@/lib/accelerator/state-engine";
import {
  AcceleratorPrimitiveRuntime,
  parseAcceleratorPrimitiveSchema,
  type AcceleratorPrimitiveHandler,
} from "@/lib/accelerator/primitives";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import type {
  AcceleratorControlPlaneStore,
  ControlPlaneScope,
} from "./contracts";
import { createAcceleratorRequestPrimitiveHandlers } from "./request-runtime";

type ControlPlanePrimitiveHandlerMap = Record<string, AcceleratorPrimitiveHandler<Record<string, unknown>, Record<string, unknown>>>;

export function registerAcceleratorControlPlanePrimitiveHandlers(args: {
  runtime: AcceleratorPrimitiveRuntime;
  store?: AcceleratorControlPlaneStore | null;
  now?: () => string;
}) {
  const handlers = createAcceleratorControlPlanePrimitiveHandlers({
    store: args.store ?? null,
    now: args.now,
  });
  for (const [primitiveId, handler] of Object.entries(handlers)) {
    args.runtime.register(primitiveId, handler);
  }
  return handlers;
}

export function createAcceleratorControlPlanePrimitiveHandlers(args: {
  store?: AcceleratorControlPlaneStore | null;
  now?: () => string;
}): ControlPlanePrimitiveHandlerMap {
  const now = args.now ?? (() => new Date().toISOString());
  const store = () => assertControlPlaneStore(args.store ?? null);

  return {
    "accelerator.release.bind_graph": (input) => bindReleaseGraph(store(), input, now),
    "accelerator.projection.materialize_outbox": (input) => materializeOutbox(store(), input, now),
    "accelerator.snapshot.read_runtime": (input) => readRuntimeSnapshot(store(), input),
    "accelerator.lineage.read_timeline": (input) => readLineageTimeline(store(), input),
    ...createAcceleratorRequestPrimitiveHandlers({ store, now }),
  };
}

async function bindReleaseGraph(
  store: AcceleratorControlPlaneStore,
  input: unknown,
  now: () => string,
) {
  const parsed = parseInput("accelerator.release.bind_graph.input", input);
  const boundAt = now();
  const graphHash = readRequiredString(parsed.graphHash, "graphHash");
  const manifestHash = readRequiredString(parsed.manifestHash, "manifestHash");
  const releaseGraph: AcceleratorReleaseGraph = {
    schema: "accelerator.release_graph",
    version: 1,
    releaseGraphId: readString(parsed.releaseGraphId) ?? `release_graph_${graphHash.slice(0, 32)}`,
    ...scopeOf(parsed),
    nodes: readReleaseGraphNodes(parsed.nodes),
    boundAt,
  };
  await store.recordReleaseGraphBinding({
    releaseGraph,
    graphHash,
    manifestHash,
    compatibility: readRecord(parsed.compatibility),
  });
  return parseOutput("accelerator.release.bind_graph.output", {
    ...scopeOf(parsed),
    releaseGraphId: releaseGraph.releaseGraphId,
    graphHash,
    manifestHash,
    nodeCount: releaseGraph.nodes.length,
    boundAt,
  });
}

async function materializeOutbox(
  store: AcceleratorControlPlaneStore,
  input: unknown,
  now: () => string,
) {
  const parsed = parseInput("accelerator.projection.materialize_outbox.input", input);
  const freshnessAt = now();
  const scope = scopeOf(parsed);
  const outbox = await store.listProjectionOutbox(scope);
  const limited = outbox.slice(0, readNumber(parsed.limit) ?? outbox.length);
  const transitions = limited.map((item) => ({
    schema: "accelerator.runtime_state_transition" as const,
    version: 1 as const,
    transitionId: `transition_${hashAcceleratorPrimitiveValue({
      outboxItemId: item.outboxItemId,
      releaseId: item.releaseId,
      primitiveRunId: item.primitiveRunId,
    }).slice(0, 32)}`,
    transitionType: "projection.materialized" as const,
    tenantId: scope.tenantId,
    portalId: scope.portalId,
    releaseId: scope.releaseId,
    sourceEventId: item.sourceEventId,
    objectId: item.objectId,
    primitiveRunId: item.primitiveRunId,
    occurredAt: freshnessAt,
    metadata: { outboxItemId: item.outboxItemId, businessFunctionId: item.businessFunctionId },
  }));
  for (const transition of transitions) await store.recordRuntimeTransition(transition);
  return parseOutput("accelerator.projection.materialize_outbox.output", {
    ...scopeOf(parsed),
    materializedCount: limited.length,
    projectionIds: limited.map((item) => `projection:${item.outboxItemId}`),
    transitionIds: transitions.map((transition) => transition.transitionId),
    freshnessAt,
  });
}

async function readRuntimeSnapshot(store: AcceleratorControlPlaneStore, input: unknown) {
  const parsed = parseInput("accelerator.snapshot.read_runtime.input", input);
  const snapshot = await store.readRuntimeSnapshot(scopeOf(parsed));
  return parseOutput("accelerator.snapshot.read_runtime.output", {
    ...scopeOf(parsed),
    objectCount: snapshot?.objects.length ?? 0,
    sourceEventCount: snapshot?.sourceEvents.length ?? 0,
    projectionCount: snapshot?.projections.length ?? 0,
    transitionCount: snapshot?.transitions.length ?? 0,
  });
}

async function readLineageTimeline(store: AcceleratorControlPlaneStore, input: unknown) {
  const parsed = parseInput("accelerator.lineage.read_timeline.input", input);
  const requestId = readString(parsed.requestId);
  const objectId = readString(parsed.objectId);
  const since = readString(parsed.since);
  const until = readString(parsed.until);
  const events = (await store.listLineageEvents(scopeOf(parsed)))
    .filter((event) => !requestId || event.parentLatch === requestId || event.childLatch === requestId)
    .filter((event) => !objectId || event.parentLatch === objectId || event.childLatch === objectId)
    .filter((event) => !since || event.occurredAt >= since)
    .filter((event) => !until || event.occurredAt <= until);
  return parseOutput("accelerator.lineage.read_timeline.output", {
    ...scopeOf(parsed),
    eventCount: events.length,
    events,
  });
}

function assertControlPlaneStore(store: AcceleratorControlPlaneStore | null) {
  if (!store) throw new Error("Control-plane primitive execution requires a control-plane store.");
  return store;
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

const RELEASE_GRAPH_NODE_TYPES = [
  "solution_release",
  "portal_blueprint_release",
  "primitive_release",
  "business_function",
  "object_schema",
  "source_mapping",
  "connector_binding",
  "widget_projection_contract",
  "mcp_resource",
] as const;

function readReleaseGraphNodes(value: unknown): AcceleratorReleaseGraphNode[] {
  if (!Array.isArray(value)) throw new Error("Control-plane primitive missing release graph nodes.");
  return value.map((entry, index) => {
    const record = readRecord(entry);
    return {
      nodeId: readRequiredString(record.nodeId, `nodes[${index}].nodeId`),
      nodeType: readEnum(record.nodeType, RELEASE_GRAPH_NODE_TYPES, `nodes[${index}].nodeType`),
      ref: readRequiredString(record.ref, `nodes[${index}].ref`),
      version: readRequiredString(record.version, `nodes[${index}].version`),
      metadata: readRecord(record.metadata),
    };
  });
}

function readEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  label: string,
): T {
  if (typeof value === "string" && allowed.includes(value as T)) return value as T;
  throw new Error(`Control-plane primitive has invalid ${label}.`);
}

function readString(value: unknown) {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function readRequiredString(value: unknown, label: string) {
  const text = readString(value);
  if (!text) throw new Error(`Control-plane primitive missing ${label}.`);
  return text;
}

function readNumber(value: unknown) {
  return typeof value === "number" ? value : null;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}
