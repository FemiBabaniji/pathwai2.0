import { describe, expect, it } from "vitest";
import {
  ACCELERATOR_CONTROL_PLANE_PRIMITIVE_IDS,
  listAcceleratorPrimitiveContracts,
} from "@/lib/accelerator/packet/primitive-contracts";
import {
  createInMemoryAcceleratorControlPlaneStore,
  getAcceleratorControlPlaneZodSchema,
  registerAcceleratorControlPlanePrimitiveHandlers,
} from "@/lib/accelerator/control-plane";
import {
  AcceleratorPrimitiveRuntime,
  parseAcceleratorPrimitiveSchema,
  type AcceleratorPrimitiveRunRecord,
} from "@/lib/accelerator/primitives";

describe("accelerator first-class control primitives", () => {
  it("has concrete Zod schemas for every control-plane input and output", () => {
    const controlContracts = listAcceleratorPrimitiveContracts()
      .filter((contract) => ACCELERATOR_CONTROL_PLANE_PRIMITIVE_IDS.includes(contract.primitiveId as never));

    expect(controlContracts).toHaveLength(ACCELERATOR_CONTROL_PLANE_PRIMITIVE_IDS.length);
    for (const contract of controlContracts) {
      expect(getAcceleratorControlPlaneZodSchema(contract.lifecycle.inputSchema)).toBeTruthy();
      expect(getAcceleratorControlPlaneZodSchema(contract.lifecycle.outputSchema)).toBeTruthy();
    }

    expect(parseAcceleratorPrimitiveSchema("accelerator.request.create.input", {
      tenantId: "tenant-1",
      portalId: "portal-1",
      releaseId: "release-1",
      objectId: "object-1",
      blocks: [{
        blockId: "block-1",
        blockType: "question",
        prompt: "What is missing?",
        required: true,
      }],
    })).toMatchObject({
      objectId: "object-1",
      requesterId: null,
      blocks: [expect.objectContaining({ evidenceKey: null })],
    });
  });

  it("provides a repository boundary for release graph, request, completion, and lineage state", async () => {
    const store = createInMemoryAcceleratorControlPlaneStore();
    const scope = { tenantId: "tenant-1", portalId: "portal-1", releaseId: "release-1" };

    await store.recordRequest({
      schema: "accelerator.request",
      version: 1,
      requestId: "request-1",
      ...scope,
      objectId: "object-1",
      requesterId: "operator-1",
      ownerId: null,
      status: "created",
      dueAt: null,
      blocks: [{
        blockId: "block-1",
        blockType: "upload",
        prompt: "Upload your latest deck.",
        required: true,
        evidenceKey: "deck",
      }],
      policy: {},
      createdAt: "2026-05-16T00:00:00.000Z",
      updatedAt: "2026-05-16T00:00:00.000Z",
    });
    await store.recordCompletion({
      schema: "accelerator.request_completion",
      version: 1,
      requestId: "request-1",
      ...scope,
      status: "partially_completed",
      missingBlockIds: ["block-1"],
      staleEvidenceKeys: [],
      nextAction: "nudge",
      evaluatedAt: "2026-05-16T00:05:00.000Z",
    });

    expect(await store.readRequest("request-1")).toMatchObject({ requestId: "request-1", status: "created" });
    expect(await store.readCompletion("request-1")).toMatchObject({ nextAction: "nudge" });
    expect((await store.listLineageEvents(scope)).map((event) => event.summary)).toEqual([
      "Request created.",
      "Request completion evaluated as partially_completed.",
    ]);
  });

  it("runs every control-plane primitive through policy, handlers, store state, and lineage", async () => {
    const runtime = new AcceleratorPrimitiveRuntime();
    const store = createInMemoryAcceleratorControlPlaneStore();
    const runRecords: AcceleratorPrimitiveRunRecord[] = [];
    registerAcceleratorControlPlanePrimitiveHandlers({
      runtime,
      store,
      now: fixedClock([
        "2026-05-16T10:00:00.000Z",
        "2026-05-16T10:01:00.000Z",
        "2026-05-16T10:02:00.000Z",
        "2026-05-16T10:03:00.000Z",
        "2026-05-16T10:04:00.000Z",
        "2026-05-16T10:05:00.000Z",
      ]),
    });
    const scope = { tenantId: "tenant-1", portalId: "portal-1", releaseId: "release-1" };
    const runtimeScope = { tenantId: scope.tenantId, portalId: scope.portalId, requestedSurface: "operator" as const };
    const runStore = {
      rememberIdempotency: () => undefined,
      recordRun: (record: AcceleratorPrimitiveRunRecord) => {
        runRecords.push(record);
      },
    };
    const runPrimitive = (primitiveId: string, permissionClass: string, input: Record<string, unknown>) => (
      runtime.run<Record<string, unknown>, Record<string, unknown>>({
        primitiveId,
        actor: {
          actorId: "operator-1",
          actorClass: "operator",
          tenantId: scope.tenantId,
          portalId: scope.portalId,
          permissionClasses: [permissionClass],
        },
        scope: runtimeScope,
        input,
        store: runStore,
      })
    );

    const release = await runPrimitive("accelerator.release.bind_graph", "accelerator.release_graph.write", {
      ...scope,
      graphHash: "graph-hash-1",
      manifestHash: "manifest-hash-1",
      nodes: [{
        nodeId: "business-function.member-portfolio",
        nodeType: "business_function",
        ref: "function.member_portfolio",
        version: "2026-05-16",
      }],
    });
    expect(release).toMatchObject({ releaseId: scope.releaseId, nodeCount: 1 });
    expect(await store.readReleaseGraphBinding(scope.releaseId)).toMatchObject({ graphHash: "graph-hash-1" });

    await expect(runPrimitive("accelerator.request.create", "accelerator.lineage.read", {
      ...scope,
      objectId: "honoree-member-1",
      blocks: [{ blockId: "member-name", blockType: "question", prompt: "Name", required: true }],
    })).rejects.toThrow("lacks accelerator.request.write");

    const request = await runPrimitive("accelerator.request.create", "accelerator.request.write", {
      ...scope,
      objectId: "honoree-member-1",
      requesterId: "operator-1",
      blocks: [{
        blockId: "profile.name",
        blockType: "question",
        prompt: "Confirm member name.",
        required: true,
        evidenceKey: "memberName",
      }, {
        blockId: "documents.government_id",
        blockType: "upload",
        prompt: "Upload government ID.",
        required: true,
        evidenceKey: "governmentId",
      }],
    });
    const requestId = String(request.requestId);
    expect(request).toMatchObject({ status: "created", blockCount: 2 });

    const dispatch = await runPrimitive("accelerator.request.dispatch", "accelerator.request.dispatch", {
      ...scope,
      requestId,
      channel: "portal_notification",
      recipient: "honoree@example.com",
    });
    expect(dispatch).toMatchObject({ status: "sent", channel: "portal_notification" });

    const response = await runPrimitive("accelerator.request.capture_response", "accelerator.request.response.write", {
      ...scope,
      requestId,
      sourceKind: "portal_upload",
      respondentId: "member-1",
      payload: { memberName: "MiPad Honoree", governmentId: "document-ref-1" },
      rawPayloadRef: "raw://portal-upload/document-ref-1",
    });
    expect(response).toMatchObject({ requestId, responseId: expect.any(String), sourceEventId: expect.any(String) });

    const completion = await runPrimitive("accelerator.request.evaluate_completion", "accelerator.request.evaluate", {
      ...scope,
      requestId,
    });
    expect(completion).toMatchObject({
      requestId,
      status: "completed",
      missingBlockIds: [],
      nextAction: "none",
    });

    expect(await runPrimitive("accelerator.projection.materialize_outbox", "accelerator.projection_outbox.write", {
      ...scope,
      limit: 10,
    })).toMatchObject({ materializedCount: 0, transitionIds: [] });
    expect(await runPrimitive("accelerator.snapshot.read_runtime", "accelerator.runtime_snapshot.read", {
      ...scope,
    })).toMatchObject({ objectCount: 0, transitionCount: 0 });

    const timeline = await runPrimitive("accelerator.lineage.read_timeline", "accelerator.lineage.read", {
      ...scope,
      requestId,
    });
    expect(timeline.eventCount).toBeGreaterThanOrEqual(4);
    expect((timeline.events as Array<{ summary: string }>).map((event) => event.summary)).toEqual(expect.arrayContaining([
      "Request created.",
      "Request dispatched.",
      "Request partially_completed.",
      "Request completion evaluated as completed.",
    ]));
    expect(runRecords.filter((record) => record.status === "succeeded")).toHaveLength(8);
    expect(runRecords).toHaveLength(16);
  });

  it("records a runtime failure when control-plane handlers are missing their store", async () => {
    const runtime = new AcceleratorPrimitiveRuntime();
    const runRecords: AcceleratorPrimitiveRunRecord[] = [];
    registerAcceleratorControlPlanePrimitiveHandlers({ runtime, store: null });

    await expect(runtime.run<Record<string, unknown>, Record<string, unknown>>({
      primitiveId: "accelerator.request.create",
      actor: {
        actorId: "operator-1",
        actorClass: "operator",
        tenantId: "tenant-1",
        portalId: "portal-1",
        permissionClasses: ["accelerator.request.write"],
      },
      scope: { tenantId: "tenant-1", portalId: "portal-1", requestedSurface: "operator" },
      input: {
        tenantId: "tenant-1",
        portalId: "portal-1",
        releaseId: "release-1",
        objectId: "object-1",
        blocks: [{ blockId: "member-name", blockType: "question", prompt: "Name", required: true }],
      },
      store: {
        rememberIdempotency: () => undefined,
        recordRun: (record: AcceleratorPrimitiveRunRecord) => {
          runRecords.push(record);
        },
      },
    })).rejects.toThrow("requires a control-plane store");
    expect(runRecords.map((record) => record.status)).toEqual(["started", "failed"]);
  });
});

function fixedClock(values: readonly string[]) {
  let index = 0;
  return () => values[Math.min(index++, values.length - 1)] ?? values[values.length - 1]!;
}
