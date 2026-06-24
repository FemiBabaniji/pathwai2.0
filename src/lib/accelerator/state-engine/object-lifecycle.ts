import {
  buildAcceleratorPortalObjectCandidate,
  buildAcceleratorPortalObjectEvent,
  patchAcceleratorPortalObject,
  resolveAcceleratorPortalObjectIdentity,
  type AcceleratorPortalObject,
} from "@/lib/accelerator/object-system";
import {
  assertExternalFieldAuthorityForCanonicalPatch,
  buildExternalObjectBinding,
  buildSourcePayloadRef,
  type AcceleratorExternalAuthoritySystemKind,
} from "@/lib/accelerator/external-authority";
import type { AcceleratorStateEngineContext, AdvancePortalObjectStateInput } from "./contracts";
import { assertStateEngineContext } from "./security";
import type { AcceleratorStateEngineStore } from "./store";
import { buildRuntimeStateTransition } from "./transitions";
import { resolveStateEngineRuntimeScope } from "./runtime-scope";

export async function advancePortalObjectState(args: {
  context: AcceleratorStateEngineContext;
  input: AdvancePortalObjectStateInput;
  store: AcceleratorStateEngineStore;
}) {
  const context = assertStateEngineContext(args.context);
  const scope = resolveStateEngineRuntimeScope(context);
  const candidates = await args.store.listPortalObjects({
    tenantId: context.tenantId,
    portalId: scope.portalId,
    dataPlaneId: scope.dataPlaneId,
    runtimeScopeId: scope.runtimeScopeId,
    objectClass: args.input.objectClass,
  });
  const canonicalFields = buildSourceEventCanonicalPatch(args.input);
  const fieldAuthorityRules = await args.store.listFieldAuthorityRules({
    tenantId: context.tenantId,
    portalId: scope.portalId,
    dataPlaneId: scope.dataPlaneId,
    runtimeScopeId: scope.runtimeScopeId,
  });
  assertExternalFieldAuthorityForCanonicalPatch({
    rules: fieldAuthorityRules,
    sourceEvent: args.input.sourceEvent,
    objectClass: args.input.objectClass,
    patch: canonicalFields,
  });
  const resolution = resolveAcceleratorPortalObjectIdentity({
    sourceEvent: args.input.sourceEvent,
    objectClass: args.input.objectClass,
    candidates,
  });

  if (resolution.status === "conflict" || resolution.status === "review_required") {
    const transition = buildRuntimeStateTransition({
      context,
      transitionType: "operator.review_required",
      sourceEventId: args.input.sourceEvent.sourceEventId,
      metadata: { resolutionStatus: resolution.status },
    });
    await args.store.recordRuntimeTransition(transition);
    return { resolution, object: null, objectEvent: null, transition };
  }

  if (resolution.status === "exact") {
    const patched = patchAcceleratorPortalObject({
      object: resolution.object,
      sourceEventId: args.input.sourceEvent.sourceEventId,
      releaseId: context.releaseId,
      patch: canonicalFields,
      lifecycleState: "active",
      occurredAt: args.input.sourceEvent.acceptedAt,
    });
    await args.store.recordPortalObject(patched.object);
    await args.store.recordPortalObjectEvent(patched.event);
    await recordExternalAuthorityArtifacts(args.store, args.input, patched.object);
    return {
      resolution,
      object: patched.object,
      objectEvent: patched.event,
      transition: await recordObjectTransition(args.store, context, patched.object.objectId, args.input.sourceEvent.sourceEventId),
    };
  }

  const candidate = buildAcceleratorPortalObjectCandidate({
    sourceEvent: args.input.sourceEvent,
    objectClass: args.input.objectClass,
    canonicalFields,
  });
  const event = buildAcceleratorPortalObjectEvent({
    eventType: "instantiated",
    nextObject: candidate,
    sourceEventId: args.input.sourceEvent.sourceEventId,
    releaseId: context.releaseId,
    occurredAt: args.input.sourceEvent.acceptedAt,
  });
  await args.store.recordPortalObject(candidate);
  await args.store.recordPortalObjectEvent(event);
  await recordExternalAuthorityArtifacts(args.store, args.input, candidate);

  return {
    resolution,
    object: candidate,
    objectEvent: event,
    transition: await recordObjectTransition(args.store, context, candidate.objectId, args.input.sourceEvent.sourceEventId),
  };
}

async function recordExternalAuthorityArtifacts(
  store: AcceleratorStateEngineStore,
  input: AdvancePortalObjectStateInput,
  object: AcceleratorPortalObject,
) {
  if (!input.sourceEvent.externalAuthorityRef) return;
  await store.recordSourcePayloadRef(buildSourcePayloadRef({ sourceEvent: input.sourceEvent }));
  await store.recordExternalObjectBinding(buildExternalObjectBinding({
    sourceEvent: input.sourceEvent,
    objectId: object.objectId,
    objectClass: object.objectClass,
    externalSystemKind: externalSystemKindForSource(input.sourceEvent.sourceKind),
    fieldAuthorityRuleSetId: input.sourceEvent.externalAuthorityRef.authorityRuleSetId ?? "authority_rules.default",
  }));
}

function externalSystemKindForSource(sourceKind: AdvancePortalObjectStateInput["sourceEvent"]["sourceKind"]): AcceleratorExternalAuthoritySystemKind {
  if (sourceKind === "airtable") return "airtable";
  if (sourceKind === "webhook") return "webhook";
  if (sourceKind === "portal_upload" || sourceKind === "document_workspace") return "object_store";
  return "custom";
}

function buildSourceEventCanonicalPatch(input: AdvancePortalObjectStateInput) {
  if (input.canonicalFields) return input.canonicalFields;
  if (input.sourceEvent.payloadStoragePolicy !== "hash_ref_only") {
    return input.sourceEvent.normalizedPayload;
  }
  return {
    sourceEventId: input.sourceEvent.sourceEventId,
    externalObjectId: input.sourceEvent.externalAuthorityRef?.externalObjectId ?? input.sourceEvent.externalId ?? null,
    externalAuthorityRef: input.sourceEvent.externalAuthorityRef ?? null,
  };
}

async function recordObjectTransition(
  store: AcceleratorStateEngineStore,
  context: AcceleratorStateEngineContext,
  objectId: string,
  sourceEventId: string,
) {
  const transition = buildRuntimeStateTransition({
    context,
    transitionType: "object.candidate_created",
    sourceEventId,
    objectId,
  });
  await store.recordRuntimeTransition(transition);
  return transition;
}
