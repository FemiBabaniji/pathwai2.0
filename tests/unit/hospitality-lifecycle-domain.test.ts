import { describe, expect, it } from "vitest";
import {
  isHospitalityLifecycleStage,
  normalizeHospitalityLifecycleStage,
} from "@/lib/hospitality/domain/lifecycle-record";
import {
  canTransitionHospitalityLifecycleStage,
  listHospitalityLifecycleStages,
} from "@/lib/hospitality/domain/transitions";

describe("hospitality lifecycle domain contracts", () => {
  it("recognizes valid lifecycle stages", () => {
    expect(isHospitalityLifecycleStage("proposal_ready")).toBe(true);
    expect(isHospitalityLifecycleStage("legacy_stage")).toBe(false);
  });

  it("normalizes invalid lifecycle stages to the configured fallback", () => {
    expect(normalizeHospitalityLifecycleStage("bogus")).toBe("submitted");
    expect(normalizeHospitalityLifecycleStage("bogus", "agreement_pending")).toBe("agreement_pending");
  });

  it("allows forward transitions that match the hospitality lifecycle", () => {
    expect(canTransitionHospitalityLifecycleStage("under_review", "qualified")).toBe(true);
    expect(canTransitionHospitalityLifecycleStage("proposal_ready", "agreement_pending")).toBe(true);
  });

  it("rejects invalid jumps across the lifecycle", () => {
    expect(canTransitionHospitalityLifecycleStage("submitted", "agreement_pending")).toBe(false);
    expect(canTransitionHospitalityLifecycleStage("agreement_pending", "submitted")).toBe(false);
  });

  it("lists lifecycle stages in progression order", () => {
    expect(listHospitalityLifecycleStages()).toEqual([
      "inquiry",
      "revenue_fit",
      "management_agreement",
      "unit_onboarding",
      "active_management",
    ]);
    expect(listHospitalityLifecycleStages("legacy")).toEqual([
      "submitted",
      "under_review",
      "action_needed",
      "qualified",
      "proposal_ready",
      "agreement_pending",
      "onboarding_starting",
    ]);
  });
});
