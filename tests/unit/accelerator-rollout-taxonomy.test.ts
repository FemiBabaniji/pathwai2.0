import { describe, expect, it } from "vitest";
import {
  NETWORKING_EXPERIMENT_DEFINITIONS,
  NETWORKING_FEATURE_FLAGS,
  NETWORKING_FEATURE_INVENTORY,
  detectNetworkingExperimentSurfaceConflicts,
} from "@/lib/accelerator/rollout-experiments";

describe("accelerator rollout taxonomy", () => {
  it("covers each networking feature flag exactly once in the inventory", () => {
    const inventoryKeys = NETWORKING_FEATURE_INVENTORY.map((feature) => feature.key).sort();
    expect(inventoryKeys).toEqual([...NETWORKING_FEATURE_FLAGS].sort());
  });

  it("defines experiments without overlapping running surfaces by default", () => {
    const conflicts = detectNetworkingExperimentSurfaceConflicts({
      controls: NETWORKING_EXPERIMENT_DEFINITIONS.map((definition) => ({
        key: definition.key,
        status: "draft",
        variantKeys: [],
        note: null,
        startedAt: null,
      })),
    });

    expect(conflicts).toEqual([]);
  });

  it("keeps experiment variants non-empty and metrically linked", () => {
    for (const definition of NETWORKING_EXPERIMENT_DEFINITIONS) {
      expect(definition.variants.length).toBeGreaterThan(1);
      expect(definition.metrics.primaryMetric).toBeTruthy();
      expect(definition.metrics.guardrailMetrics.length).toBeGreaterThan(0);
    }
  });
});
