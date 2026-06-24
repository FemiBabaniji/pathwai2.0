import type { AcceleratorPortalObject } from "@/lib/accelerator/object-system";
import {
  advancePortalObjectState,
  createInMemoryAcceleratorStateEngineStore,
  createSupabaseAcceleratorStateEngineStore,
  ingestPortalSourceEvent,
  materializePortalProjectionEffects,
  readPortalRuntimeSnapshot,
  runPortalBusinessFunction,
  type AcceleratorProjectionTargetKind,
  type AcceleratorRuntimeScopeProjectionTarget,
  type AcceleratorStateEngineContext,
  type AcceleratorStateEngineStore,
} from "@/lib/accelerator/state-engine";
import {
  createProductionSupabasePrimitiveRunStore,
  hashAcceleratorPrimitiveValue,
  type AcceleratorPrimitiveRunStore,
} from "@/lib/accelerator/primitives";
import type { AcceleratorOutputRoute } from "@/lib/accelerator/output-plane";
import {
  assertOutputRouteStrictGovernance,
  requiredPolicyClassForOutputTargetKind,
} from "@/lib/accelerator/output-plane";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildDeterministicTemporalRecordUuid,
  heartbeatTemporalActivity,
} from "./activity-context";
import { throwActivityFailure } from "./activity-failures";
import { materializeMemberIntakeWidgetRequirementProjections } from "./member-intake-widget-projection-activity";
import { reopenMemberIntakeAfterWorkflowFailure } from "./source-event-member-intake-failure";
import { buildWorkerTenantSecurityContext } from "./source-event-tenant-context";
import type { AcceleratorSourceEventIngestionTemporalInput } from "./source-event-workflow-contracts";
import { completeMemberIntakeRequestIfReady } from "./source-event-member-intake-completion";
import { writeSourceEventMetricSnapshot } from "./source-event-metrics";
import type { AcceleratorTemporalFailureClass } from "./workflow-failure-class";

export type AcceleratorSourceEventTemporalRuntimeContext = {
  schema: "accelerator.temporal.source_event_runtime_context";
  version: 1;
  workflowId: string;
  workflowRunId: string | null;
  workflowRunRecordId: string;
  inputHash: string;
  stateEngineContext: AcceleratorStateEngineContext;
};

export type AcceleratorSourceEventActivityResult = {
  schema: "accelerator.temporal.source_event_activity_result";
  version: 1;
  sourceEventId: string;
  transitionId: string;
};

export type AcceleratorPortalObjectActivityResult = {
  schema: "accelerator.temporal.portal_object_activity_result";
  version: 1;
  objectId: string;
  objectClass: string;
  lifecycleState: AcceleratorPortalObject["lifecycleState"];
  transitionId: string;
};

export type AcceleratorBusinessFunctionsActivityResult = {
  schema: "accelerator.temporal.business_functions_activity_result";
  version: 1;
  primitiveRunIds: readonly string[];
  outboxItemIds: readonly string[];
};

export type AcceleratorStateEngineProjectionActivityResult = {
  schema: "accelerator.temporal.state_engine_projection_activity_result";
  version: 1;
  projectionIds: readonly string[];
  freshnessAt: string;
  status: "applied";
};

export type AcceleratorRuntimeSnapshotActivityResult = {
  schema: "accelerator.temporal.runtime_snapshot_activity_result";
  version: 1;
  sourceEventCount: number;
  objectCount: number;
  projectionCount: number;
  transitionCount: number;
};

export function createAcceleratorSourceEventTemporalActivities(args: {
  db?: SupabaseClient | null;
  localHarness?: boolean;
  now?: () => string;
  primitiveRunStore?: AcceleratorPrimitiveRunStore | null;
  stateEngineStore?: AcceleratorStateEngineStore | null;
} = {}) {
  const db = args.db ?? null;
  const localHarness = args.localHarness === true;
  if (!db && !localHarness) {
    throw new Error("Source-event Temporal activities require a DB context. Pass localHarness=true only for explicit local tests.");
  }
  const stateEngineStore = args.stateEngineStore
    ?? (db ? createSupabaseAcceleratorStateEngineStore(db) : createInMemoryAcceleratorStateEngineStore());
  const primitiveRunStore = args.primitiveRunStore
    ?? (db ? createProductionSupabasePrimitiveRunStore(db) : null);
  const now = args.now ?? (() => new Date().toISOString());

  return {
    load_state_engine_runtime_context: async (input: AcceleratorSourceEventIngestionTemporalInput) => (
      loadStateEngineRuntimeContext({ input, now, stateEngineStore })
    ),
    ingest_portal_source_event: async (
      context: AcceleratorSourceEventTemporalRuntimeContext,
      input: AcceleratorSourceEventIngestionTemporalInput,
    ) => ingestSourceEventActivity({ context, input, stateEngineStore }),
    advance_portal_object_state: async (
      context: AcceleratorSourceEventTemporalRuntimeContext,
      sourceEventId: string,
      input: AcceleratorSourceEventIngestionTemporalInput,
    ) => advancePortalObjectActivity({ context, input, sourceEventId, stateEngineStore }),
    run_portal_business_functions: async (
      context: AcceleratorSourceEventTemporalRuntimeContext,
      sourceEventId: string,
      objectId: string,
      input: AcceleratorSourceEventIngestionTemporalInput,
    ) => runBusinessFunctionsActivity({
      context,
      input,
      sourceEventId,
      objectId,
      stateEngineStore,
      primitiveRunStore,
    }),
    materialize_projection_outbox: async (
      context: AcceleratorSourceEventTemporalRuntimeContext,
      input: AcceleratorSourceEventIngestionTemporalInput | null = null,
      sourceEventId: string | null = null,
      objectId: string | null = null,
      outboxItemIds: readonly string[] | null = null,
    ) => materializeProjectionOutboxActivity({ context, input, objectId, outboxItemIds, sourceEventId, stateEngineStore, now }),
    read_runtime_snapshot: async (
      context: AcceleratorSourceEventTemporalRuntimeContext,
    ) => readRuntimeSnapshotActivity({ context, stateEngineStore }),
    write_metric_snapshot: async (
      context: AcceleratorSourceEventTemporalRuntimeContext,
      input: AcceleratorSourceEventIngestionTemporalInput,
      projection: AcceleratorStateEngineProjectionActivityResult,
      snapshot: AcceleratorRuntimeSnapshotActivityResult,
    ) => writeMetricSnapshotActivity({ context, db, input, now, projection, snapshot, stateEngineStore }),
    mark_member_intake_workflow_failed: async (
      input: AcceleratorSourceEventIngestionTemporalInput,
      failureClass: AcceleratorTemporalFailureClass = "source_event_ingestion_failed",
    ) => reopenMemberIntakeAfterWorkflowFailure({ failureClass, input, stateEngineStore }),
  };
}

async function loadStateEngineRuntimeContext(args: {
  input: AcceleratorSourceEventIngestionTemporalInput;
  now: () => string;
  stateEngineStore: AcceleratorStateEngineStore;
}): Promise<AcceleratorSourceEventTemporalRuntimeContext> {
  assertTemporalRuntimeScopeInput(args.input);
  const workflowId = `source-event-ingestion:${hashAcceleratorPrimitiveValue(args.input).slice(0, 24)}`;
  const tenantContext = buildWorkerTenantSecurityContext(args.input, args.now());
  const stateEngineContext: AcceleratorStateEngineContext = {
    tenantContext,
    tenantId: args.input.tenantId,
    portalId: args.input.portalId ?? null,
    ...(args.input.dataPlaneId ? { dataPlaneId: args.input.dataPlaneId } : {}),
    ...(args.input.runtimeScopeId ? { runtimeScopeId: args.input.runtimeScopeId } : {}),
    ...(args.input.projectionTargetId ? { projectionTargetId: args.input.projectionTargetId } : {}),
    ...(args.input.projectionTargetKind ? { projectionTargetKind: args.input.projectionTargetKind } : {}),
    releaseId: args.input.releaseId,
    surface: "worker",
  };
  const projectionTargetIdsByKind = await loadDurableProjectionTargetIdsByKind({
    stateEngineContext,
    stateEngineStore: args.stateEngineStore,
  });
  return {
    schema: "accelerator.temporal.source_event_runtime_context",
    version: 1,
    workflowId,
    workflowRunId: null,
    workflowRunRecordId: buildDeterministicTemporalRecordUuid({
      kind: "accelerator_source_event_ingestion_workflow",
      workflowId,
    }),
    inputHash: args.input.inputHash,
    stateEngineContext: Object.keys(projectionTargetIdsByKind).length > 0
      ? { ...stateEngineContext, projectionTargetIdsByKind }
      : stateEngineContext,
  };
}

async function loadDurableProjectionTargetIdsByKind(args: {
  stateEngineContext: AcceleratorStateEngineContext;
  stateEngineStore: AcceleratorStateEngineStore;
}): Promise<Partial<Record<AcceleratorProjectionTargetKind, string>>> {
  const scope = runtimeReadScope(args.stateEngineContext);
  const [projectionTargets, outputRoutes] = await Promise.all([
    args.stateEngineStore.listRuntimeScopeProjectionTargets(scope),
    args.stateEngineStore.listOutputRoutes(scope),
  ]);
  const targetIdsByKind: Partial<Record<AcceleratorProjectionTargetKind, string>> = {};
  const projectionTargetsById = new Map(projectionTargets.map((target) => [target.projectionTargetId, target]));

  for (const target of projectionTargets) {
    assertRuntimeScopeProjectionTargetGoverned(target);
    bindProjectionTargetId({
      targetIdsByKind,
      targetKind: target.targetKind,
      projectionTargetId: target.projectionTargetId,
    });
  }
  for (const route of outputRoutes) {
    assertTemporalOutputRouteGoverned({ route, stateEngineContext: args.stateEngineContext });
    const target = projectionTargetsById.get(route.projectionTargetId!);
    if (!target) {
      throwActivityFailure("StaleContract", `Output route ${route.outputRouteId} references missing projection target ${route.projectionTargetId}.`);
    }
    assertOutputRouteMatchesProjectionTarget({ route, target });
    bindProjectionTargetId({
      targetIdsByKind,
      targetKind: route.targetKind,
      projectionTargetId: route.projectionTargetId!,
    });
  }

  return targetIdsByKind;
}

function bindProjectionTargetId(args: {
  targetIdsByKind: Partial<Record<AcceleratorProjectionTargetKind, string>>;
  targetKind: AcceleratorProjectionTargetKind;
  projectionTargetId: string;
}) {
  const existing = args.targetIdsByKind[args.targetKind];
  if (existing && existing !== args.projectionTargetId) {
    throwActivityFailure("AuthorizationFailed", `Runtime scope has multiple projection targets for ${args.targetKind}.`);
  }
  args.targetIdsByKind[args.targetKind] = args.projectionTargetId;
}

function assertRuntimeScopeProjectionTargetGoverned(target: AcceleratorRuntimeScopeProjectionTarget) {
  if (target.requiredCitationPolicy !== "strict") {
    throwActivityFailure("AuthorizationFailed", `Projection target ${target.projectionTargetId} must require strict citation policy.`);
  }
  const expectedPolicyClass = requiredPolicyClassForOutputTargetKind(target.targetKind);
  if (target.requiredPolicyClass !== expectedPolicyClass) {
    throwActivityFailure("AuthorizationFailed", `Projection target ${target.projectionTargetId} policy class ${target.requiredPolicyClass} does not match ${expectedPolicyClass}.`);
  }
  if (target.targetKind === "external_writeback") {
    if (!target.targetSystemId) {
      throwActivityFailure("AuthorizationFailed", `Projection target ${target.projectionTargetId} requires an external writeback target system.`);
    }
  } else if (target.targetSystemId) {
    throwActivityFailure("AuthorizationFailed", `Projection target ${target.projectionTargetId} cannot bind a target system unless it is external_writeback.`);
  }
}

function assertTemporalOutputRouteGoverned(args: {
  route: AcceleratorOutputRoute;
  stateEngineContext: AcceleratorStateEngineContext;
}) {
  try {
    assertOutputRouteStrictGovernance(args.route);
  } catch (error) {
    throwActivityFailure("AuthorizationFailed", error instanceof Error ? error.message : "Output route is not strictly governed.");
  }
  const stateScope = args.stateEngineContext;
  if (
    args.route.tenantId !== stateScope.tenantId
    || args.route.dataPlaneId !== stateScope.dataPlaneId
    || args.route.runtimeScopeId !== stateScope.runtimeScopeId
  ) {
    throwActivityFailure("AuthorizationFailed", `Output route ${args.route.outputRouteId} is outside the runtime policy scope.`);
  }
}

function assertOutputRouteMatchesProjectionTarget(args: {
  route: AcceleratorOutputRoute;
  target: AcceleratorRuntimeScopeProjectionTarget;
}) {
  if (
    args.target.targetKind !== args.route.targetKind
    || args.target.targetSystemId !== args.route.targetSystemId
    || args.target.requiredCitationPolicy !== args.route.requiredCitationPolicy
    || args.target.requiredPolicyClass !== args.route.requiredPolicyClass
  ) {
    throwActivityFailure("AuthorizationFailed", `Output route ${args.route.outputRouteId} does not match projection target ${args.target.projectionTargetId}.`);
  }
}

async function ingestSourceEventActivity(args: {
  context: AcceleratorSourceEventTemporalRuntimeContext;
  input: AcceleratorSourceEventIngestionTemporalInput;
  stateEngineStore: AcceleratorStateEngineStore;
}): Promise<AcceleratorSourceEventActivityResult> {
  heartbeatTemporalActivity({ step: "ingest_portal_source_event", workflowId: args.context.workflowId });
  const result = await ingestPortalSourceEvent({
    context: args.context.stateEngineContext,
    store: args.stateEngineStore,
    input: {
      sourceKind: args.input.sourceKind,
      normalizedPayload: args.input.normalizedPayload,
      externalId: args.input.externalId,
      externalAuthorityRef: args.input.externalAuthorityRef ?? null,
      occurredAt: args.input.occurredAt ?? null,
      acceptedAt: args.input.occurredAt ?? null,
      rawPayloadRef: args.input.rawPayloadRef,
      customerRawPayloadRef: args.input.customerRawPayloadRef ?? null,
      payloadStoragePolicy: args.input.payloadStoragePolicy ?? null,
      redactedPayloadPreview: args.input.redactedPayloadPreview ?? null,
    },
  });

  return {
    schema: "accelerator.temporal.source_event_activity_result",
    version: 1,
    sourceEventId: result.sourceEvent.sourceEventId,
    transitionId: result.transition.transitionId,
  };
}

async function advancePortalObjectActivity(args: {
  context: AcceleratorSourceEventTemporalRuntimeContext;
  input: AcceleratorSourceEventIngestionTemporalInput;
  sourceEventId: string;
  stateEngineStore: AcceleratorStateEngineStore;
}): Promise<AcceleratorPortalObjectActivityResult> {
  heartbeatTemporalActivity({ step: "advance_portal_object_state", workflowId: args.context.workflowId });
  const sourceEvent = await args.stateEngineStore.readSourceEvent(args.sourceEventId, runtimeReadScope(args.context.stateEngineContext));
  if (!sourceEvent) throwActivityFailure("StaleContract", `Source event not found for object advancement: ${args.sourceEventId}`);
  const result = await advancePortalObjectState({
    context: args.context.stateEngineContext,
    store: args.stateEngineStore,
    input: {
      sourceEvent,
      objectClass: args.input.objectClass,
      canonicalFields: sourceEvent.payloadStoragePolicy === "hash_ref_only" ? undefined : args.input.normalizedPayload,
    },
  });
  if (result.resolution.status === "conflict" || result.resolution.status === "review_required") {
    throwActivityFailure("OperatorReviewRequired", `Source event ${args.sourceEventId} requires operator review before business functions can run.`);
  }
  if (!result.object) {
    throwActivityFailure("ValidationFailed", `Source event ${args.sourceEventId} did not produce a PortalObject.`);
  }

  return {
    schema: "accelerator.temporal.portal_object_activity_result",
    version: 1,
    objectId: result.object.objectId,
    objectClass: result.object.objectClass,
    lifecycleState: result.object.lifecycleState,
    transitionId: result.transition.transitionId,
  };
}

async function runBusinessFunctionsActivity(args: {
  context: AcceleratorSourceEventTemporalRuntimeContext;
  input: AcceleratorSourceEventIngestionTemporalInput;
  sourceEventId: string;
  objectId: string;
  stateEngineStore: AcceleratorStateEngineStore;
  primitiveRunStore: AcceleratorPrimitiveRunStore | null;
}): Promise<AcceleratorBusinessFunctionsActivityResult> {
  heartbeatTemporalActivity({ step: "run_portal_business_functions", workflowId: args.context.workflowId });
  const scope = runtimeReadScope(args.context.stateEngineContext);
  const sourceEvent = await args.stateEngineStore.readSourceEvent(args.sourceEventId, scope);
  const object = await args.stateEngineStore.readPortalObject(args.objectId, scope);
  if (!sourceEvent) throwActivityFailure("StaleContract", `Source event not found for business function execution: ${args.sourceEventId}`);
  if (!object) throwActivityFailure("StaleContract", `PortalObject not found for business function execution: ${args.objectId}`);

  const results = [];
  for (const businessFunctionId of args.input.businessFunctionIds) {
    results.push(await runPortalBusinessFunction({
      context: args.context.stateEngineContext,
      store: args.stateEngineStore,
      primitiveRunStore: args.primitiveRunStore,
      input: {
        sourceEvent,
        object,
        businessFunctionId,
        input: args.input.normalizedPayload,
        occurredAt: args.input.occurredAt ?? null,
      },
    }));
  }

  return {
    schema: "accelerator.temporal.business_functions_activity_result",
    version: 1,
    primitiveRunIds: results.map((result) => result.primitiveRunId),
    outboxItemIds: results.flatMap((result) => result.outboxItems.map((item) => item.outboxItemId)),
  };
}

async function materializeProjectionOutboxActivity(args: {
  context: AcceleratorSourceEventTemporalRuntimeContext;
  input: AcceleratorSourceEventIngestionTemporalInput | null;
  objectId: string | null;
  outboxItemIds?: readonly string[] | null;
  sourceEventId: string | null;
  stateEngineStore: AcceleratorStateEngineStore;
  now: () => string;
}): Promise<AcceleratorStateEngineProjectionActivityResult> {
  heartbeatTemporalActivity({ step: "materialize_projection_outbox", workflowId: args.context.workflowId });
  const materializedAt = args.now();
  const strictOutput = shouldRequireStrictOutputReceipts(args.context.stateEngineContext);
  const outputRoutes = strictOutput
    ? await args.stateEngineStore.listOutputRoutes({
        tenantId: args.context.stateEngineContext.tenantId,
        portalId: args.context.stateEngineContext.portalId,
        dataPlaneId: args.context.stateEngineContext.dataPlaneId ?? null,
        runtimeScopeId: args.context.stateEngineContext.runtimeScopeId ?? null,
        releaseId: args.context.stateEngineContext.releaseId,
      })
    : null;
  const strictPolicyDecision = strictOutput
    ? evaluateTemporalOutputPolicyDecision({
        context: args.context,
        objectId: args.objectId,
        outboxItemIds: args.outboxItemIds ?? null,
        outputRoutes: outputRoutes ?? [],
        sourceEventId: args.sourceEventId,
      })
    : null;
  const result = await materializePortalProjectionEffects({
    context: args.context.stateEngineContext,
    store: args.stateEngineStore,
    materializedAt,
    claimOwnerId: args.context.workflowId,
    objectId: args.objectId,
    outboxItemIds: args.outboxItemIds ?? null,
    sourceEventId: args.sourceEventId,
    outputRoutes,
    policyDecision: strictPolicyDecision,
    requireStrictOutputReceipts: strictOutput,
  });
  const memberWidgetProjections = await materializeMemberIntakeWidgetRequirementProjections({
    context: args.context,
    input: args.input,
    materializedAt,
    objectId: args.objectId,
    projections: result.projections,
    sourceEventId: args.sourceEventId,
    stateEngineStore: args.stateEngineStore,
  });
  const projections = [...result.projections, ...memberWidgetProjections];
  return {
    schema: "accelerator.temporal.state_engine_projection_activity_result",
    version: 1,
    projectionIds: projections.map((projection) => projection.projectionId),
    freshnessAt: projections[0]?.freshnessAt ?? materializedAt,
    status: "applied",
  };
}

async function readRuntimeSnapshotActivity(args: {
  context: AcceleratorSourceEventTemporalRuntimeContext;
  stateEngineStore: AcceleratorStateEngineStore;
}): Promise<AcceleratorRuntimeSnapshotActivityResult> {
  heartbeatTemporalActivity({ step: "read_runtime_snapshot", workflowId: args.context.workflowId });
  const snapshot = await readPortalRuntimeSnapshot({
    context: args.context.stateEngineContext,
    store: args.stateEngineStore,
  });
  return {
    schema: "accelerator.temporal.runtime_snapshot_activity_result",
    version: 1,
    sourceEventCount: snapshot.sourceEvents.length,
    objectCount: snapshot.objects.length,
    projectionCount: snapshot.projections.length,
    transitionCount: snapshot.transitions.length,
  };
}

async function writeMetricSnapshotActivity(args: {
  context: AcceleratorSourceEventTemporalRuntimeContext;
  db: SupabaseClient | null;
  input: AcceleratorSourceEventIngestionTemporalInput;
  now: () => string;
  projection: AcceleratorStateEngineProjectionActivityResult;
  snapshot: AcceleratorRuntimeSnapshotActivityResult;
  stateEngineStore: AcceleratorStateEngineStore;
}) {
  heartbeatTemporalActivity({ step: "write_metric_snapshot", workflowId: args.context.workflowId });
  const metricSnapshot = await writeSourceEventMetricSnapshot(args);
  await completeMemberIntakeRequestIfReady(args);
  return metricSnapshot;
}

function shouldRequireStrictOutputReceipts(context: AcceleratorStateEngineContext) {
  return context.portalId === null || Boolean(context.dataPlaneId && context.runtimeScopeId);
}

function assertTemporalRuntimeScopeInput(input: AcceleratorSourceEventIngestionTemporalInput) {
  if (input.portalId !== null) return;
  if (!input.dataPlaneId || !input.runtimeScopeId) {
    throwActivityFailure("StaleContract", "Portal-null source-event workflows require dataPlaneId and runtimeScopeId.");
  }
}

function evaluateTemporalOutputPolicyDecision(args: {
  context: AcceleratorSourceEventTemporalRuntimeContext;
  objectId: string | null;
  outboxItemIds: readonly string[] | null;
  outputRoutes: readonly AcceleratorOutputRoute[];
  sourceEventId: string | null;
}) {
  if (args.outputRoutes.length === 0) {
    throwActivityFailure("StaleContract", "External data-plane materialization requires durable output routes.");
  }
  const stateScope = args.context.stateEngineContext;
  for (const route of args.outputRoutes) {
    assertTemporalOutputRouteGoverned({ route, stateEngineContext: stateScope });
    const expectedProjectionTargetId = stateScope.projectionTargetIdsByKind?.[route.targetKind];
    if (!expectedProjectionTargetId || route.projectionTargetId !== expectedProjectionTargetId) {
      throwActivityFailure("AuthorizationFailed", `Output route ${route.outputRouteId} does not match the loaded runtime projection target for ${route.targetKind}.`);
    }
  }
  const policyHash = hashAcceleratorPrimitiveValue({
    policyClass: "accelerator.output.materialize",
    tenantId: stateScope.tenantId,
    portalId: stateScope.portalId,
    dataPlaneId: stateScope.dataPlaneId ?? null,
    runtimeScopeId: stateScope.runtimeScopeId ?? null,
    projectionTargetId: stateScope.projectionTargetId ?? null,
    actorId: stateScope.tenantContext.userId,
    actorRole: stateScope.tenantContext.tenantRole,
    sourceEventId: args.sourceEventId,
    objectId: args.objectId,
    outboxItemIds: args.outboxItemIds ?? [],
    outputRoutes: args.outputRoutes.map((route) => ({
      outputRouteId: route.outputRouteId,
      projectionTargetId: route.projectionTargetId,
      targetKind: route.targetKind,
      targetSystemId: route.targetSystemId,
      requiredPolicyClass: route.requiredPolicyClass,
    })),
  });
  return {
    decisionId: `output_policy_decision_${policyHash.slice(0, 32)}`,
    allowed: true,
  };
}

function runtimeReadScope(context: AcceleratorStateEngineContext) {
  return {
    tenantId: context.tenantId,
    portalId: context.portalId,
    ...(context.dataPlaneId ? { dataPlaneId: context.dataPlaneId } : {}),
    ...(context.runtimeScopeId ? { runtimeScopeId: context.runtimeScopeId } : {}),
    releaseId: context.releaseId,
  };
}
