import { describe, expect, it } from "vitest";
import { buildAcceleratorOnboardingState } from "@/lib/accelerator/onboarding/state";

describe("accelerator onboarding state", () => {
  it("derives an accelerator-specific next step from live workspace state", () => {
    const state = buildAcceleratorOnboardingState({
      tenantId: "tenant-1",
      startedAt: "2026-05-03T12:00:00.000Z",
      completedAt: null,
      dismissedBannerAt: null,
      completedStepKeys: [],
      metadata: {},
      readModel: {
        tenantName: "BFN UofT",
        hasAcceleratorSettings: true,
        activeAirtableSourceCount: 0,
        founderPortalCount: 0,
        mentorCount: 0,
        assignmentCount: 0,
      },
    });

    expect(state.surface).toBe("accelerator");
    expect(state.steps.map((step) => step.key)).toEqual([
      "airtable_intake",
      "cohort_setup",
      "founder_roster",
      "mentor_registry",
      "mentor_assignment",
      "launch_review",
    ]);
    expect(state.currentStepKey).toBe("airtable_intake");
    expect(state.currentStepTitle).toBe("Verify Airtable intake");
    expect(state.steps.find((step) => step.key === "airtable_intake")?.cta).toEqual({
      label: "Review intake settings",
      href: "/dashboard/accelerator/settings#airtable-intake",
    });
    expect(state.steps.find((step) => step.key === "founder_roster")?.cta).toEqual({
      label: "Review roster",
      href: "/dashboard/onboarding#founder-roster",
    });
    expect(state.steps.find((step) => step.key === "mentor_registry")?.cta).toEqual({
      label: "Invite mentors",
      href: "/dashboard/onboarding#mentor-registry",
    });
    expect(state.steps.find((step) => step.key === "mentor_assignment")?.cta).toEqual({
      label: "Assign mentors",
      href: "/dashboard/onboarding#mentor-assignment",
    });
    expect(state.steps.find((step) => step.key === "cohort_setup")?.done).toBe(true);
    expect(state.steps.find((step) => step.key === "launch_review")?.done).toBe(false);
    expect(state.bannerTitle).toBe("Finish setting up your incubator workspace.");
  });

  it("marks the accelerator onboarding complete when intake, roster, and mentor coverage are all ready", () => {
    const state = buildAcceleratorOnboardingState({
      tenantId: "tenant-1",
      startedAt: "2026-05-03T12:00:00.000Z",
      completedAt: "2026-05-03T12:30:00.000Z",
      dismissedBannerAt: null,
      completedStepKeys: [],
      metadata: {},
      readModel: {
        tenantName: "BFN UofT",
        hasAcceleratorSettings: true,
        activeAirtableSourceCount: 2,
        founderPortalCount: 5,
        mentorCount: 3,
        assignmentCount: 4,
      },
    });

    expect(state.isComplete).toBe(true);
    expect(state.currentStepKey).toBeNull();
    expect(state.shouldShowBanner).toBe(false);
    expect(state.continueHref).toBe("/directory");
    expect(state.continueLabel).toBe("Open directory ->");
    expect(state.steps.every((step) => step.done)).toBe(true);
  });
});
