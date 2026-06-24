import { describe, expect, it } from "vitest";
import {
  AcceleratorPrimitiveRuntime,
  type AcceleratorPrimitiveRunRecord,
} from "@/lib/accelerator/primitives";
import { registerAcceleratorControlPlanePrimitiveHandlers } from "@/lib/accelerator/control-plane";
import {
  buildFixtureReleaseGraphInput,
  CONTROL_PLANE_FIXTURE,
  CONTROL_PLANE_FIXTURE_BLOCKS,
  CONTROL_PLANE_FIXTURE_SCOPE,
  createAcceleratorControlPlaneFlowHarness,
} from "../fixtures/accelerator-control-plane-flow";

describe("accelerator control primitives operability", () => {
  it("emits run observability, cache tags, materialization counts, and time-window lineage", async () => {
    const harness = createAcceleratorControlPlaneFlowHarness();
    const release = await harness.runPrimitive("accelerator.release.bind_graph", buildFixtureReleaseGraphInput());
    const request = await harness.runPrimitive("accelerator.request.create", {
      ...CONTROL_PLANE_FIXTURE_SCOPE,
      objectId: CONTROL_PLANE_FIXTURE.object,
      blocks: CONTROL_PLANE_FIXTURE_BLOCKS,
    });
    const requestId = String(request.requestId);
    await harness.runPrimitive("accelerator.request.capture_response", {
      ...CONTROL_PLANE_FIXTURE_SCOPE,
      requestId,
      sourceKind: "portal_upload",
      payload: CONTROL_PLANE_FIXTURE.responsePayload,
    });
    const projection = await harness.runPrimitive("accelerator.projection.materialize_outbox", {
      ...CONTROL_PLANE_FIXTURE_SCOPE,
      limit: 1,
    });
    const windowedTimeline = await harness.runPrimitive("accelerator.lineage.read_timeline", {
      ...CONTROL_PLANE_FIXTURE_SCOPE,
      requestId,
      since: "2026-05-16T15:02:00.000Z",
      until: "2026-05-16T15:07:00.000Z",
    });

    expect(release).toMatchObject({ graphHash: CONTROL_PLANE_FIXTURE.graphHash });
    expect(projection).toMatchObject({ materializedCount: 1 });
    expect(windowedTimeline.eventCount).toBeGreaterThan(0);
    expect(harness.runRecords.filter((record) => record.status === "succeeded").every((record) => (
      record.observability.schema === "accelerator.primitive_observability"
        && record.observability.primitiveId === record.primitiveId
        && record.observability.releaseId === record.releaseId
    ))).toBe(true);
    expect(harness.runRecords.some((record) => (
      record.cacheTags.some((tag) => tag.includes(CONTROL_PLANE_FIXTURE_SCOPE.tenantId))
        && record.cacheTags.some((tag) => tag.includes(CONTROL_PLANE_FIXTURE_SCOPE.portalId))
    ))).toBe(true);
  });

  it("records failed primitive runs with retryable class context", async () => {
    const runtime = new AcceleratorPrimitiveRuntime();
    const records: AcceleratorPrimitiveRunRecord[] = [];
    registerAcceleratorControlPlanePrimitiveHandlers({ runtime, store: null });

    await expect(runtime.run<Record<string, unknown>, Record<string, unknown>>({
      primitiveId: "accelerator.request.dispatch",
      actor: {
        actorId: "worker-1",
        actorClass: "worker",
        tenantId: CONTROL_PLANE_FIXTURE_SCOPE.tenantId,
        portalId: CONTROL_PLANE_FIXTURE_SCOPE.portalId,
        permissionClasses: ["accelerator.request.dispatch"],
      },
      scope: {
        tenantId: CONTROL_PLANE_FIXTURE_SCOPE.tenantId,
        portalId: CONTROL_PLANE_FIXTURE_SCOPE.portalId,
        requestedSurface: "worker",
      },
      input: {
        ...CONTROL_PLANE_FIXTURE_SCOPE,
        requestId: CONTROL_PLANE_FIXTURE.request,
        channel: "portal_notification",
        recipient: CONTROL_PLANE_FIXTURE.recipient,
      },
      store: {
        rememberIdempotency: () => undefined,
        recordRun: (record) => {
          records.push(record);
        },
      },
    })).rejects.toThrow("control-plane store");

    expect(records.at(-1)).toMatchObject({
      primitiveId: "accelerator.request.dispatch",
      status: "failed",
      errorClass: "resource",
      errorMessage: expect.stringContaining("control-plane store"),
    });
  });
});
