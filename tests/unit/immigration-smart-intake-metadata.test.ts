import { describe, expect, it } from "vitest";
import { readSmartIntakeMetadata } from "@/lib/immigration/smart-intakes/metadata";

describe("readSmartIntakeMetadata", () => {
  it("does not infer a current generation run from a completed latest render", () => {
    const metadata = readSmartIntakeMetadata({
      smartIntake: {
        isSmartIntake: true,
        status: "resolved",
        formGenerationStatus: "ready",
        currentGenerationRunId: "render-1",
        latestRenderRunId: "render-1",
        latestRenderStatus: "completed",
      },
    });

    expect(metadata?.currentGenerationRunId).toBeNull();
    expect(metadata?.latestGenerationRunId).toBe("render-1");
  });

  it("still infers a current generation run for legacy processing metadata", () => {
    const metadata = readSmartIntakeMetadata({
      smartIntake: {
        isSmartIntake: true,
        status: "resolved",
        latestRenderRunId: "render-2",
        latestRenderStatus: "processing",
      },
    });

    expect(metadata?.currentGenerationRunId).toBe("render-2");
    expect(metadata?.formGenerationStatus).toBe("generating");
  });
});
