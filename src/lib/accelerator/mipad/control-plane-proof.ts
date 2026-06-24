import {
  AcceleratorPrimitiveRuntime,
  type AcceleratorPrimitiveActor,
  type AcceleratorPrimitiveRunRecord,
  type AcceleratorPrimitiveRunStore,
} from "@/lib/accelerator/primitives";
import type {
  AcceleratorProjectionOutboxItem,
  PortalRuntimeSnapshot,
} from "@/lib/accelerator/state-engine";
import {
  createInMemoryAcceleratorControlPlaneStore,
  registerAcceleratorControlPlanePrimitiveHandlers,
  runAcceleratorRequestLifecyclePrimitives,
} from "@/lib/accelerator/control-plane";
import { auditMipadEndToEndFlow } from "./audit";
import {
  MIPAD_DASHBOARD_BLOCKS,
  MIPAD_PRIMITIVE_CONTRACTS,
} from "./contracts";
import { buildMipadEndToEndFlow, type MipadEndToEndFlow, type MipadHonoreeRuntime } from "./runtime";

export type MipadControlPlaneProof = Awaited<ReturnType<typeof buildMipadControlPlaneProof>>;

export async function buildMipadControlPlaneProof(args: {
  generatedAt?: string | null;
} = {}) {
  const generatedAt = args.generatedAt ?? "2026-05-16T14:00:00.000Z";
  const context = createMipadProofContext(generatedAt);
  const runPrimitive = buildMipadPrimitiveRunner(context);
  const releaseGraph = await bindMipadReleaseGraph(context, runPrimitive);
  const request = await runMipadDocumentRequest(context);
  const projection = await runPrimitive("accelerator.projection.materialize_outbox", {
    ...context.scope,
    limit: 25,
  });
  const runtimeSnapshot = await runPrimitive("accelerator.snapshot.read_runtime", context.scope);
  const mcpTimeline = await readMipadMcpTimeline(context, runPrimitive, request.requestId);
  return buildMipadProofResult(context, { releaseGraph, request, projection, runtimeSnapshot, mcpTimeline });
}

function createMipadProofContext(generatedAt: string) {
  const flow = buildMipadEndToEndFlow({ generatedAt });
  const audit = auditMipadEndToEndFlow(flow);
  const honoree = selectDocumentRequestHonoree(flow);
  const projectionOutbox = [buildMipadProjectionOutboxItem(honoree, generatedAt)];
  const store = createInMemoryAcceleratorControlPlaneStore({
    projectionOutbox,
    runtimeSnapshot: buildMipadRuntimeSnapshot(flow, projectionOutbox),
  });
  const runtime = new AcceleratorPrimitiveRuntime();
  const primitiveRuns: AcceleratorPrimitiveRunRecord[] = [];
  const runStore = captureRunStore(primitiveRuns);
  const actor = buildOperatorActor(flow.portal.tenantId, flow.portal.portalId);
  const runtimeScope = { tenantId: flow.portal.tenantId, portalId: flow.portal.portalId, requestedSurface: "operator" as const };
  const scope = { tenantId: flow.portal.tenantId, portalId: flow.portal.portalId, releaseId: flow.release.releaseId };
  registerAcceleratorControlPlanePrimitiveHandlers({ runtime, store, now: fixedClock(generatedAt) });
  return { actor, audit, flow, generatedAt, honoree, primitiveRuns, runStore, runtime, runtimeScope, scope, store };
}

type MipadProofContext = ReturnType<typeof createMipadProofContext>;
type MipadPrimitiveRunner = ReturnType<typeof buildMipadPrimitiveRunner>;

function buildMipadPrimitiveRunner(context: MipadProofContext) {
  return (primitiveId: string, input: Record<string, unknown>, runActor: AcceleratorPrimitiveActor = context.actor) => (
    context.runtime.run<Record<string, unknown>, Record<string, unknown>>({
      primitiveId,
      actor: runActor,
      scope: runActor.actorClass === "mcp"
        ? { ...context.runtimeScope, requestedSurface: "mcp" as const }
        : context.runtimeScope,
      input,
      store: context.runStore,
    })
  );
}

function bindMipadReleaseGraph(context: MipadProofContext, runPrimitive: MipadPrimitiveRunner) {
  return runPrimitive("accelerator.release.bind_graph", {
    ...context.scope,
    graphHash: `mipad_graph_${context.flow.release.releaseId}`,
    manifestHash: `mipad_manifest_${context.flow.release.releaseId}`,
    nodes: buildMipadReleaseGraphNodes(context.flow),
  });
}

function runMipadDocumentRequest(context: MipadProofContext) {
  return runAcceleratorRequestLifecyclePrimitives({
    runtime: context.runtime,
    store: context.store,
    runStore: context.runStore,
    actor: context.actor,
    runtimeScope: context.runtimeScope,
    scope: context.scope,
    objectId: context.honoree.object.objectId,
    requesterId: "mipad-operator",
    blocks: buildMipadDocumentRequestBlocks(context.honoree),
    dispatch: { channel: "portal_notification", recipient: context.honoree.fixture.email },
    response: {
      sourceKind: "portal_upload",
      respondentId: context.honoree.fixture.honoreeId,
      payload: {
        headshot: `mipad://documents/${context.honoree.fixture.honoreeId}/headshot`,
        consent: `mipad://documents/${context.honoree.fixture.honoreeId}/consent`,
      },
      rawPayloadRef: `portal_upload://mipad/${context.honoree.fixture.honoreeId}/documents`,
    },
    now: fixedClock(context.generatedAt),
  });
}

function readMipadMcpTimeline(
  context: MipadProofContext,
  runPrimitive: MipadPrimitiveRunner,
  requestId: string,
) {
  return runPrimitive("accelerator.lineage.read_timeline", {
    ...context.scope,
    requestId,
  }, buildMipadMcpActor(context.flow.portal.tenantId, context.flow.portal.portalId));
}

function buildMipadProofResult(
  context: MipadProofContext,
  artifacts: {
    releaseGraph: Record<string, unknown>;
    request: Awaited<ReturnType<typeof runAcceleratorRequestLifecyclePrimitives>>;
    projection: Record<string, unknown>;
    runtimeSnapshot: Record<string, unknown>;
    mcpTimeline: Record<string, unknown>;
  },
) {
  return {
    schema: "accelerator.mipad.control_plane_proof",
    version: 1,
    generatedAt: context.generatedAt,
    portal: {
      tenantId: context.flow.portal.tenantId,
      portalId: context.flow.portal.portalId,
      portalSlug: context.flow.portal.portalSlug,
      primaryObjectClass: context.flow.portal.primaryObjectClass,
      status: context.flow.portal.status,
    },
    honoree: {
      objectId: context.honoree.object.objectId,
      email: context.honoree.fixture.email,
      documentStatus: context.honoree.fixture.documentStatus,
    },
    ...artifacts,
    audit: context.audit,
    citations: context.audit.citations,
    primitiveRunCount: context.primitiveRuns.filter((run) => run.status === "succeeded").length,
  } as const;
}

function buildMipadMcpActor(tenantId: string, portalId: string): AcceleratorPrimitiveActor {
  return {
    actorId: "mcp-mipad-context",
    actorClass: "mcp",
    tenantId,
    portalId,
    permissionClasses: ["accelerator.lineage.read"],
  };
}

function buildOperatorActor(tenantId: string, portalId: string): AcceleratorPrimitiveActor {
  return {
    actorId: "mipad-operator",
    actorClass: "operator",
    tenantId,
    portalId,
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

function selectDocumentRequestHonoree(flow: MipadEndToEndFlow) {
  return flow.honorees.find((entry) => (
    entry.fixture.documentStatus.headshot === "missing" || entry.fixture.documentStatus.consent === "missing"
  )) ?? flow.honorees[0]!;
}

function buildMipadDocumentRequestBlocks(honoree: MipadHonoreeRuntime) {
  return [{
    blockId: "documents.headshot",
    blockType: "upload" as const,
    prompt: `Upload headshot for ${honoree.fixture.name}.`,
    required: true,
    evidenceKey: "headshot",
  }, {
    blockId: "documents.consent",
    blockType: "upload" as const,
    prompt: `Upload signed consent for ${honoree.fixture.name}.`,
    required: true,
    evidenceKey: "consent",
  }];
}

function buildMipadReleaseGraphNodes(flow: MipadEndToEndFlow) {
  return [{
    nodeId: flow.release.solutionId,
    nodeType: "solution_release",
    ref: flow.portal.solutionType,
    version: flow.release.releaseId,
  }, ...MIPAD_PRIMITIVE_CONTRACTS.map((contract) => ({
    nodeId: contract.functionId,
    nodeType: "business_function",
    ref: contract.runtimePrimitiveId,
    version: flow.release.releaseId,
  })), ...MIPAD_DASHBOARD_BLOCKS.map((block) => ({
    nodeId: block.blockId,
    nodeType: "widget_projection_contract",
    ref: block.widgetId,
    version: flow.release.releaseId,
  })), ...flow.connectorBindings.map((binding) => ({
    nodeId: binding.bindingId,
    nodeType: "connector_binding",
    ref: binding.sourceKind,
    version: binding.healthCheck.checkedAt,
  }))];
}

function buildMipadProjectionOutboxItem(
  honoree: MipadHonoreeRuntime,
  generatedAt: string,
): AcceleratorProjectionOutboxItem {
  const projection = honoree.projections.find((entry) => entry.channel === "object_projection.mcp_resource") ?? honoree.projections[0]!;
  return {
    schema: "accelerator.projection_outbox_item",
    version: 1,
    outboxItemId: `mipad_outbox_${projection.projectionId}`,
    tenantId: projection.tenantId,
    portalId: projection.portalId ?? "mipad_honoree_dashboard",
    releaseId: projection.releaseId,
    sourceEventId: projection.sourceEventId,
    objectId: projection.objectId,
    primitiveRunId: projection.primitiveRunId,
    businessFunctionId: "mipad.context.refresh_ai_projection",
    effect: {
      effectId: `effect_${projection.projectionId}`,
      channel: projection.channel,
      reason: "MIPAD honoree request lifecycle refreshed AI/MCP context.",
      target: "mcp",
      freshnessTtlSeconds: 3600,
      requiredLineage: ["source_event", "portal_object", "primitive_run", "release"],
    },
    status: "pending",
    createdAt: generatedAt,
    materializedAt: null,
  };
}

function buildMipadRuntimeSnapshot(
  flow: MipadEndToEndFlow,
  projectionOutbox: readonly AcceleratorProjectionOutboxItem[],
): PortalRuntimeSnapshot {
  return {
    schema: "accelerator.portal_runtime_snapshot",
    version: 1,
    tenantId: flow.portal.tenantId,
    portalId: flow.portal.portalId,
    releaseId: flow.release.releaseId,
    portalInstance: null,
    releaseGraph: null,
    sourceEvents: flow.honorees.map((entry) => entry.sourceEvent),
    objects: flow.honorees.map((entry) => entry.object),
    objectEvents: flow.honorees.flatMap((entry) => entry.objectEvents),
    projectionOutbox,
    projections: flow.honorees.flatMap((entry) => entry.projections),
    sourcePayloadRefs: [],
    outputRoutes: [],
    outputReceipts: [],
    writebackProposals: [],
    writebackReceipts: [],
    transitions: [],
    appArtifacts: [],
    memberAccessJobs: [],
    sharedWidgetSyncJobs: [],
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

function fixedClock(value: string) {
  let offset = 0;
  return () => new Date(Date.parse(value) + offset++ * 60_000).toISOString();
}
