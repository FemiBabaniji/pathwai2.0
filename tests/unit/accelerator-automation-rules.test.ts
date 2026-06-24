import { describe, expect, it } from "vitest";
import {
  assertOperatorAutomationRuleConfigAllowed,
  buildDefaultOperatorAutomationRules,
  evaluateOperatorAutomationRules,
} from "@/lib/accelerator/rollout-experiments";
import type { TenantPortfolioIndex } from "@/lib/accelerator/tenant-controller";
import type { AcceleratorStaleProfileSignal } from "@/lib/accelerator/background-jobs/stale-profile-signals";

const index: TenantPortfolioIndex = {
  tenant: {
    id: "tenant-1",
    slug: "tenant-one",
    name: "Tenant One",
    hostname: null,
  },
  generatedAt: "2026-04-30T12:00:00.000Z",
  source: "controller_projection",
  recordCount: 1,
  records: [
    {
      tenantId: "tenant-1",
      portalId: "portal-1",
      portalSlug: "alpha",
      packetId: null,
      founderClaimed: true,
      founderName: "Ari",
      founderEmail: "ari@example.com",
      startupName: "Alpha Health",
      founderRole: null,
      founderLocation: "Toronto",
      founderBio: null,
      headline: "Alpha headline",
      revenueStatus: null,
      industries: [],
      cohort: null,
      goals: [],
      openTo: [],
      supportAreas: [],
      supportQuestions: [],
      mentorExpertise: [],
      expertiseOffered: [],
      peerTopics: [],
      strengths: [],
      growthAreas: [],
      qualitiesSought: [],
      currentTools: [],
      links: [],
      stage: null,
      status: "published",
      updatedAt: "2026-04-28T12:00:00.000Z",
      publishedAt: "2026-04-28T12:00:00.000Z",
      lastActivityAt: "2026-04-28T12:00:00.000Z",
      readinessScore: 52,
      readinessLabel: "Developing",
    },
  ],
};

describe("accelerator automation rules", () => {
  it("rejects unsafe rule combinations", () => {
    expect(() => assertOperatorAutomationRuleConfigAllowed({
      trigger: "onboarding_step_incomplete",
      action: "request_context_update",
      audience: "founder",
      cooldownHours: 24,
      targetWidgetId: "program_goals",
    })).toThrow(/may not request founder context updates directly/i);
  });

  it("builds a stale-profile follow-up request from bounded rules", () => {
    const staleSignals: AcceleratorStaleProfileSignal[] = [
      {
        tenantId: "tenant-1",
        portalId: "portal-1",
        portalSlug: "alpha",
        founderName: "Ari",
        founderEmail: "ari@example.com",
        startupName: "Alpha Health",
        status: "stale",
        severity: "high",
        targetWidgetId: "latest_activity",
        summary: "Profile is stale",
        rationale: "No meaningful update has landed recently.",
        lastActivityAt: "2026-03-01T00:00:00.000Z",
        staleSince: "2026-03-15T00:00:00.000Z",
        staleDays: 46,
        generatedAt: "2026-04-30T12:00:00.000Z",
        detectedAt: "2026-04-30T12:00:00.000Z",
        metadata: {},
        lastReason: "stale_profile_detect_cron",
        lastTriggerEventType: null,
      },
    ];

    const requests = evaluateOperatorAutomationRules({
      tenantId: "tenant-1",
      index,
      rules: buildDefaultOperatorAutomationRules("tenant-1"),
      staleSignals,
      now: new Date("2026-04-30T12:00:00.000Z"),
    });

    expect(requests.some((request) => request.trigger === "profile_became_stale")).toBe(true);
    expect(requests.find((request) => request.trigger === "profile_became_stale")?.targetWidgetId).toBe("latest_activity");
  });
});
