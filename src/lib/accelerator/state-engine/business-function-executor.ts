import {
  assertAcceleratorBusinessFunctionProjectionOnly,
  patchAcceleratorPortalObject,
  type AcceleratorBusinessFunction,
  type AcceleratorPortalObject,
} from "@/lib/accelerator/object-system";
import {
  hashAcceleratorPrimitiveValue,
  runAcceleratorPrimitive,
  type AcceleratorPrimitiveRunStore,
} from "@/lib/accelerator/primitives";
import { assertCoarrayDerivedPatchAllowedByFieldAuthority } from "@/lib/accelerator/external-authority";
import {
  buildAnnouncementsProjectionPatch,
  buildMediaKitProjectionPatch,
  buildMemberTasksProjectionPatch,
} from "@/lib/accelerator/mipad/member-widget-runtime";
import { buildRecognitionWeekReadinessPatch } from "@/lib/accelerator/readiness/member-readiness";
import type {
  AcceleratorProjectionTargetKind,
  AcceleratorProjectionOutboxItem,
  AcceleratorStateEngineContext,
  RunPortalBusinessFunctionInput,
  RunPortalBusinessFunctionResult,
} from "./contracts";
import { assertStateEngineContext, buildStateEnginePrimitiveActor, buildStateEnginePrimitiveScope } from "./security";
import type { AcceleratorStateEngineStore } from "./store";
import { buildRuntimeStateTransition } from "./transitions";
import { resolveStateEngineRuntimeScope, type ResolvedAcceleratorRuntimeScope } from "./runtime-scope";

export async function runPortalBusinessFunction(args: {
  context: AcceleratorStateEngineContext;
  input: RunPortalBusinessFunctionInput;
  store: AcceleratorStateEngineStore;
  primitiveRunStore?: AcceleratorPrimitiveRunStore | null;
}): Promise<RunPortalBusinessFunctionResult> {
  const context = assertStateEngineContext(args.context);
  const scope = resolveStateEngineRuntimeScope(context);
  const businessFunction = assertAcceleratorBusinessFunctionProjectionOnly(args.input.businessFunctionId);
  assertBusinessFunctionObjectCompatibility(businessFunction, args.input.object);

  const primitiveRunId = buildBusinessFunctionPrimitiveRunId({ context, input: args.input, businessFunction });
  await recordBusinessFunctionStarted({ context, input: args.input, store: args.store, businessFunction, primitiveRunId });
  const primitiveOutput = await executeBusinessFunctionPrimitive({
    context,
    input: args.input,
    businessFunction,
    primitiveRunId,
    primitiveRunStore: args.primitiveRunStore ?? null,
    scope,
  });
  const patch = args.input.patch ?? readPatchFromPrimitiveOutput(primitiveOutput);
  await assertBusinessFunctionPatchAllowed({
    context,
    input: args.input,
    patch,
    scope,
    store: args.store,
  });
  const patched = patchAcceleratorPortalObject({
    object: args.input.object,
    sourceEventId: args.input.sourceEvent.sourceEventId,
    primitiveRunId,
    releaseId: context.releaseId,
    lifecycleState: "active",
    patch,
    occurredAt: args.input.occurredAt ?? null,
  });
  const outboxItems = buildProjectionOutboxItems({
    businessFunction,
    context,
    input: args.input,
    objectId: patched.object.objectId,
    scope,
    primitiveRunId,
  });

  await recordBusinessFunctionCompleted({
    context,
    input: args.input,
    store: args.store,
    businessFunction,
    primitiveRunId,
    object: patched.object,
    objectEvent: patched.event,
    outboxItems,
  });

  return {
    businessFunction,
    primitiveRunId,
    primitiveOutput,
    object: patched.object,
    objectEvent: patched.event,
    outboxItems,
  };
}

async function assertBusinessFunctionPatchAllowed(args: {
  context: AcceleratorStateEngineContext;
  input: RunPortalBusinessFunctionInput;
  patch: Record<string, unknown>;
  scope: ResolvedAcceleratorRuntimeScope;
  store: AcceleratorStateEngineStore;
}) {
  const authorityRef = args.input.sourceEvent.externalAuthorityRef;
  if (!authorityRef || Object.keys(args.patch).length === 0) return;
  const rules = await args.store.listFieldAuthorityRules({
    tenantId: args.context.tenantId,
    portalId: args.scope.portalId,
    dataPlaneId: args.scope.dataPlaneId,
    runtimeScopeId: args.scope.runtimeScopeId,
  });
  assertCoarrayDerivedPatchAllowedByFieldAuthority({
    rules,
    targetSystemId: authorityRef.externalSystemId,
    objectClass: args.input.object.objectClass,
    patch: args.patch,
  });
}

function assertBusinessFunctionObjectCompatibility(
  businessFunction: AcceleratorBusinessFunction,
  object: AcceleratorPortalObject,
) {
  if (businessFunction.allowedObjectClasses.length > 0 && !businessFunction.allowedObjectClasses.includes(object.objectClass)) {
    throw new Error(`Business function ${businessFunction.functionId} cannot run for ${object.objectClass}.`);
  }
}

async function executeBusinessFunctionPrimitive(args: {
  context: AcceleratorStateEngineContext;
  input: RunPortalBusinessFunctionInput;
  businessFunction: AcceleratorBusinessFunction;
  primitiveRunId: string;
  primitiveRunStore: AcceleratorPrimitiveRunStore | null;
  scope: ResolvedAcceleratorRuntimeScope;
}) {
  return runAcceleratorPrimitive<Record<string, unknown>, Record<string, unknown>>({
    primitiveId: args.businessFunction.primitiveId,
    actor: buildStateEnginePrimitiveActor({ context: args.context }),
    scope: buildStateEnginePrimitiveScope({
      context: args.context,
      portalId: args.scope.portalId,
      sourceEventId: args.input.sourceEvent.sourceEventId,
    }),
    input: buildPrimitiveInput(args),
    store: args.primitiveRunStore,
    recordingMode: "best_effort",
    runId: args.primitiveRunId,
    idempotencyKey: buildBusinessFunctionIdempotencyKey(args),
    metadata: {
      businessFunctionId: args.businessFunction.functionId,
      releaseId: args.context.releaseId,
    },
    handler: (_input, primitiveContext) => ({
      schema: args.businessFunction.outputSchema,
      businessFunctionId: args.businessFunction.functionId,
      primitiveRunId: primitiveContext.runId,
      objectId: args.input.object.objectId,
      stateTransition: args.businessFunction.stateTransition,
      patch: args.input.patch ?? defaultPatchForBusinessFunction({
        functionId: args.businessFunction.functionId,
        object: args.input.object,
        input: args.input.input ?? {},
      }),
    }),
  });
}

function buildPrimitiveInput(args: {
  input: RunPortalBusinessFunctionInput;
  businessFunction: AcceleratorBusinessFunction;
}) {
  return {
    businessFunctionId: args.businessFunction.functionId,
    objectId: args.input.object.objectId,
    sourceEventId: args.input.sourceEvent.sourceEventId,
    payload: args.input.input ?? {},
  };
}

async function recordBusinessFunctionStarted(args: {
  context: AcceleratorStateEngineContext;
  input: RunPortalBusinessFunctionInput;
  store: AcceleratorStateEngineStore;
  businessFunction: AcceleratorBusinessFunction;
  primitiveRunId: string;
}) {
  await args.store.recordRuntimeTransition(buildRuntimeStateTransition({
    context: args.context,
    transitionType: "business_function.started",
    sourceEventId: args.input.sourceEvent.sourceEventId,
    objectId: args.input.object.objectId,
    primitiveRunId: args.primitiveRunId,
    occurredAt: args.input.occurredAt ?? null,
    metadata: { businessFunctionId: args.businessFunction.functionId },
  }));
}

async function recordBusinessFunctionCompleted(args: {
  context: AcceleratorStateEngineContext;
  input: RunPortalBusinessFunctionInput;
  store: AcceleratorStateEngineStore;
  businessFunction: AcceleratorBusinessFunction;
  primitiveRunId: string;
  object: AcceleratorPortalObject;
  objectEvent: RunPortalBusinessFunctionResult["objectEvent"];
  outboxItems: readonly AcceleratorProjectionOutboxItem[];
}) {
  await args.store.recordPortalObject(args.object);
  await args.store.recordPortalObjectEvent(args.objectEvent);
  for (const item of args.outboxItems) await args.store.recordProjectionOutboxItem(item);
  await args.store.recordRuntimeTransition(buildRuntimeStateTransition({
    context: args.context,
    transitionType: "business_function.completed",
    sourceEventId: args.input.sourceEvent.sourceEventId,
    objectId: args.object.objectId,
    primitiveRunId: args.primitiveRunId,
    occurredAt: args.input.occurredAt ?? null,
    metadata: {
      businessFunctionId: args.businessFunction.functionId,
      projectionEffectCount: args.outboxItems.length,
    },
  }));
}

function buildProjectionOutboxItems(args: {
  context: AcceleratorStateEngineContext;
  input: RunPortalBusinessFunctionInput;
  businessFunction: AcceleratorBusinessFunction;
  objectId: string;
  scope: ResolvedAcceleratorRuntimeScope;
  primitiveRunId: string;
}) {
  return args.businessFunction.projectionEffects.map((effect) => buildProjectionOutboxItem({
    context: args.context,
    scope: args.scope,
    sourceEventId: args.input.sourceEvent.sourceEventId,
    objectId: args.objectId,
    primitiveRunId: args.primitiveRunId,
    businessFunctionId: args.businessFunction.functionId,
    effect,
    createdAt: args.input.occurredAt ?? null,
  }));
}

function buildProjectionOutboxItem(args: {
  context: AcceleratorStateEngineContext;
  scope: ResolvedAcceleratorRuntimeScope;
  sourceEventId: string;
  objectId: string;
  primitiveRunId: string;
  businessFunctionId: string;
  effect: AcceleratorProjectionOutboxItem["effect"];
  createdAt: string | null;
}): AcceleratorProjectionOutboxItem {
  const createdAt = args.createdAt ?? new Date().toISOString();
  const projectionTargetKind = projectionTargetKindForEffect(args.effect.target);
  const projectionTargetId = args.context.projectionTargetIdsByKind?.[projectionTargetKind]
    ?? (args.scope.projectionTargetKind === projectionTargetKind
    ? args.scope.projectionTargetId
    : null);
  return {
    schema: "accelerator.projection_outbox_item",
    version: 1,
    outboxItemId: `projection_outbox_${hashAcceleratorPrimitiveValue({
      tenantId: args.context.tenantId,
      portalId: args.scope.portalId,
      dataPlaneId: args.scope.dataPlaneId,
      runtimeScopeId: args.scope.runtimeScopeId,
      projectionTargetId,
      projectionTargetKind,
      releaseId: args.context.releaseId,
      objectId: args.objectId,
      primitiveRunId: args.primitiveRunId,
      effectId: args.effect.effectId,
    }).slice(0, 32)}`,
    tenantId: args.context.tenantId,
    portalId: args.scope.portalId,
    dataPlaneId: args.scope.dataPlaneId,
    runtimeScopeId: args.scope.runtimeScopeId,
    projectionTargetId,
    projectionTargetKind,
    releaseId: args.context.releaseId,
    sourceEventId: args.sourceEventId,
    objectId: args.objectId,
    primitiveRunId: args.primitiveRunId,
    businessFunctionId: args.businessFunctionId,
    effect: args.effect,
    status: "pending",
    createdAt,
    materializedAt: null,
  };
}

function projectionTargetKindForEffect(
  target: AcceleratorProjectionOutboxItem["effect"]["target"],
): AcceleratorProjectionTargetKind {
  if (target === "pack" || target === "widget" || target === "records") return "portal_projection";
  if (target === "vector" || target === "customer_vector_index") return "vector_index";
  if (target === "mcp" || target === "block_pocket") return "mcp_resource";
  return target;
}

function buildBusinessFunctionPrimitiveRunId(args: {
  context: AcceleratorStateEngineContext;
  input: RunPortalBusinessFunctionInput;
  businessFunction: AcceleratorBusinessFunction;
}) {
  return `primitive_run_${hashAcceleratorPrimitiveValue(args).slice(0, 32)}`;
}

function buildBusinessFunctionIdempotencyKey(args: {
  context: AcceleratorStateEngineContext;
  input: RunPortalBusinessFunctionInput;
  businessFunction: AcceleratorBusinessFunction;
  scope: ResolvedAcceleratorRuntimeScope;
}) {
  return [
    args.businessFunction.primitiveId,
    args.context.tenantId,
    args.scope.runtimeScopeId,
    args.scope.portalId,
    args.input.object.objectId,
    args.businessFunction.functionId,
    args.input.sourceEvent.sourceEventId,
    hashAcceleratorPrimitiveValue(args.input.input ?? {}),
  ].join(":");
}

function readPatchFromPrimitiveOutput(output: Record<string, unknown>) {
  const patch = output.patch;
  return patch && typeof patch === "object" && !Array.isArray(patch)
    ? patch as Record<string, unknown>
    : {};
}

function defaultPatchForBusinessFunction(args: {
  functionId: string;
  object: AcceleratorPortalObject;
  input: Record<string, unknown>;
}) {
  const { functionId } = args;
  if (functionId === "function.member.compute_readiness") {
    return buildRecognitionWeekReadinessPatch({
      canonicalFields: args.object.canonicalFields,
      derivedFields: args.object.derivedFields,
      input: args.input,
    });
  }
  if (functionId === "function.member.prepare_media_kit") {
    return buildMediaKitProjectionPatch({
      canonicalFields: args.object.canonicalFields,
      derivedFields: args.object.derivedFields,
      input: args.input,
    });
  }
  if (functionId === "function.member.summarize_tasks") {
    return buildMemberTasksProjectionPatch({
      canonicalFields: args.object.canonicalFields,
      derivedFields: args.object.derivedFields,
      input: args.input,
    });
  }
  if (functionId === "function.member.filter_announcements") {
    return buildAnnouncementsProjectionPatch({
      canonicalFields: args.object.canonicalFields,
      derivedFields: args.object.derivedFields,
      input: args.input,
    });
  }
  if (functionId === "function.member.publish_external_runtime_package") {
    return {};
  }
  if (functionId.startsWith("function.request.")) {
    return { requestRuntimeStatus: functionId.replace("function.request.", "") };
  }
  return { lastBusinessFunctionId: functionId };
}
