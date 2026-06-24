import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildFixtureReleaseGraphInput,
  CONTROL_PLANE_FIXTURE,
  CONTROL_PLANE_FIXTURE_BLOCKS,
  CONTROL_PLANE_FIXTURE_SCOPE,
  createAcceleratorControlPlaneFlowHarness,
} from "../fixtures/accelerator-control-plane-flow";

describe("accelerator control primitives headless flow", () => {
  it("runs release graph to request, projection, snapshot, lineage, and MCP retrieval without UI state", async () => {
    const harness = createAcceleratorControlPlaneFlowHarness();

    const release = await harness.runPrimitive("accelerator.release.bind_graph", buildFixtureReleaseGraphInput());
    const request = await harness.runPrimitive("accelerator.request.create", {
      ...CONTROL_PLANE_FIXTURE_SCOPE,
      objectId: CONTROL_PLANE_FIXTURE.object,
      requesterId: "operator-mipad",
      blocks: CONTROL_PLANE_FIXTURE_BLOCKS,
    });
    const requestId = String(request.requestId);
    const missing = await harness.runPrimitive("accelerator.request.evaluate_completion", {
      ...CONTROL_PLANE_FIXTURE_SCOPE,
      requestId,
    });
    const dispatch = await harness.runPrimitive("accelerator.request.dispatch", {
      ...CONTROL_PLANE_FIXTURE_SCOPE,
      requestId,
      channel: "portal_notification",
      recipient: CONTROL_PLANE_FIXTURE.recipient,
    });
    const response = await harness.runPrimitive("accelerator.request.capture_response", {
      ...CONTROL_PLANE_FIXTURE_SCOPE,
      requestId,
      sourceKind: "portal_upload",
      respondentId: CONTROL_PLANE_FIXTURE.object,
      payload: CONTROL_PLANE_FIXTURE.responsePayload,
      rawPayloadRef: "portal_upload://tenant_mipad/member_honoree_001/speaker-deck.pdf",
    });
    const completion = await harness.runPrimitive("accelerator.request.evaluate_completion", {
      ...CONTROL_PLANE_FIXTURE_SCOPE,
      requestId,
    });
    const projection = await harness.runPrimitive("accelerator.projection.materialize_outbox", {
      ...CONTROL_PLANE_FIXTURE_SCOPE,
      limit: 10,
    });
    await harness.runPrimitive("accelerator.projection.materialize_outbox", {
      ...CONTROL_PLANE_FIXTURE_SCOPE,
      limit: 10,
    });
    const snapshot = await harness.runPrimitive("accelerator.snapshot.read_runtime", CONTROL_PLANE_FIXTURE_SCOPE);
    const timeline = await harness.runPrimitive("accelerator.lineage.read_timeline", {
      ...CONTROL_PLANE_FIXTURE_SCOPE,
      requestId,
    });

    expect(release).toMatchObject({ nodeCount: 3, releaseId: CONTROL_PLANE_FIXTURE_SCOPE.releaseId });
    expect((await harness.store.readRequest(requestId))?.blocks.map((block) => block.blockId)).toEqual(
      CONTROL_PLANE_FIXTURE_BLOCKS.map((block) => block.blockId),
    );
    expect(missing).toMatchObject({
      status: "partially_completed",
      missingBlockIds: CONTROL_PLANE_FIXTURE_BLOCKS.map((block) => block.blockId),
    });
    expect(dispatch).toMatchObject({ status: "sent", channel: "portal_notification" });
    expect(response).toMatchObject({ sourceEventId: expect.stringContaining("source_event_") });
    expect(await harness.store.listResponses(requestId)).toEqual([
      expect.objectContaining({ payload: CONTROL_PLANE_FIXTURE.responsePayload }),
    ]);
    expect(completion).toMatchObject({ status: "completed", missingBlockIds: [] });
    expect(projection).toMatchObject({ materializedCount: 1, transitionIds: [expect.any(String)] });
    expect(snapshot).toMatchObject({ transitionCount: 1 });
    expect(timeline).toMatchObject({ eventCount: expect.any(Number) });
    expectTimelineIsOrdered(timeline.events as Array<{ occurredAt: string }>);
    expect((timeline.events as Array<{ parentLatch: string | null; childLatch: string | null }>))
      .toEqual(expect.arrayContaining([
        expect.objectContaining({ parentLatch: requestId }),
        expect.objectContaining({ childLatch: requestId }),
      ]));
    expect(await harness.store.listDispatches(requestId)).toHaveLength(1);
    expect(await harness.store.listResponses(requestId)).toHaveLength(1);
  });

  it("keeps the control-plane harness free of UI imports", () => {
    const root = path.join(process.cwd(), "src/lib/accelerator/control-plane");
    const offenders = fs.readdirSync(root)
      .filter((file) => file.endsWith(".ts"))
      .filter((file) => /@\/components|next\/|react/.test(fs.readFileSync(path.join(root, file), "utf8")));

    expect(offenders).toEqual([]);
  });
});

function expectTimelineIsOrdered(events: Array<{ occurredAt: string }>) {
  expect(events.map((event) => event.occurredAt)).toEqual(
    [...events].map((event) => event.occurredAt).sort(),
  );
}
