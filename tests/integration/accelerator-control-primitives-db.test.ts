import { describe, expect, it } from "vitest";
import {
  buildFixtureReleaseGraphInput,
  CONTROL_PLANE_FIXTURE,
  CONTROL_PLANE_FIXTURE_BLOCKS,
  CONTROL_PLANE_FIXTURE_SCOPE,
  createAcceleratorControlPlaneFlowHarness,
} from "../fixtures/accelerator-control-plane-flow";

describe("accelerator control primitives database and security seams", () => {
  it("enforces tenant policy and keeps snapshot reads non-mutating", async () => {
    const harness = createAcceleratorControlPlaneFlowHarness();

    await expect(harness.runPrimitive("accelerator.lineage.read_timeline", CONTROL_PLANE_FIXTURE_SCOPE, {
      actorId: "operator-other",
      actorClass: "operator",
      tenantId: "tenant_other",
      portalId: CONTROL_PLANE_FIXTURE_SCOPE.portalId,
      permissionClasses: ["accelerator.lineage.read"],
    })).rejects.toThrow("tenant");

    const before = await harness.store.listLineageEvents(CONTROL_PLANE_FIXTURE_SCOPE);
    await harness.runPrimitive("accelerator.snapshot.read_runtime", CONTROL_PLANE_FIXTURE_SCOPE);
    const after = await harness.store.listLineageEvents(CONTROL_PLANE_FIXTURE_SCOPE);
    expect(after).toHaveLength(before.length);
  });

  it("allows worker and operator projection materialization through the primitive runtime", async () => {
    const workerHarness = createAcceleratorControlPlaneFlowHarness();
    const workerProjection = await workerHarness.runtime.run<Record<string, unknown>, Record<string, unknown>>({
      primitiveId: "accelerator.projection.materialize_outbox",
      actor: {
        actorId: "worker-1",
        actorClass: "worker",
        tenantId: CONTROL_PLANE_FIXTURE_SCOPE.tenantId,
        portalId: CONTROL_PLANE_FIXTURE_SCOPE.portalId,
        permissionClasses: ["accelerator.projection_outbox.write"],
      },
      scope: {
        tenantId: CONTROL_PLANE_FIXTURE_SCOPE.tenantId,
        portalId: CONTROL_PLANE_FIXTURE_SCOPE.portalId,
        requestedSurface: "worker",
      },
      input: CONTROL_PLANE_FIXTURE_SCOPE,
      store: workerHarness.runStore,
    });

    const operatorHarness = createAcceleratorControlPlaneFlowHarness();
    const operatorProjection = await operatorHarness.runPrimitive(
      "accelerator.projection.materialize_outbox",
      CONTROL_PLANE_FIXTURE_SCOPE,
    );

    expect(workerProjection).toMatchObject({ materializedCount: 1 });
    expect(operatorProjection).toMatchObject({ materializedCount: 1 });
  });

  it("upserts duplicate dispatch/response and versions changed payloads by source event", async () => {
    const harness = createAcceleratorControlPlaneFlowHarness();
    await harness.runPrimitive("accelerator.release.bind_graph", buildFixtureReleaseGraphInput());
    const request = await harness.runPrimitive("accelerator.request.create", {
      ...CONTROL_PLANE_FIXTURE_SCOPE,
      objectId: CONTROL_PLANE_FIXTURE.object,
      blocks: CONTROL_PLANE_FIXTURE_BLOCKS,
    });
    const requestId = String(request.requestId);
    const dispatchInput = {
      ...CONTROL_PLANE_FIXTURE_SCOPE,
      requestId,
      channel: "portal_notification",
      recipient: CONTROL_PLANE_FIXTURE.recipient,
    };
    const responseInput = {
      ...CONTROL_PLANE_FIXTURE_SCOPE,
      requestId,
      sourceKind: "portal_upload",
      respondentId: CONTROL_PLANE_FIXTURE.object,
      payload: CONTROL_PLANE_FIXTURE.responsePayload,
      rawPayloadRef: "portal_upload://tenant_mipad/member_honoree_001/speaker-deck.pdf",
    };

    await harness.runPrimitive("accelerator.request.dispatch", dispatchInput);
    await harness.runPrimitive("accelerator.request.dispatch", dispatchInput);
    const firstResponse = await harness.runPrimitive("accelerator.request.capture_response", responseInput);
    await harness.runPrimitive("accelerator.request.capture_response", responseInput);
    const changedResponse = await harness.runPrimitive("accelerator.request.capture_response", {
      ...responseInput,
      payload: { ...CONTROL_PLANE_FIXTURE.responsePayload, "speaker.topic": "Responsible AI" },
    });

    expect(await harness.store.listDispatches(requestId)).toHaveLength(1);
    expect(await harness.store.listResponses(requestId)).toHaveLength(2);
    expect(changedResponse.sourceEventId).not.toBe(firstResponse.sourceEventId);
    expect((await harness.store.listLineageEvents(CONTROL_PLANE_FIXTURE_SCOPE))
      .some((event) => JSON.stringify(event).includes("speaker-deck.pdf"))).toBe(false);
  });
});
