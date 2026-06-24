import { describe, expect, it } from "vitest";
import {
  createInMemoryAcceleratorControlPlaneStore,
  runAcceleratorRequestLifecyclePrimitives,
} from "@/lib/accelerator/control-plane";

const scope = { tenantId: "tenant-1", portalId: "portal-1", releaseId: "release-1" };
const actor = {
  actorId: "operator-1",
  actorClass: "operator" as const,
  tenantId: scope.tenantId,
  portalId: scope.portalId,
  permissionClasses: [
    "accelerator.request.write",
    "accelerator.request.dispatch",
    "accelerator.request.response.write",
    "accelerator.request.evaluate",
    "accelerator.lineage.read",
  ],
};
const runtimeScope = { tenantId: scope.tenantId, portalId: scope.portalId, requestedSurface: "operator" as const };

describe("accelerator request lifecycle primitives", () => {
  it("routes questionnaire request creation, dispatch, response capture, completion, and lineage through primitives", async () => {
    const store = createInMemoryAcceleratorControlPlaneStore();
    const result = await runAcceleratorRequestLifecyclePrimitives({
      store,
      actor,
      runtimeScope,
      scope,
      objectId: "member-1",
      requesterId: "operator-1",
      blocks: [{
        blockId: "profile.name",
        blockType: "question",
        prompt: "Confirm member name.",
        required: true,
        evidenceKey: "memberName",
      }, {
        blockId: "documents.latest",
        blockType: "upload",
        prompt: "Upload the latest document.",
        required: true,
        evidenceKey: "latestDocument",
      }],
      dispatch: {
        channel: "portal_notification",
        recipient: "member@example.com",
      },
      response: {
        sourceKind: "portal_upload",
        respondentId: "member-1",
        payload: {
          memberName: "Ada Member",
          latestDocument: "document-ref-1",
        },
        rawPayloadRef: "raw://portal-upload/document-ref-1",
      },
      now: fixedClock([
        "2026-05-16T11:00:00.000Z",
        "2026-05-16T11:01:00.000Z",
        "2026-05-16T11:02:00.000Z",
        "2026-05-16T11:03:00.000Z",
      ]),
    });

    expect(result).toMatchObject({
      completionStatus: "completed",
      nextAction: "none",
      missingBlockIds: [],
      sourceEventId: expect.stringContaining("source_event_"),
      timelineEventCount: expect.any(Number),
    });
    expect(result.primitiveRuns.map((run) => run.primitiveId)).toEqual([
      "accelerator.request.create",
      "accelerator.request.dispatch",
      "accelerator.request.capture_response",
      "accelerator.request.evaluate_completion",
      "accelerator.lineage.read_timeline",
    ]);

    const lineage = await store.listLineageEvents(scope);
    const responseIndex = lineage.findIndex((event) => event.summary === "Request response captured.");
    const completionIndex = lineage.findIndex((event) => event.summary === "Request completion evaluated as completed.");
    expect(responseIndex).toBeGreaterThan(-1);
    expect(completionIndex).toBeGreaterThan(responseIndex);
    expect(lineage[responseIndex]?.metadata.sourceEventId).toBe(result.sourceEventId);
  });

  it("keeps missing and stale evidence explicit for request nudges", async () => {
    const result = await runAcceleratorRequestLifecyclePrimitives({
      store: createInMemoryAcceleratorControlPlaneStore(),
      actor,
      runtimeScope,
      scope,
      objectId: "member-2",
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
      response: {
        sourceKind: "portal_form",
        payload: { memberName: "Grace Member" },
      },
      evaluatePolicy: { staleEvidenceKeys: ["memberName"] },
    });

    expect(result).toMatchObject({
      completionStatus: "stale",
      nextAction: "nudge",
      missingBlockIds: ["documents.government_id"],
      staleEvidenceKeys: ["memberName"],
    });
  });
});

function fixedClock(values: readonly string[]) {
  let index = 0;
  return () => values[Math.min(index++, values.length - 1)] ?? values[values.length - 1]!;
}
