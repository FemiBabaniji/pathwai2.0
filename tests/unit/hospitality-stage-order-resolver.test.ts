import { describe, expect, it } from "vitest";
import { resolveHospitalityFleetStageState } from "@/lib/hospitality/controller/stage-order-resolver";
import type { FleetSurfacePolicyValue } from "@/lib/hospitality/fleet-storage/types";

describe("hospitality stage order resolver", () => {
  it("uses fleet-configured stage order to resolve the next stage", () => {
    const policy: FleetSurfacePolicyValue = {
      stageOrder: [
        "inquiry",
        "management_agreement",
        "revenue_fit",
        "unit_onboarding",
        "active_management",
      ],
    };

    const resolved = resolveHospitalityFleetStageState({
      audience: "owners",
      policy,
      candidateStageKeys: ["inquiry", "revenue_fit"],
    });

    expect(resolved).toMatchObject({
      currentStageKey: "inquiry",
      currentStageLabel: "Inquiry",
      currentRenderBucket: "discovery",
      nextStageKey: "management_agreement",
      nextStageLabel: "Management agreement",
      orderedStageKeys: [
        "inquiry",
        "management_agreement",
        "revenue_fit",
        "unit_onboarding",
        "active_management",
      ],
    });
  });

  it("falls back to the first configured stage when no candidate matches", () => {
    const policy: FleetSurfacePolicyValue = {
      stageOrder: ["revenue_fit", "inquiry", "management_agreement"],
    };

    const resolved = resolveHospitalityFleetStageState({
      audience: "owners",
      policy,
      candidateStageKeys: ["unknown_stage"],
    });

    expect(resolved).toMatchObject({
      currentStageKey: "revenue_fit",
      nextStageKey: "inquiry",
    });
  });
});
