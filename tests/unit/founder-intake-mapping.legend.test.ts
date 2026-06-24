import { describe, expect, it } from "vitest";
import { mapAcceleratorIntakePayloadToPatch } from "@/lib/accelerator/intake/mapping";

describe("BFN founder intake legend mapping", () => {
  it("maps direct selector fields into the accelerator packet patch", () => {
    const patch = mapAcceleratorIntakePayloadToPatch({
      firstName: "Naomi",
      lastName: "Clarke",
      email: "naomi@example.com",
      startupName: "Sora Health",
      startupStage: "MVP",
      revenueStatus: "Pre-revenue",
      openToSelections: ["Co-founder", "Investors", "Mentorship"],
      companyBioElevatorPitch: "Culturally competent period care.",
    });

    expect(patch.startup?.stage).toBe("MVP");
    expect(patch.traction?.revenueStatus).toBe("Pre-revenue");
    expect(patch.networking?.openTo).toEqual([
      "Co-founder",
      "Investors",
      "Mentorship",
    ]);
  });

  it("filters low-signal placeholders out of founder-facing packet fields", () => {
    const patch = mapAcceleratorIntakePayloadToPatch({
      startupName: "Sora Health",
      companyBioElevatorPitch: "idk",
      founderBio: "bullshit",
      openToSelections: ["test", "Investors"],
    });

    expect(patch.startup?.oneLiner).toBeNull();
    expect(patch.founder?.bio).toBeNull();
    expect(patch.networking?.openTo).toEqual(["Investors"]);
  });
});
