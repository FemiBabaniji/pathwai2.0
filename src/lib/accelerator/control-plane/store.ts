import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import type {
  AcceleratorProjectionOutboxItem,
  AcceleratorRuntimeStateTransition,
  PortalRuntimeSnapshot,
} from "@/lib/accelerator/state-engine";
import type {
  AcceleratorControlPlaneStore,
  AcceleratorLineageTimelineEvent,
  AcceleratorReleaseGraphBinding,
  AcceleratorRequestCompletion,
  AcceleratorRequestDispatch,
  AcceleratorRequestRecord,
  AcceleratorRequestResponse,
  ControlPlaneScope,
} from "./contracts";

type InMemoryControlState = {
  releaseBindings: Map<string, AcceleratorReleaseGraphBinding>;
  projectionOutbox: readonly AcceleratorProjectionOutboxItem[];
  runtimeSnapshot: PortalRuntimeSnapshot | null;
  runtimeTransitions: AcceleratorRuntimeStateTransition[];
  lineageEvents: AcceleratorLineageTimelineEvent[];
  requests: Map<string, AcceleratorRequestRecord>;
  dispatches: AcceleratorRequestDispatch[];
  responses: AcceleratorRequestResponse[];
  completions: Map<string, AcceleratorRequestCompletion>;
};

export function createInMemoryAcceleratorControlPlaneStore(args: {
  projectionOutbox?: readonly AcceleratorProjectionOutboxItem[] | null;
  runtimeSnapshot?: PortalRuntimeSnapshot | null;
} = {}): AcceleratorControlPlaneStore {
  const state: InMemoryControlState = {
    releaseBindings: new Map(),
    projectionOutbox: args.projectionOutbox ?? [],
    runtimeSnapshot: args.runtimeSnapshot ?? null,
    runtimeTransitions: [],
    lineageEvents: [],
    requests: new Map(),
    dispatches: [],
    responses: [],
    completions: new Map(),
  };

  return {
    ...releaseAndRuntimeMethods(state),
    ...lineageMethods(state),
    ...requestMethods(state),
  };
}

function releaseAndRuntimeMethods(state: InMemoryControlState) {
  return {
    recordReleaseGraphBinding: (binding: AcceleratorReleaseGraphBinding) => {
      state.releaseBindings.set(binding.releaseGraph.releaseId, binding);
      upsertLineageEvent(state, buildLineageEvent({
        scope: {
          tenantId: binding.releaseGraph.tenantId,
          portalId: binding.releaseGraph.portalId ?? "portal:unbound",
          releaseId: binding.releaseGraph.releaseId,
        },
        source: "release",
        summary: `Release graph bound with ${binding.releaseGraph.nodes.length} nodes.`,
        childLatch: binding.releaseGraph.releaseGraphId,
        metadata: { graphHash: binding.graphHash, manifestHash: binding.manifestHash },
        occurredAt: binding.releaseGraph.boundAt,
      }));
    },
    readReleaseGraphBinding: (releaseId: string) => state.releaseBindings.get(releaseId) ?? null,
    listProjectionOutbox: (scope: ControlPlaneScope) => state.projectionOutbox.filter((item) => matchesScope(item, scope)),
    recordRuntimeTransition: (transition: Parameters<AcceleratorControlPlaneStore["recordRuntimeTransition"]>[0]) => {
      const inserted = upsertBy(state.runtimeTransitions, transition, (entry) => entry.transitionId);
      if (!inserted) return;
      upsertLineageEvent(state, buildLineageEvent({
        scope: {
          tenantId: transition.tenantId,
          portalId: transition.portalId ?? "portal:unbound",
          releaseId: transition.releaseId,
        },
        source: "projection",
        summary: transition.transitionType,
        parentLatch: transition.primitiveRunId,
        childLatch: transition.objectId ?? transition.sourceEventId,
        metadata: transition.metadata,
        occurredAt: transition.occurredAt,
      }));
    },
    readRuntimeSnapshot: (scope: ControlPlaneScope) => {
      if (!state.runtimeSnapshot || !matchesScope(state.runtimeSnapshot, scope)) return null;
      return {
        ...state.runtimeSnapshot,
        transitions: [...state.runtimeSnapshot.transitions, ...state.runtimeTransitions.filter((transition) => matchesScope(transition, scope))],
      };
    },
  } satisfies Pick<
    AcceleratorControlPlaneStore,
    | "recordReleaseGraphBinding"
    | "readReleaseGraphBinding"
    | "listProjectionOutbox"
    | "recordRuntimeTransition"
    | "readRuntimeSnapshot"
  >;
}

function lineageMethods(state: InMemoryControlState) {
  return {
    recordLineageEvent: (event: AcceleratorLineageTimelineEvent) => {
      state.lineageEvents.push(event);
    },
    listLineageEvents: (scope: ControlPlaneScope) => state.lineageEvents
      .filter((event) => matchesScope(event, scope))
      .sort((a, b) => a.occurredAt.localeCompare(b.occurredAt)),
  } satisfies Pick<AcceleratorControlPlaneStore, "recordLineageEvent" | "listLineageEvents">;
}

function requestMethods(state: InMemoryControlState) {
  return {
    recordRequest: (request: AcceleratorRequestRecord) => recordRequest(state, request),
    readRequest: (requestId: string) => state.requests.get(requestId) ?? null,
    recordDispatch: (dispatch: AcceleratorRequestDispatch) => recordDispatch(state, dispatch),
    listDispatches: (requestId: string) => state.dispatches.filter((dispatch) => dispatch.requestId === requestId),
    recordResponse: (response: AcceleratorRequestResponse) => recordResponse(state, response),
    listResponses: (requestId: string) => state.responses.filter((response) => response.requestId === requestId),
    recordCompletion: (completion: AcceleratorRequestCompletion) => recordCompletion(state, completion),
    readCompletion: (requestId: string) => state.completions.get(requestId) ?? null,
  } satisfies Pick<
    AcceleratorControlPlaneStore,
    | "recordRequest"
    | "readRequest"
    | "recordDispatch"
    | "listDispatches"
    | "recordResponse"
    | "listResponses"
    | "recordCompletion"
    | "readCompletion"
  >;
}

function recordRequest(state: InMemoryControlState, request: AcceleratorRequestRecord) {
  const existing = state.requests.get(request.requestId);
  state.requests.set(request.requestId, request);
  if (existing?.status === request.status) return;
  upsertLineageEvent(state, buildLineageEvent({
    scope: request,
    source: "request",
    summary: `Request ${request.status}.`,
    parentLatch: request.objectId,
    childLatch: request.requestId,
    actorId: request.requesterId,
    metadata: { blockCount: request.blocks.length },
    occurredAt: request.updatedAt,
  }));
}

function recordDispatch(state: InMemoryControlState, dispatch: AcceleratorRequestDispatch) {
  const inserted = upsertBy(state.dispatches, dispatch, (entry) => entry.dispatchId);
  if (!inserted) return;
  upsertLineageEvent(state, buildLineageEvent({
    scope: dispatch,
    source: "request",
    summary: `Request dispatched through ${dispatch.channel}.`,
    parentLatch: dispatch.requestId,
    childLatch: dispatch.dispatchId,
    metadata: { recipient: dispatch.recipient, status: dispatch.status },
    occurredAt: dispatch.dispatchedAt ?? dispatch.scheduledAt ?? new Date().toISOString(),
  }));
}

function recordResponse(state: InMemoryControlState, response: AcceleratorRequestResponse) {
  const inserted = upsertBy(state.responses, response, (entry) => entry.responseId);
  if (!inserted) return;
  upsertLineageEvent(state, buildLineageEvent({
    scope: response,
    source: "request",
    summary: "Request response captured.",
    parentLatch: response.requestId,
    childLatch: response.responseId,
    actorId: response.respondentId,
    metadata: { sourceEventId: response.sourceEventId },
    occurredAt: response.capturedAt,
  }));
}

function recordCompletion(state: InMemoryControlState, completion: AcceleratorRequestCompletion) {
  state.completions.set(completion.requestId, completion);
  upsertLineageEvent(state, buildLineageEvent({
    scope: completion,
    source: "request",
    summary: `Request completion evaluated as ${completion.status}.`,
    parentLatch: completion.requestId,
    childLatch: completion.status,
    metadata: {
      missingBlockIds: completion.missingBlockIds,
      staleEvidenceKeys: completion.staleEvidenceKeys,
      nextAction: completion.nextAction,
    },
    occurredAt: completion.evaluatedAt,
  }));
}

function buildLineageEvent(args: {
  scope: ControlPlaneScope;
  source: AcceleratorLineageTimelineEvent["source"];
  summary: string;
  parentLatch?: string | null;
  childLatch?: string | null;
  actorId?: string | null;
  metadata?: Record<string, unknown>;
  occurredAt: string;
}): AcceleratorLineageTimelineEvent {
  return {
    schema: "accelerator.lineage_timeline_event",
    version: 1,
    eventId: `lineage_${hashAcceleratorPrimitiveValue(args).slice(0, 32)}`,
    tenantId: args.scope.tenantId,
    portalId: args.scope.portalId,
    releaseId: args.scope.releaseId,
    occurredAt: args.occurredAt,
    source: args.source,
    parentLatch: args.parentLatch ?? null,
    childLatch: args.childLatch ?? null,
    actorId: args.actorId ?? null,
    summary: args.summary,
    metadata: args.metadata ?? {},
  };
}

function matchesScope(value: Pick<ControlPlaneScope, "tenantId" | "releaseId"> & { portalId: string | null }, scope: ControlPlaneScope) {
  return value.tenantId === scope.tenantId
    && value.portalId === scope.portalId
    && value.releaseId === scope.releaseId;
}

function upsertLineageEvent(state: InMemoryControlState, event: AcceleratorLineageTimelineEvent) {
  upsertBy(state.lineageEvents, event, (entry) => entry.eventId);
}

function upsertBy<T>(items: T[], next: T, keyOf: (item: T) => string) {
  const key = keyOf(next);
  const index = items.findIndex((item) => keyOf(item) === key);
  if (index === -1) {
    items.push(next);
    return true;
  }
  items[index] = next;
  return false;
}
