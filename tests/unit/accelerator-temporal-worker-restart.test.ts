import { describe, expect, it } from "vitest";
import {
  createAcceleratorTemporalActivities,
  type AcceleratorSourceEventIngestionTemporalInput,
} from "@/lib/accelerator/orchestration";
import { createInMemoryAcceleratorStateEngineStore } from "@/lib/accelerator/state-engine";

describe("accelerator Temporal worker restart behavior", () => {
  it("continues source-event materialization after a fresh worker activity factory is created", async () => {
    const stateEngineStore = createInMemoryAcceleratorStateEngineStore();
    const beforeRestart = createAcceleratorTemporalActivities({
      db: null,
      localHarness: true,
      stateEngineStore,
      now: () => "2026-05-18T12:00:00.000Z",
    });
    const input = buildSourceInput();
    const context = await beforeRestart.load_state_engine_runtime_context(input);
    const sourceEvent = await beforeRestart.ingest_portal_source_event(context, input);
    const object = await beforeRestart.advance_portal_object_state(context, sourceEvent.sourceEventId, input);
    const functions = await beforeRestart.run_portal_business_functions(
      context,
      sourceEvent.sourceEventId,
      object.objectId,
      input,
    );

    const afterRestart = createAcceleratorTemporalActivities({
      db: null,
      localHarness: true,
      stateEngineStore,
      now: () => "2026-05-18T12:00:05.000Z",
    });
    const projection = await afterRestart.materialize_projection_outbox(
      context,
      input,
      sourceEvent.sourceEventId,
      object.objectId,
      functions.outboxItemIds,
    );
    const snapshot = await afterRestart.read_runtime_snapshot(context);

    expect(projection.projectionIds).toHaveLength(functions.outboxItemIds.length);
    expect(snapshot).toMatchObject({
      sourceEventCount: 1,
      objectCount: 1,
      projectionCount: projection.projectionIds.length,
    });
  });
});

function buildSourceInput(): AcceleratorSourceEventIngestionTemporalInput {
  return {
    tenantId: "tenant-1",
    portalId: "portal-1",
    releaseId: "release-1",
    sourceKind: "airtable",
    objectClass: "member",
    externalId: "source-restart-1",
    rawPayloadRef: null,
    normalizedPayload: {
      email: "restart@example.com",
      name: "Restart Member",
    },
    businessFunctionIds: ["function.member.compute_readiness"],
    inputHash: "restart-input-hash",
    actorId: "worker-1",
  };
}
