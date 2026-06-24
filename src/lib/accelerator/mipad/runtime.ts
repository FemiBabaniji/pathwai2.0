import {
  buildAcceleratorObjectProjectionRecord,
  buildAcceleratorPortalObjectCandidate,
  buildAcceleratorPortalObjectEvent,
  buildAcceleratorSourceEvent,
  patchAcceleratorPortalObject,
  type AcceleratorObjectProjectionRecord,
  type AcceleratorPortalObject,
  type AcceleratorPortalObjectEvent,
  type AcceleratorSourceEvent,
  type AcceleratorSourceKind,
} from "@/lib/accelerator/object-system";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import {
  MIPAD_DASHBOARD_BLOCKS,
  MIPAD_PORTAL_ID,
  MIPAD_PORTAL_SLUG,
  MIPAD_PORTAL_OBJECT_CLASSES,
  MIPAD_PRIMITIVE_CONTRACTS,
  MIPAD_RELEASE_ID,
  MIPAD_SOLUTION_ID,
  MIPAD_TENANT_ID,
  MIPAD_TENANT_NAME,
  MIPAD_TENANT_SLUG,
  MIPAD_SOLUTION_TYPE,
  type MipadPrimitiveFunctionId,
} from "./contracts";
import { buildMipadDefaultConnectorBindings, type MipadExternalConnectorBinding } from "./external-connectors";
import { buildMipadHonoreeNormalizedPayload, MIPAD_HONOREE_FIXTURES, type MipadHonoreeFixture } from "./fixtures";
import { buildMipadReadiness } from "./readiness";
import { buildMipadWorkspacePath, type MipadFlowScope, type ResolvedMipadFlowScope } from "./scope";

export { buildMipadWorkspacePath } from "./scope";
export type { MipadFlowScope } from "./scope";

export type MipadPortal = {
  schema: "accelerator.mipad.portal";
  version: 1;
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
  solutionId: string;
  solutionType: typeof MIPAD_SOLUTION_TYPE;
  portalId: string;
  portalSlug: string;
  portalMode: "portfolio_space";
  primaryObjectClass: "honoree_member";
  objectClasses: typeof MIPAD_PORTAL_OBJECT_CLASSES;
  status: "created" | "published" | "managed";
  workspacePath: string;
  createdAt: string;
};
export type MipadPortalRelease = {
  schema: "accelerator.mipad.portal_release";
  version: 1;
  releaseId: string;
  solutionId: string;
  portalId: string;
  tenantId: string;
  dashboardBlocks: typeof MIPAD_DASHBOARD_BLOCKS;
  sourceConnectorBindingIds: readonly string[];
  primitiveFunctionIds: readonly MipadPrimitiveFunctionId[];
  liveProjectionScope: { releaseId: string; readsDraft: false };
  publishedAt: string;
};

export type MipadPrimitiveRun = {
  schema: "accelerator.mipad.primitive_run";
  version: 1;
  runId: string;
  functionId: MipadPrimitiveFunctionId;
  runtimePrimitiveId: string;
  tenantId: string;
  portalId: string;
  objectId: string;
  sourceEventId: string;
  releaseId: string;
  status: "succeeded";
  idempotencyKey: string;
  inputHash: string;
  outputHash: string;
  cacheTags: readonly string[];
  policyDecision: { allowed: true; permissionClass: string; redactionMode: "none" };
  observedAt: string;
  writesCanonicalObject: boolean;
  emitsProjectionEffects: boolean;
};

export type MipadHonoreeRuntime = {
  fixture: MipadHonoreeFixture;
  sourceEvent: AcceleratorSourceEvent;
  object: AcceleratorPortalObject;
  objectEvents: readonly AcceleratorPortalObjectEvent[];
  primitiveRuns: readonly MipadPrimitiveRun[];
  projections: readonly AcceleratorObjectProjectionRecord[];
  readiness: ReturnType<typeof buildMipadReadiness>;
};

export type MipadEndToEndFlow = {
  schema: "accelerator.mipad.end_to_end_flow";
  version: 1;
  generatedAt: string;
  portal: MipadPortal;
  release: MipadPortalRelease;
  connectorBindings: readonly MipadExternalConnectorBinding[];
  honorees: readonly MipadHonoreeRuntime[];
};
export function createMipadPortal(args: MipadFlowScope & { createdAt?: string | null } = {}) {
  const createdAt = args.createdAt ?? "2026-05-16T12:00:00.000Z";
  const scope = resolveMipadScope(args);
  return {
    schema: "accelerator.mipad.portal",
    version: 1,
    tenantId: scope.tenantId,
    tenantName: scope.tenantName,
    tenantSlug: scope.tenantSlug,
    solutionId: MIPAD_SOLUTION_ID,
    solutionType: MIPAD_SOLUTION_TYPE,
    portalId: scope.portalId,
    portalSlug: scope.portalSlug,
    portalMode: "portfolio_space",
    primaryObjectClass: "honoree_member",
    objectClasses: MIPAD_PORTAL_OBJECT_CLASSES,
    status: "created",
    workspacePath: buildMipadWorkspacePath(scope.tenantSlug, scope.portalSlug),
    createdAt,
  } satisfies MipadPortal;
}
export function publishMipadPortalRelease(args: {
  portal: MipadPortal;
  connectorBindings: readonly MipadExternalConnectorBinding[];
  publishedAt?: string | null;
}) {
  return {
    schema: "accelerator.mipad.portal_release",
    version: 1,
    releaseId: MIPAD_RELEASE_ID,
    solutionId: args.portal.solutionId,
    portalId: args.portal.portalId,
    tenantId: args.portal.tenantId,
    dashboardBlocks: MIPAD_DASHBOARD_BLOCKS,
    sourceConnectorBindingIds: args.connectorBindings.map((binding) => binding.bindingId),
    primitiveFunctionIds: MIPAD_PRIMITIVE_CONTRACTS.map((contract) => contract.functionId),
    liveProjectionScope: { releaseId: MIPAD_RELEASE_ID, readsDraft: false },
    publishedAt: args.publishedAt ?? args.portal.createdAt,
  } satisfies MipadPortalRelease;
}

export function buildMipadSourceEvent(args: {
  honoree: MipadHonoreeFixture;
  sourceKind?: Extract<AcceleratorSourceKind, "manual" | "csv" | "airtable" | "portal_form"> | null;
  occurredAt?: string | null;
  scope?: MipadFlowScope | null;
}) {
  const sourceKind = args.sourceKind ?? "airtable";
  const scope = resolveMipadScope(args.scope ?? {});
  return buildAcceleratorSourceEvent({
    sourceKind,
    tenantId: scope.tenantId,
    portalId: scope.portalId,
    externalId: args.honoree.honoreeId,
    occurredAt: args.occurredAt ?? args.honoree.latestActivityAt,
    acceptedAt: "2026-05-16T12:05:00.000Z",
    rawPayloadRef: `${sourceKind}://mipad/honorees/${args.honoree.honoreeId}`,
    normalizedPayload: buildMipadHonoreeNormalizedPayload(args.honoree),
  });
}

export function buildMipadEndToEndFlow(args: MipadFlowScope & { generatedAt?: string | null } = {}) {
  const generatedAt = args.generatedAt ?? "2026-05-16T12:10:00.000Z";
  const scope = resolveMipadScope(args);
  const portal = createMipadPortal({ ...scope, createdAt: generatedAt });
  const connectorBindings = buildMipadDefaultConnectorBindings({ tenantId: scope.tenantId, portalId: scope.portalId, checkedAt: generatedAt });
  const release = publishMipadPortalRelease({ portal, connectorBindings, publishedAt: generatedAt });
  const honorees = MIPAD_HONOREE_FIXTURES.map((fixture, index) => buildMipadHonoreeRuntime({
    fixture,
    sourceKind: index === 0 ? "airtable" : index === 1 ? "csv" : "portal_form",
    release,
    scope,
    generatedAt,
  }));

  return {
    schema: "accelerator.mipad.end_to_end_flow",
    version: 1,
    generatedAt,
    portal: { ...portal, status: "published" as const },
    release,
    connectorBindings,
    honorees,
  } satisfies MipadEndToEndFlow;
}

function buildMipadHonoreeRuntime(args: {
  fixture: MipadHonoreeFixture;
  sourceKind: Extract<AcceleratorSourceKind, "manual" | "csv" | "airtable" | "portal_form">;
  release: MipadPortalRelease;
  scope: ResolvedMipadFlowScope;
  generatedAt: string;
}): MipadHonoreeRuntime {
  const sourceEvent = buildMipadSourceEvent({ honoree: args.fixture, sourceKind: args.sourceKind, scope: args.scope });
  const candidate = buildAcceleratorPortalObjectCandidate({
    sourceEvent,
    objectClass: "honoree_member",
    canonicalFields: buildMipadHonoreeNormalizedPayload(args.fixture),
    derivedFields: { readiness: buildMipadReadiness(args.fixture) },
  });
  const instantiateEvent = buildAcceleratorPortalObjectEvent({
    eventType: "instantiated",
    nextObject: candidate,
    sourceEventId: sourceEvent.sourceEventId,
    releaseId: args.release.releaseId,
    occurredAt: args.generatedAt,
  });
  const profilePatchRun = buildMipadPrimitiveRun({
    functionId: "mipad.object.patch_profile",
    sourceEvent,
    object: candidate,
    scope: args.scope,
    generatedAt: args.generatedAt,
  });
  const patched = patchAcceleratorPortalObject({
    object: candidate,
    sourceEventId: sourceEvent.sourceEventId,
    primitiveRunId: profilePatchRun.runId,
    releaseId: args.release.releaseId,
    patch: { managedLifecycle: "active", latestActivityAt: args.fixture.latestActivityAt },
    lifecycleState: "active",
    occurredAt: args.generatedAt,
  });
  const object = patched.object;
  const primitiveRuns = MIPAD_PRIMITIVE_CONTRACTS.map((contract) => (
    contract.functionId === "mipad.object.patch_profile"
      ? profilePatchRun
      : buildMipadPrimitiveRun({ functionId: contract.functionId, sourceEvent, object, scope: args.scope, generatedAt: args.generatedAt })
  ));
  const projections = buildMipadProjectionRecords({
    sourceEvent,
    object,
    primitiveRun: primitiveRuns.find((run) => run.functionId === "mipad.context.refresh_ai_projection") ?? primitiveRuns[0],
    release: args.release,
    scope: args.scope,
    generatedAt: args.generatedAt,
  });

  return {
    fixture: args.fixture,
    sourceEvent,
    object,
    objectEvents: [instantiateEvent, patched.event],
    primitiveRuns,
    projections,
    readiness: buildMipadReadiness(args.fixture),
  };
}

function buildMipadPrimitiveRun(args: {
  functionId: MipadPrimitiveFunctionId;
  sourceEvent: AcceleratorSourceEvent;
  object: AcceleratorPortalObject;
  scope: ResolvedMipadFlowScope;
  generatedAt: string;
}): MipadPrimitiveRun {
  const contract = MIPAD_PRIMITIVE_CONTRACTS.find((entry) => entry.functionId === args.functionId);
  if (!contract) throw new Error(`Unknown MIPAD primitive function: ${args.functionId}`);
  const inputHash = hashAcceleratorPrimitiveValue({
    functionId: args.functionId,
    sourceEventId: args.sourceEvent.sourceEventId,
    objectId: args.object.objectId,
    headHash: args.object.headHash,
  });
  const idempotencyKey = hashAcceleratorPrimitiveValue({ inputHash, parts: contract.idempotencyParts });
  const outputHash = hashAcceleratorPrimitiveValue({ inputHash, status: "succeeded", releaseId: MIPAD_RELEASE_ID });

  return {
    schema: "accelerator.mipad.primitive_run",
    version: 1,
    runId: `mipad_run_${idempotencyKey.slice(0, 24)}`,
    functionId: args.functionId,
    runtimePrimitiveId: contract.runtimePrimitiveId,
    tenantId: args.scope.tenantId,
    portalId: args.scope.portalId,
    objectId: args.object.objectId,
    sourceEventId: args.sourceEvent.sourceEventId,
    releaseId: MIPAD_RELEASE_ID,
    status: "succeeded",
    idempotencyKey,
    inputHash,
    outputHash,
    cacheTags: contract.cacheTags.map((tag) => tag
      .replace("{tenantId}", args.scope.tenantId)
      .replace("{portalId}", args.scope.portalId)
      .replace("{objectId}", args.object.objectId)),
    policyDecision: { allowed: true, permissionClass: "accelerator.business_function.execute", redactionMode: "none" },
    observedAt: args.generatedAt,
    writesCanonicalObject: contract.writesCanonicalObject,
    emitsProjectionEffects: contract.emitsProjectionEffects,
  };
}

function buildMipadProjectionRecords(args: {
  sourceEvent: AcceleratorSourceEvent;
  object: AcceleratorPortalObject;
  primitiveRun: MipadPrimitiveRun;
  release: MipadPortalRelease;
  scope: ResolvedMipadFlowScope;
  generatedAt: string;
}) {
  const widgetProjections = MIPAD_DASHBOARD_BLOCKS.map((block) => buildAcceleratorObjectProjectionRecord({
    channel: "object_projection.widget",
    tenantId: args.scope.tenantId,
    portalId: args.scope.portalId,
    sourceEventId: args.sourceEvent.sourceEventId,
    objectId: args.object.objectId,
    primitiveRunId: args.primitiveRun.runId,
    releaseId: args.release.releaseId,
    status: "succeeded",
    freshnessAt: args.generatedAt,
    outputRef: `mipad://projection/${args.object.objectId}/${block.blockId}`,
  }));
  const contextProjections = ["object_projection.mcp_resource", "object_projection.vector_chunk", "object_projection.block_pocket"] as const;
  return [...widgetProjections, ...contextProjections.map((channel) => buildAcceleratorObjectProjectionRecord({
    channel,
    tenantId: args.scope.tenantId,
    portalId: args.scope.portalId,
    sourceEventId: args.sourceEvent.sourceEventId,
    objectId: args.object.objectId,
    primitiveRunId: args.primitiveRun.runId,
    releaseId: args.release.releaseId,
    status: "succeeded",
    freshnessAt: args.generatedAt,
    outputRef: `mipad://projection/${args.object.objectId}/${channel}`,
  }))];
}

function resolveMipadScope(args: MipadFlowScope): ResolvedMipadFlowScope {
  return {
    tenantId: args.tenantId ?? MIPAD_TENANT_ID,
    tenantName: args.tenantName ?? MIPAD_TENANT_NAME,
    tenantSlug: args.tenantSlug ?? MIPAD_TENANT_SLUG,
    portalId: args.portalId ?? MIPAD_PORTAL_ID,
    portalSlug: args.portalSlug ?? MIPAD_PORTAL_SLUG,
  };
}
