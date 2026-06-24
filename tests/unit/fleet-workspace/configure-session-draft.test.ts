import { describe, expect, it } from "vitest";

import { restoreFleetConfigureDraftPayload } from "@/components/dashboard/fleet-workspace/configure-lifecycle/utils/session-draft";
import { normalizeFleetConfigureDraft } from "@/lib/hospitality/fleet-workspace/configure-lifecycle";
import { buildFleetControllerGate } from "@/lib/hospitality/fleet-workspace/controller-guards";
import { buildFleetSurfacePolicy, buildFleetWorkspaceSeed } from "./fixtures";

describe("fleet configure session draft restore", () => {
  it("re-derives required keys from restored controller gates instead of stale legacy field state", () => {
    const fallback = normalizeFleetConfigureDraft({
      seed: buildFleetWorkspaceSeed(),
      policy: buildFleetSurfacePolicy(),
    });

    const restored = {
      ...fallback,
      stagesByKey: {
        ...fallback.stagesByKey,
        inquiry: {
          ...fallback.stagesByKey.inquiry,
          controllerGates: [
            buildFleetControllerGate("photos_uploaded"),
          ],
          requiredFieldKeys: ["assigned_operator"],
        },
      },
    };

    const next = restoreFleetConfigureDraftPayload(JSON.stringify(restored), fallback);

    expect(next?.stagesByKey.inquiry.requiredFieldKeys).toEqual(["photos_uploaded"]);
    expect(next?.stagesByKey.inquiry.fieldOptions.map((option) => option.key)).toContain("photos_uploaded");
  });
});
