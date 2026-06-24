import { buildAcceleratorSourceEvent } from "@/lib/accelerator/object-system";
import { assertHashRefOnlySourceEventBoundary } from "@/lib/accelerator/external-authority";
import type { AcceleratorStateEngineContext, IngestPortalSourceEventInput } from "./contracts";
import { assertStateEngineContext } from "./security";
import type { AcceleratorStateEngineStore } from "./store";
import { buildRuntimeStateTransition } from "./transitions";
import { resolveStateEngineRuntimeScope } from "./runtime-scope";

export async function ingestPortalSourceEvent(args: {
  context: AcceleratorStateEngineContext;
  input: IngestPortalSourceEventInput;
  store: AcceleratorStateEngineStore;
}) {
  const context = assertStateEngineContext(args.context);
  const scope = resolveStateEngineRuntimeScope(context);
  const sourceEvent = buildAcceleratorSourceEvent({
    sourceKind: args.input.sourceKind,
    tenantId: context.tenantId,
    portalId: scope.portalId,
    dataPlaneId: scope.dataPlaneId,
    runtimeScopeId: scope.runtimeScopeId,
    externalId: args.input.externalId ?? null,
    externalAuthorityRef: args.input.externalAuthorityRef ?? null,
    occurredAt: args.input.occurredAt ?? null,
    acceptedAt: args.input.acceptedAt ?? null,
    rawPayloadRef: args.input.rawPayloadRef ?? null,
    customerRawPayloadRef: args.input.customerRawPayloadRef ?? null,
    customerRawPayloadHash: args.input.customerRawPayloadHash ?? null,
    payloadStoragePolicy: args.input.payloadStoragePolicy ?? (scope.portalId ? "coarray_managed_copy" : "hash_ref_only"),
    redactedPayloadPreview: args.input.redactedPayloadPreview ?? null,
    normalizedPayload: args.input.normalizedPayload ?? {},
  });
  assertHashRefOnlySourceEventBoundary(sourceEvent);
  const transition = buildRuntimeStateTransition({
    context,
    transitionType: "source_event.captured",
    sourceEventId: sourceEvent.sourceEventId,
    occurredAt: sourceEvent.acceptedAt,
    metadata: {
      sourceKind: sourceEvent.sourceKind,
      sourceConnectorId: sourceEvent.sourceConnectorId,
      idempotencyKey: sourceEvent.idempotencyKey,
    },
  });

  await args.store.recordSourceEvent(sourceEvent);
  await args.store.recordRuntimeTransition(transition);

  return { sourceEvent, transition };
}
