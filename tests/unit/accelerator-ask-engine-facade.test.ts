import { describe, expect, it } from "vitest";
import { buildAskAnswer } from "@/lib/accelerator/ask";

describe("accelerator ask engine facade", () => {
  it("builds unsupported answers through the engine facade", () => {
    const answer = buildAskAnswer({
      snapshot: {
        generatedAt: null,
        tenantSlug: "demo-tenant",
      } as never,
      resolution: {
        queryText: "Unsupported question",
        intentId: "unsupported_intent",
        title: "Unsupported question",
        reason: "This intent is not modeled.",
        context: {},
      } as never,
    });

    expect(answer.status).toBe("unsupported");
    expect(answer.generation.mode).toBe("deterministic");
    expect(answer.blocks[0]?.text).toContain("not modeled");
  });
});
