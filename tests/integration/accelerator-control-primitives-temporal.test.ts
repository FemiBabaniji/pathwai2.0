import { describe, expect, it } from "vitest";
import {
  AcceleratorPrimitiveRuntime,
  type AcceleratorPrimitiveRunRecord,
} from "@/lib/accelerator/primitives";
import { registerAcceleratorControlPlanePrimitiveHandlers } from "@/lib/accelerator/control-plane";
import {
  CONTROL_PLANE_FIXTURE,
  CONTROL_PLANE_FIXTURE_BLOCKS,
  CONTROL_PLANE_FIXTURE_SCOPE,
  createAcceleratorControlPlaneFlowHarness,
} from "../fixtures/accelerator-control-plane-flow";

describe("accelerator control primitives Temporal orchestration", () => {
  it("runs dispatch, response evaluation, and projection activities through primitive runtime with retry-safe state", async () => {
    const harness = createAcceleratorControlPlaneFlowHarness();
    const workflowMemo = {
      tenantId: CONTROL_PLANE_FIXTURE_SCOPE.tenantId,
      portalId: CONTROL_PLANE_FIXTURE_SCOPE.portalId,
      releaseId: CONTROL_PLANE_FIXTURE_SCOPE.releaseId,
      sourceEventId: "source_event_speaker_readiness_001",
    };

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
    await harness.runPrimitive("accelerator.request.capture_response", responseInput);
    await harness.runPrimitive("accelerator.request.capture_response", responseInput);
    const completion = await harness.runPrimitive("accelerator.request.evaluate_completion", {
      ...CONTROL_PLANE_FIXTURE_SCOPE,
      requestId,
    });
    await harness.runPrimitive("accelerator.projection.materialize_outbox", CONTROL_PLANE_FIXTURE_SCOPE);
    await harness.runPrimitive("accelerator.projection.materialize_outbox", CONTROL_PLANE_FIXTURE_SCOPE);
    const replayedSnapshot = await harness.runPrimitive("accelerator.snapshot.read_runtime", CONTROL_PLANE_FIXTURE_SCOPE);

    expect(workflowMemo).toMatchObject({ tenantId: "tenant_mipad", portalId: "portal_honoree_portfolio" });
    expect(completion).toMatchObject({ status: "completed" });
    expect(await harness.store.listDispatches(requestId)).toHaveLength(1);
    expect(await harness.store.listResponses(requestId)).toHaveLength(1);
    expect(replayedSnapshot).toMatchObject({ transitionCount: 1 });
    expect(harness.runRecords.map((record) => record.primitiveId)).toEqual(expect.arrayContaining([
      "accelerator.request.dispatch",
      "accelerator.request.capture_response",
      "accelerator.request.evaluate_completion",
      "accelerator.projection.materialize_outbox",
    ]));
  });

  it("records primitive failure status for workflow activity errors", async () => {
    const runtime = new AcceleratorPrimitiveRuntime();
    const records: AcceleratorPrimitiveRunRecord[] = [];
    registerAcceleratorControlPlanePrimitiveHandlers({ runtime, store: null });

    await expect(runtime.run<Record<string, unknown>, Record<string, unknown>>({
      primitiveId: "accelerator.request.create",
      actor: {
        actorId: "worker-1",
        actorClass: "worker",
        tenantId: CONTROL_PLANE_FIXTURE_SCOPE.tenantId,
        portalId: CONTROL_PLANE_FIXTURE_SCOPE.portalId,
        permissionClasses: ["accelerator.request.write"],
      },
      scope: {
        tenantId: CONTROL_PLANE_FIXTURE_SCOPE.tenantId,
        portalId: CONTROL_PLANE_FIXTURE_SCOPE.portalId,
        requestedSurface: "worker",
      },
      input: {
        ...CONTROL_PLANE_FIXTURE_SCOPE,
        objectId: CONTROL_PLANE_FIXTURE.object,
        blocks: CONTROL_PLANE_FIXTURE_BLOCKS,
      },
      store: {
        rememberIdempotency: () => undefined,
        recordRun: (record) => {
          records.push(record);
        },
      },
    })).rejects.toThrow("control-plane store");

    expect(records.map((record) => record.status)).toEqual(["started", "failed"]);
  });
});
