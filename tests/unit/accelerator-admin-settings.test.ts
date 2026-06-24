import { describe, expect, it } from "vitest";
import {
  buildAcceleratorAdminIntakeValues,
  buildDefaultAcceleratorAdminSettings,
  filterAcceleratorRecommendationsByAdminSettings,
  filterFounderMatchableAcceleratorRecords,
  filterFounderMatchEdgesByAcceleratorAdminSettings,
  filterMatchableAcceleratorRecords,
  filterMentorMatchEdgesByAcceleratorAdminSettings,
  hasCompletedAcceleratorAdminIntake,
  validateAcceleratorAdminIntake,
} from "@/lib/accelerator/admin-settings";
import { buildTenantCapabilityRecord } from "./tenant-controller-capabilities.fixtures";

describe("accelerator admin settings helpers", () => {
  it("merges confirmed values with onboarding drafts for the compact intake", () => {
    const intake = buildAcceleratorAdminIntakeValues({
      tenantName: "BFN UofT",
      tenantSettings: {
        acceleratorAdmin: {
          programName: "Black Founders Network",
          cohortLabel: "Spring 2026",
          reviewBeforePublish: true,
          automation: {
            autoAssignNewMembers: false,
          },
          onboarding: {
            compactIntakeCompletedAt: null,
          },
        },
      },
      onboardingMetadata: {
        acceleratorAdminOnboardingDraft: {
          programName: "BFN UofT Accelerator",
          cohortLabel: "Summer 2026",
          reviewBeforePublish: false,
          autoAssignNewMembers: true,
        },
      },
      userEmail: "naomi@example.com",
      userMetadata: {
        full_name: "Naomi Clarke",
        phone: "+1 416 555 0188",
        acceleratorAdminOnboardingDraft: {
          fullName: "Naomi C.",
          phone: "+1 416 555 0111",
        },
      },
    });

    expect(intake.values).toEqual({
      fullName: "Naomi C.",
      phone: "+1 416 555 0111",
      programName: "BFN UofT Accelerator",
      cohortLabel: "Summer 2026",
      reviewBeforePublish: false,
      autoAssignNewMembers: true,
    });
  });

  it("treats compact intake completion as the readiness signal for cohort setup", () => {
    expect(hasCompletedAcceleratorAdminIntake({
      acceleratorAdmin: {
        onboarding: {
          compactIntakeCompletedAt: "2026-05-03T12:00:00.000Z",
        },
      },
    }, "BFN UofT")).toBe(true);

    expect(hasCompletedAcceleratorAdminIntake({
      acceleratorAdmin: {
        onboarding: {
          compactIntakeCompletedAt: null,
        },
      },
    }, "BFN UofT")).toBe(false);
  });

  it("validates the minimal compact intake fields", () => {
    expect(validateAcceleratorAdminIntake({
      fullName: "N",
      phone: "123",
      programName: "",
      cohortLabel: "",
      reviewBeforePublish: true,
      autoAssignNewMembers: false,
    })).toMatchObject({
      fullName: expect.any(String),
      phone: expect.any(String),
      programName: expect.any(String),
      cohortLabel: expect.any(String),
    });
  });

  it("removes founder suggestions when matching suggestions are disabled", () => {
    const defaults = buildDefaultAcceleratorAdminSettings("BFN UofT");
    const settings = {
      ...defaults,
      automation: {
        ...defaults.automation,
        matchingSuggestions: false,
      },
    };

    expect(filterFounderMatchEdgesByAcceleratorAdminSettings([
      { confidence: 0.93 },
      { confidence: 0.78 },
    ], settings)).toEqual([]);
    expect(filterAcceleratorRecommendationsByAdminSettings([
      { capability: "founder_matching", confidence: 0.93 },
      { capability: "operator_alerts", confidence: 0.88 },
    ], settings)).toEqual([
      { capability: "operator_alerts", confidence: 0.88 },
    ]);
  });

  it("removes mentor suggestions when mentor matching is disabled", () => {
    const settings = {
      ...buildDefaultAcceleratorAdminSettings("BFN UofT"),
      matchingEnabled: false,
    };

    expect(filterMentorMatchEdgesByAcceleratorAdminSettings([
      { confidence: 0.97 },
      { confidence: 0.61 },
    ], settings)).toEqual([]);
    expect(filterAcceleratorRecommendationsByAdminSettings([
      { capability: "mentor_matching", confidence: 0.97 },
      { capability: "cohort_gap_analysis", confidence: 0.76 },
    ], settings)).toEqual([
      { capability: "cohort_gap_analysis", confidence: 0.76 },
    ]);
  });

  it("enforces the minimum confidence threshold for founder and mentor suggestions", () => {
    const defaults = buildDefaultAcceleratorAdminSettings("BFN UofT");
    const settings = {
      ...defaults,
      automation: {
        ...defaults.automation,
        minimumMatchConfidence: 85,
      },
    };

    expect(filterFounderMatchEdgesByAcceleratorAdminSettings([
      { confidence: 0.93, id: "keep-founder" },
      { confidence: 0.78, id: "drop-founder" },
    ], settings)).toEqual([
      { confidence: 0.93, id: "keep-founder" },
    ]);
    expect(filterMentorMatchEdgesByAcceleratorAdminSettings([
      { confidence: 0.97, id: "keep-mentor" },
      { confidence: 0.61, id: "drop-mentor" },
    ], settings)).toEqual([
      { confidence: 0.97, id: "keep-mentor" },
    ]);
    expect(filterAcceleratorRecommendationsByAdminSettings([
      { capability: "founder_matching", confidence: 0.93, id: "keep-founder" },
      { capability: "mentor_matching", confidence: 0.61, id: "drop-mentor" },
    ], settings)).toEqual([
      { capability: "founder_matching", confidence: 0.93, id: "keep-founder" },
    ]);
  });

  it("keeps the strict default admin baseline for global profile completeness", () => {
    const defaults = buildDefaultAcceleratorAdminSettings("BFN UofT");

    expect(defaults.profileRequirements.documents).toBe("required");
    expect(defaults.profileRequirements.links).toBe("required");
    expect(defaults.completionThreshold).toBe(80);
    expect(defaults.automation.minimumMatchConfidence).toBe(75);
  });

  it("lets founder matching use networking-ready records without requiring docs or public links", () => {
    const defaults = buildDefaultAcceleratorAdminSettings("BFN UofT");
    const records = [
      buildTenantCapabilityRecord({
        portalId: "portal-ready",
        portalSlug: "ready-founder",
        startupName: "Ready Founder",
        founderName: "Ready Founder",
        founderLocation: "Toronto",
        founderBio: "Building climate software for city infrastructure teams.",
        headline: "Climate workflow tooling for public-sector operators",
        stage: "Seed",
        industries: ["Climate Tech"],
        supportAreas: ["Fundraising"],
        growthAreas: ["Partnerships"],
        readinessScore: 88,
      }),
    ];

    expect(filterMatchableAcceleratorRecords(records, defaults)).toEqual([]);
    expect(filterFounderMatchableAcceleratorRecords(records, defaults)).toEqual(records);
  });
});
