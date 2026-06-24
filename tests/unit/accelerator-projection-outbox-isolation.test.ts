import { describe, expect, it } from "vitest";
import { materializePortalProjectionEffects } from "@/lib/accelerator/state-engine/projection-outbox";
import {
  createInMemoryAcceleratorStateEngineStore,
  type AcceleratorProjectionOutboxItem,
  type AcceleratorStateEngineContext,
} from "@/lib/accelerator/state-engine";
import { buildWorkerTenantSecurityContext } from "@/lib/accelerator/orchestration/temporal/source-event-tenant-context";
import type { AcceleratorSourceEventIngestionTemporalInput } from "@/lib/accelerator/orchestration/temporal/source-event-workflow-contracts";

describe("projection outbox materialization isolation", () => {
  it("claims only the current workflow outbox item", async () => {
    const store = createInMemoryAcceleratorStateEngineStore();
    const context = buildContext();
    await store.recordProjectionOutboxItem(buildOutboxItem("outbox-1", "source-1", "object-1"));
    await store.recordProjectionOutboxItem(buildOutboxItem("outbox-2", "source-2", "object-2"));

    const result = await materializePortalProjectionEffects({
      context,
      store,
      claimOwnerId: "workflow-source-1",
      sourceEventId: "source-1",
      objectId: "object-1",
      outboxItemIds: ["outbox-1"],
      materializedAt: "2026-05-18T12:00:00.000Z",
    });

    expect(result.projections).toHaveLength(1);
    expect(result.projections[0]).toMatchObject({
      sourceEventId: "source-1",
      objectId: "object-1",
      outputRef: "widget://business-function-1/object-1",
    });
    const items = await store.listProjectionOutboxItems({
      tenantId: context.tenantId,
      portalId: context.portalId,
      releaseId: context.releaseId,
    });
    expect(items.find((item) => item.outboxItemId === "outbox-1")?.status).toBe("materialized");
    expect(items.find((item) => item.outboxItemId === "outbox-2")?.status).toBe("pending");
    expect(await store.listObjectProjections(context)).toHaveLength(1);
  });

  it("is idempotent after a partial retry for the same claimed outbox item", async () => {
    const store = createInMemoryAcceleratorStateEngineStore();
    const context = buildContext();
    await store.recordProjectionOutboxItem(buildOutboxItem("outbox-1", "source-1", "object-1"));

    const first = await materializePortalProjectionEffects({
      context,
      store,
      claimOwnerId: "workflow-source-1",
      sourceEventId: "source-1",
      objectId: "object-1",
      outboxItemIds: ["outbox-1"],
      materializedAt: "2026-05-18T12:00:00.000Z",
    });
    const retry = await materializePortalProjectionEffects({
      context,
      store,
      claimOwnerId: "workflow-source-1",
      sourceEventId: "source-1",
      objectId: "object-1",
      outboxItemIds: ["outbox-1"],
      materializedAt: "2026-05-18T12:00:01.000Z",
    });

    expect(first.projections).toHaveLength(1);
    expect(retry.projections).toHaveLength(0);
    expect(await store.listObjectProjections(context)).toHaveLength(1);
  });

  it("lets concurrent source-event workflows materialize their own claims independently", async () => {
    const store = createInMemoryAcceleratorStateEngineStore();
    const context = buildContext();
    await store.recordProjectionOutboxItem(buildOutboxItem("outbox-1", "source-1", "object-1"));
    await store.recordProjectionOutboxItem(buildOutboxItem("outbox-2", "source-2", "object-2"));

    const first = await materializePortalProjectionEffects({
      context,
      store,
      claimOwnerId: "workflow-source-1",
      sourceEventId: "source-1",
      objectId: "object-1",
      outboxItemIds: ["outbox-1"],
      materializedAt: "2026-05-18T12:00:00.000Z",
    });
    const second = await materializePortalProjectionEffects({
      context,
      store,
      claimOwnerId: "workflow-source-2",
      sourceEventId: "source-2",
      objectId: "object-2",
      outboxItemIds: ["outbox-2"],
      materializedAt: "2026-05-18T12:00:02.000Z",
    });

    expect(first.projections.map((projection) => projection.sourceEventId)).toEqual(["source-1"]);
    expect(second.projections.map((projection) => projection.sourceEventId)).toEqual(["source-2"]);
    expect(await store.listObjectProjections(context)).toHaveLength(2);
  });

  it("guards a claimed outbox item from a competing workflow owner", async () => {
    const store = createInMemoryAcceleratorStateEngineStore();
    const context = buildContext();
    await store.recordProjectionOutboxItem(buildOutboxItem("outbox-1", "source-1", "object-1"));

    const firstClaim = await store.claimProjectionOutboxItems({
      scope: context,
      claimOwnerId: "workflow-source-1",
      claimedAt: "2026-05-18T12:00:00.000Z",
      outboxItemIds: ["outbox-1"],
      sourceEventId: "source-1",
      objectId: "object-1",
    });
    const competingClaim = await store.claimProjectionOutboxItems({
      scope: context,
      claimOwnerId: "workflow-source-2",
      claimedAt: "2026-05-18T12:00:01.000Z",
      outboxItemIds: ["outbox-1"],
      sourceEventId: "source-1",
      objectId: "object-1",
    });

    expect(firstClaim).toHaveLength(1);
    expect(competingClaim).toHaveLength(0);
    await expect(materializePortalProjectionEffects({
      context,
      store,
      claimOwnerId: "workflow-source-2",
      sourceEventId: "source-1",
      objectId: "object-1",
      outboxItemIds: ["outbox-1"],
      materializedAt: "2026-05-18T12:00:02.000Z",
    })).rejects.toThrow("Projection outbox claim missed");
  });
});

function buildContext(): AcceleratorStateEngineContext {
  const input = buildSourceInput("source-1");
  return {
    tenantContext: buildWorkerTenantSecurityContext(input, "2026-05-18T11:59:00.000Z"),
    tenantId: input.tenantId,
    portalId: input.portalId,
    releaseId: input.releaseId,
    surface: "worker",
  };
}

function buildSourceInput(externalId: string): AcceleratorSourceEventIngestionTemporalInput {
  return {
    tenantId: "tenant-1",
    portalId: "portal-1",
    releaseId: "release-1",
    sourceKind: "manual",
    objectClass: "startup",
    externalId,
    rawPayloadRef: null,
    normalizedPayload: {},
    businessFunctionIds: [],
    inputHash: `hash-${externalId}`,
    actorId: "worker-1",
  };
}

function buildOutboxItem(
  outboxItemId: string,
  sourceEventId: string,
  objectId: string,
): AcceleratorProjectionOutboxItem {
  return {
    schema: "accelerator.projection_outbox_item",
    version: 1,
    outboxItemId,
    tenantId: "tenant-1",
    portalId: "portal-1",
    releaseId: "release-1",
    sourceEventId,
    objectId,
    primitiveRunId: `primitive-${objectId}`,
    businessFunctionId: "business-function-1",
    effect: {
      effectId: `effect-${outboxItemId}`,
      channel: "object_projection.widget",
      reason: "test",
      target: "widget",
      freshnessTtlSeconds: 300,
      requiredLineage: ["source_event", "portal_object", "primitive_run", "release"],
    },
    status: "pending",
    createdAt: "2026-05-18T11:59:30.000Z",
    materializedAt: null,
  };
}
