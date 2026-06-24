import { describe, expect, it } from "vitest";
import { buildMipadControlPlaneProof } from "@/lib/accelerator/mipad/control-plane-proof";

describe("MIPAD control-plane primitive proof", () => {
  it("proves a MIPAD honoree portal request can be managed headlessly and cited by MCP", async () => {
    const proof = await buildMipadControlPlaneProof();

    expect(proof.portal).toMatchObject({
      portalSlug: "mipad-honoree-portfolio",
      primaryObjectClass: "honoree_member",
      status: "published",
    });
    expect(proof.audit.status).toBe("closed");
    expect(proof.request).toMatchObject({
      completionStatus: "completed",
      nextAction: "none",
      sourceEventId: expect.stringContaining("source_event_"),
    });
    expect(proof.projection).toMatchObject({
      materializedCount: 1,
      transitionIds: [expect.stringContaining("transition_")],
    });
    expect(proof.runtimeSnapshot).toMatchObject({
      objectCount: 3,
      sourceEventCount: 3,
      transitionCount: 1,
    });
    expect(proof.mcpTimeline).toMatchObject({
      eventCount: expect.any(Number),
      events: expect.arrayContaining([
        expect.objectContaining({ summary: "Request response captured." }),
        expect.objectContaining({ summary: "Request completion evaluated as completed." }),
      ]),
    });
    expect(proof.citations.length).toBeGreaterThan(0);
    expect(proof.primitiveRunCount).toBeGreaterThanOrEqual(9);
  });
});
