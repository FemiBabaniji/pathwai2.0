import {
  AcceleratorPrimitiveRuntime,
  type AcceleratorPrimitiveActor,
  type AcceleratorPrimitiveRunRecord,
  type AcceleratorPrimitiveRunStore,
} from "@/lib/accelerator/primitives";
import {
  createInMemoryAcceleratorControlPlaneStore,
  registerAcceleratorControlPlanePrimitiveHandlers,
  type AcceleratorRequestBlock,
} from "@/lib/accelerator/control-plane";
import type {
  AcceleratorProjectionOutboxItem,
  PortalRuntimeSnapshot,
} from "@/lib/accelerator/state-engine";

export const CONTROL_PLANE_FIXTURE_SCOPE = {
  tenantId: "tenant_mipad",
  portalId: "portal_honoree_portfolio",
  releaseId: "release_control_plane_001",
} as const;

export const CONTROL_PLANE_FIXTURE = {
  tenant: "tenant_mipad",
  portal: "portal_honoree_portfolio",
  object: "member_honoree_001",
  request: "request_speaker_readiness_update",
  graphHash: "graph_control_plane_001",
  manifestHash: "manifest_control_plane_001",
  recipient: "ada.bello@example.mipad.local",
  responsePayload: {
    "speaker.topic": "Diaspora media and civic technology",
    "speaker.availableDate": "2026-09-24",
    "speaker.deck": "document://mipad/member_honoree_001/speaker-deck.pdf",
    "speaker.consent": true,
  },
} as const;

export const CONTROL_PLANE_FIXTURE_TIMESTAMPS = [
  "2026-05-16T15:00:00.000Z",
  "2026-05-16T15:01:00.000Z",
  "2026-05-16T15:02:00.000Z",
  "2026-05-16T15:03:00.000Z",
  "2026-05-16T15:04:00.000Z",
  "2026-05-16T15:05:00.000Z",
  "2026-05-16T15:06:00.000Z",
  "2026-05-16T15:07:00.000Z",
] as const;

export const CONTROL_PLANE_FIXTURE_BLOCKS: readonly AcceleratorRequestBlock[] = [{
  blockId: "speaker.topic",
  blockType: "question",
  prompt: "What speaker topic should be promoted?",
  required: true,
  evidenceKey: "speaker.topic",
}, {
  blockId: "speaker.availableDate",
  blockType: "question",
  prompt: "Which event date is the honoree available for?",
  required: true,
  evidenceKey: "speaker.availableDate",
}, {
  blockId: "speaker.deck",
  blockType: "upload",
  prompt: "Upload the speaker deck or briefing document.",
  required: true,
  evidenceKey: "speaker.deck",
}, {
  blockId: "speaker.consent",
  blockType: "acknowledgement",
  prompt: "Confirm the honoree consented to speaker promotion.",
  required: true,
  evidenceKey: "speaker.consent",
}];

export function createAcceleratorControlPlaneFlowHarness() {
  const runtime = new AcceleratorPrimitiveRuntime();
  const runRecords: AcceleratorPrimitiveRunRecord[] = [];
  const projectionOutbox = [buildProjectionOutboxItem()];
  const store = createInMemoryAcceleratorControlPlaneStore({
    projectionOutbox,
    runtimeSnapshot: buildRuntimeSnapshot(projectionOutbox),
  });
  const runStore = captureRunStore(runRecords);
  const actor = buildOperatorActor();
  const runtimeScope = {
    tenantId: CONTROL_PLANE_FIXTURE_SCOPE.tenantId,
    portalId: CONTROL_PLANE_FIXTURE_SCOPE.portalId,
    requestedSurface: "operator" as const,
  };
  registerAcceleratorControlPlanePrimitiveHandlers({
    runtime,
    store,
    now: fixedClock(CONTROL_PLANE_FIXTURE_TIMESTAMPS),
  });
  const runPrimitive = (
    primitiveId: string,
    input: Record<string, unknown>,
    runActor: AcceleratorPrimitiveActor = actor,
  ) => runtime.run<Record<string, unknown>, Record<string, unknown>>({
    primitiveId,
    actor: runActor,
    scope: runActor.actorClass === "mcp" ? { ...runtimeScope, requestedSurface: "mcp" as const } : runtimeScope,
    input,
    store: runStore,
  });

  return { actor, projectionOutbox, runPrimitive, runRecords, runStore, runtime, runtimeScope, store };
}

export function buildFixtureReleaseGraphInput() {
  return {
    ...CONTROL_PLANE_FIXTURE_SCOPE,
    graphHash: CONTROL_PLANE_FIXTURE.graphHash,
    manifestHash: CONTROL_PLANE_FIXTURE.manifestHash,
    nodes: [{
      nodeId: "solution.member_portfolio",
      nodeType: "solution_release",
      ref: "member_portfolio",
      version: CONTROL_PLANE_FIXTURE_SCOPE.releaseId,
    }, {
      nodeId: "function.request.speaker_readiness",
      nodeType: "business_function",
      ref: "accelerator.request.create",
      version: CONTROL_PLANE_FIXTURE_SCOPE.releaseId,
    }, {
      nodeId: "projection.mcp.honoree",
      nodeType: "mcp_resource",
      ref: "mcp://accelerator/honoree/member_honoree_001",
      version: CONTROL_PLANE_FIXTURE_SCOPE.releaseId,
    }],
  };
}

export function buildFixtureMcpActor(): AcceleratorPrimitiveActor {
  return {
    actorId: "mcp-control-plane",
    actorClass: "mcp",
    tenantId: CONTROL_PLANE_FIXTURE_SCOPE.tenantId,
    portalId: CONTROL_PLANE_FIXTURE_SCOPE.portalId,
    permissionClasses: ["accelerator.lineage.read", "accelerator.runtime_snapshot.read"],
  };
}

export function buildWrongTenantActor(): AcceleratorPrimitiveActor {
  return {
    actorId: "operator-wrong-tenant",
    actorClass: "operator",
    tenantId: "tenant_other",
    portalId: CONTROL_PLANE_FIXTURE_SCOPE.portalId,
    permissionClasses: ["accelerator.lineage.read"],
  };
}

export function buildOperatorActor(): AcceleratorPrimitiveActor {
  return {
    actorId: "operator-mipad",
    actorClass: "operator",
    tenantId: CONTROL_PLANE_FIXTURE_SCOPE.tenantId,
    portalId: CONTROL_PLANE_FIXTURE_SCOPE.portalId,
    permissionClasses: [
      "accelerator.release_graph.write",
      "accelerator.request.write",
      "accelerator.request.dispatch",
      "accelerator.request.response.write",
      "accelerator.request.evaluate",
      "accelerator.projection_outbox.write",
      "accelerator.runtime_snapshot.read",
      "accelerator.lineage.read",
    ],
  };
}

export function fixedClock(values: readonly string[]) {
  let index = 0;
  return () => values[Math.min(index++, values.length - 1)] ?? values[values.length - 1]!;
}

function buildProjectionOutboxItem(): AcceleratorProjectionOutboxItem {
  return {
    schema: "accelerator.projection_outbox_item",
    version: 1,
    outboxItemId: "outbox_speaker_readiness_001",
    ...CONTROL_PLANE_FIXTURE_SCOPE,
    sourceEventId: "source_event_speaker_readiness_001",
    objectId: CONTROL_PLANE_FIXTURE.object,
    primitiveRunId: "primitive_run_speaker_readiness_001",
    businessFunctionId: "function.request.speaker_readiness",
    effect: {
      effectId: "effect_mcp_speaker_readiness_001",
      channel: "object_projection.mcp_resource",
      reason: "Speaker readiness request changed MCP and AI context.",
      target: "mcp",
      freshnessTtlSeconds: 3600,
      requiredLineage: ["source_event", "portal_object", "primitive_run", "release"],
    },
    status: "pending",
    createdAt: CONTROL_PLANE_FIXTURE_TIMESTAMPS[0],
    materializedAt: null,
  };
}

function buildRuntimeSnapshot(projectionOutbox: readonly AcceleratorProjectionOutboxItem[]): PortalRuntimeSnapshot {
  return {
    schema: "accelerator.portal_runtime_snapshot",
    version: 1,
    ...CONTROL_PLANE_FIXTURE_SCOPE,
    portalInstance: null,
    releaseGraph: null,
    sourceEvents: [],
    objects: [],
    objectEvents: [],
    projectionOutbox,
    projections: [],
    transitions: [],
  };
}

function captureRunStore(records: AcceleratorPrimitiveRunRecord[]): AcceleratorPrimitiveRunStore {
  return {
    rememberIdempotency: () => undefined,
    recordRun: (record) => {
      records.push(record);
    },
  };
}
