import { describe, expect, it } from "vitest";
import { buildFounderRosterSummary } from "@/components/dashboard/accelerator/onboarding/FounderRosterStep";

describe("accelerator founder roster summary", () => {
  it("counts accepted founders, mentor coverage, and attention from live roster rows", () => {
    const summary = buildFounderRosterSummary([
      {
        portalId: "portal-atlas",
        founderName: "Naomi Clarke",
        founderEmail: "naomi@example.com",
        startupName: "Atlas Health",
        stage: "MVP",
        status: "healthy",
        readinessLabel: "Network-ready",
        assignmentCount: 1,
        assignedMentorNames: ["Jordan Banks"],
      },
      {
        portalId: "portal-beacon",
        founderName: "Bianca Reed",
        founderEmail: "bianca@example.com",
        startupName: "Beacon Care",
        stage: "Idea",
        status: "needs_attention",
        readinessLabel: "Needs review",
        assignmentCount: 0,
        assignedMentorNames: [],
      },
      {
        portalId: "portal-cinder",
        founderName: "Chris Hale",
        founderEmail: "chris@example.com",
        startupName: "Cinder Labs",
        stage: "Pre-seed",
        status: "in_review",
        readinessLabel: "In review",
        assignmentCount: 0,
        assignedMentorNames: [],
      },
    ]);

    expect(summary).toEqual({
      totalCount: 3,
      assignedCount: 1,
      missingMentorCoverageCount: 2,
      needsAttentionCount: 2,
    });
  });
});
