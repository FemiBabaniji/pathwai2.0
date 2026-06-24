import { describe, expect, it } from "vitest";
import { buildMipadControlPlaneProof } from "@/lib/accelerator/mipad/control-plane-proof";
import {
  CONTROL_PLANE_FIXTURE,
  CONTROL_PLANE_FIXTURE_BLOCKS,
  CONTROL_PLANE_FIXTURE_SCOPE,
  createAcceleratorControlPlaneFlowHarness,
} from "../fixtures/accelerator-control-plane-flow";

describe("accelerator control primitives MCP and AI retrieval", () => {
  it("returns scoped MCP context with citations instead of a whole portal blob", async () => {
    const proof = await buildMipadControlPlaneProof();

    const mcpEvents = proof.mcpTimeline.events as Array<{
      summary: string;
      parentLatch: string | null;
      childLatch: string | null;
    }>;
    expect(proof.mcpTimeline.eventCount).toBeGreaterThan(0);
    expect(mcpEvents).toEqual(expect.arrayContaining([
      expect.objectContaining({ summary: "Request response captured." }),
      expect.objectContaining({ summary: "Request completion evaluated as completed." }),
    ]));
    expect(proof.citations[0]).toMatchObject({
      projectionId: expect.any(String),
      sourceEventId: expect.any(String),
      primitiveRunId: expect.any(String),
      releaseId: expect.any(String),
    });
    expect(JSON.stringify(proof.mcpTimeline)).toContain(proof.request.requestId);
    expect(JSON.stringify(proof.mcpTimeline)).not.toContain("headshot:");
  });

  it("selects newer request evidence and preserves block/source/primitive references for AI answers", async () => {
    const harness = createAcceleratorControlPlaneFlowHarness();
    const request = await harness.runPrimitive("accelerator.request.create", {
      ...CONTROL_PLANE_FIXTURE_SCOPE,
      objectId: CONTROL_PLANE_FIXTURE.object,
      blocks: CONTROL_PLANE_FIXTURE_BLOCKS,
    });
    const requestId = String(request.requestId);
    await harness.runPrimitive("accelerator.request.capture_response", {
      ...CONTROL_PLANE_FIXTURE_SCOPE,
      requestId,
      sourceKind: "portal_form",
      payload: { ...CONTROL_PLANE_FIXTURE.responsePayload, "speaker.topic": "Old topic" },
    });
    const newer = await harness.runPrimitive("accelerator.request.capture_response", {
      ...CONTROL_PLANE_FIXTURE_SCOPE,
      requestId,
      sourceKind: "portal_form",
      payload: CONTROL_PLANE_FIXTURE.responsePayload,
    });
    await harness.runPrimitive("accelerator.request.evaluate_completion", {
      ...CONTROL_PLANE_FIXTURE_SCOPE,
      requestId,
    });
    const timeline = await harness.runPrimitive("accelerator.lineage.read_timeline", {
      ...CONTROL_PLANE_FIXTURE_SCOPE,
      requestId,
    });
    const responses = await harness.store.listResponses(requestId);
    const latest = responses.at(-1);

    expect(latest?.sourceEventId).toBe(newer.sourceEventId);
    expect(latest?.payload).toMatchObject({ "speaker.topic": CONTROL_PLANE_FIXTURE.responsePayload["speaker.topic"] });
    expect(CONTROL_PLANE_FIXTURE_BLOCKS.map((block) => block.blockId)).toContain("speaker.deck");
    expect(JSON.stringify(timeline)).toContain(String(newer.responseId));
    expect(JSON.stringify(timeline)).not.toContain("Old topic");
  });
});
