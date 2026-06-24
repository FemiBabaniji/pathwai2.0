import { describe, expect, it } from "vitest";
import { resolveAskIntent } from "@/lib/accelerator/ask";
import { buildOperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import { buildStaleProfileSignals } from "@/lib/accelerator/background-jobs/stale-profile-signals";
import type { AcceleratorMentorRecord } from "@/lib/accelerator/mentors";
import {
  buildComplementaryFounderTenantIndexFixture,
  buildMultiFounderTenantIndexFixture,
  buildTenantCapabilityFixtureIndex,
  buildTenantCapabilityRecord,
  buildTenantMentorFixtureSet,
} from "./tenant-controller-capabilities.fixtures";

function buildMentorRecords(): AcceleratorMentorRecord[] {
  return buildTenantMentorFixtureSet().map((mentor, index) => ({
    id: mentor.mentorId,
    tenantId: mentor.tenantId,
    name: mentor.mentorName,
    headline: mentor.headline,
    email: `${mentor.mentorId}@example.com`,
    linkedinUrl: `https://linkedin.com/in/${mentor.mentorId}`,
    industries: [...mentor.industries],
    expertise: [...mentor.expertise],
    strengths: [...mentor.strengths],
    topics: [...mentor.topics],
    compatibleStages: [...mentor.compatibleStages],
    availability: mentor.availability,
    capacity: mentor.capacity,
    notes: index === 0 ? "Warm intro friendly." : null,
    createdBy: "operator-1",
    updatedBy: "operator-1",
    createdAt: "2026-05-04T12:00:00.000Z",
    updatedAt: "2026-05-04T12:00:00.000Z",
  }));
}

function buildSnapshot() {
  const index = buildMultiFounderTenantIndexFixture();
  return buildOperatorWorkspaceSnapshot({
    index,
    now: new Date("2026-09-20T12:00:00.000Z"),
    staleSignals: buildStaleProfileSignals({
      index,
      now: new Date("2026-09-20T12:00:00.000Z"),
    }),
    mentors: buildMentorRecords(),
    portals: index.records.map((record) => ({
      id: record.portalId,
      slug: record.portalSlug,
      name: record.startupName,
      updatedAt: record.updatedAt,
      portalState: null,
    })),
    events: [],
  });
}

describe("accelerator ask intent resolution", () => {
  it("maps stale-profile questions to the stale founders intent", () => {
    const snapshot = buildSnapshot();
    const resolution = resolveAskIntent({
      queryText: "Which founders have stale profiles right now?",
      snapshot,
    });

    expect(resolution.intentId).toBe("stale_founders");
    expect(resolution.status).toBe("supported");
    expect(resolution.routing).toBe("deterministic");
    expect(resolution.resolutionConfidence).toBe("high");
  });

  it("maps login inactivity to the deterministic activity-proxy intent", () => {
    const snapshot = buildSnapshot();
    const resolution = resolveAskIntent({
      queryText: "Which founders haven't logged in for 14+ days?",
      snapshot,
    });

    expect(resolution.intentId).toBe("true_login_inactivity");
    expect(resolution.status).toBe("supported");
    expect(resolution.routing).toBe("deterministic");
    expect(resolution.reason).toContain("activity timestamps");
  });

  it("maps pending questionnaire response questions to the response-status intent", () => {
    const snapshot = buildSnapshot();
    const resolution = resolveAskIntent({
      queryText: "Who hasn't replied to the weekly update yet?",
      snapshot,
    });

    expect(resolution.intentId).toBe("pending_founder_responses");
    expect(resolution.status).toBe("supported");
    expect(resolution.routing).toBe("deterministic");
    expect(resolution.resolutionConfidence).toBe("high");
  });

  it("does not treat temporal cohort phrasing as a cohort label", () => {
    const snapshot = buildSnapshot();
    const resolution = resolveAskIntent({
      queryText: "What changed across the cohort this week?",
      snapshot,
    });

    expect(resolution.intentId).toBe("recent_portfolio_changes");
    expect(resolution.context.cohortLabel).toBeNull();
  });

  it("maps fundraising prompts to the deterministic fundraising intent", () => {
    const snapshot = buildSnapshot();
    const resolution = resolveAskIntent({
      queryText: "Show me Cohort 7 fundraising momentum",
      snapshot,
    });

    expect(resolution.intentId).toBe("fundraising_momentum");
    expect(resolution.status).toBe("supported");
    expect(resolution.routing).toBe("deterministic");
    expect(resolution.reason).toContain("fundraising-support");
  });

  it("resolves named founder questions to a founder summary", () => {
    const index = buildComplementaryFounderTenantIndexFixture();
    const snapshot = buildOperatorWorkspaceSnapshot({
      index,
      now: new Date("2026-06-01T12:00:00.000Z"),
      mentors: buildMentorRecords(),
      portals: index.records.map((record) => ({
        id: record.portalId,
        slug: record.portalSlug,
        name: record.startupName,
        updatedAt: record.updatedAt,
        portalState: null,
      })),
      events: [],
    });
    const resolution = resolveAskIntent({
      queryText: "Tell me about Ember Finance",
      snapshot,
    });

    expect(resolution.intentId).toBe("founder_status_summary");
    expect(resolution.context.founderPortalId).toBe("portal-ember");
    expect(resolution.status).toBe("supported");
    expect(resolution.routing).toBe("deterministic");
  });

  it("routes ambiguous multi-intent questions to the reviewed agent", () => {
    const snapshot = buildSnapshot();
    const resolution = resolveAskIntent({
      queryText: "Which founders have stale profiles and need mentor recommendations?",
      snapshot,
    });

    expect(resolution.status).toBe("supported");
    expect(resolution.routing).toBe("agentic");
    expect(resolution.resolutionConfidence).toBe("low");
    expect(resolution.reason).toContain("multiple curated Ask intents");
  });

  it("routes named-founder matchmaking questions to the reviewed founder-intro path", () => {
    const index = buildTenantCapabilityFixtureIndex([
      buildTenantCapabilityRecord({
        portalId: "portal-pathwai",
        portalSlug: "pathwai",
        startupName: "Pathwai",
        founderName: "Femi Babs",
        founderLocation: "Toronto",
        headline: "AI guidance for founder storytelling and growth",
        stage: "MVP",
        industries: ["AI", "SaaS"],
        supportAreas: ["Introductions", "Go-to-market"],
        expertiseOffered: ["Narrative design"],
        goals: ["Enterprise intros"],
      }),
      buildTenantCapabilityRecord({
        portalId: "portal-harbor",
        portalSlug: "harbor-ops",
        startupName: "Harbor Ops",
        founderName: "Hana Doyle",
        founderLocation: "Toronto",
        headline: "RevOps support for scaling B2B teams",
        stage: "Seed",
        industries: ["SaaS"],
        expertiseOffered: ["Go-to-market"],
      }),
    ]);
    const snapshot = buildOperatorWorkspaceSnapshot({
      index,
      now: new Date("2026-06-01T12:00:00.000Z"),
      mentors: buildMentorRecords(),
      portals: index.records.map((record) => ({
        id: record.portalId,
        slug: record.portalSlug,
        name: record.startupName,
        updatedAt: record.updatedAt,
        portalState: null,
      })),
      events: [],
    });
    const resolution = resolveAskIntent({
      queryText: "who should Femi babs meet in our community",
      snapshot,
    });

    expect(resolution.intentId).toBe("founder_intro_opportunities");
    expect(resolution.context.founderPortalId).toBe("portal-pathwai");
    expect(resolution.status).toBe("supported");
    expect(resolution.routing).toBe("agentic");
    expect(resolution.reason).toContain("relationship recommendations");
  });

  it("keeps non-summary named-founder questions off the deterministic founder-summary fallback", () => {
    const index = buildComplementaryFounderTenantIndexFixture();
    const snapshot = buildOperatorWorkspaceSnapshot({
      index,
      now: new Date("2026-06-01T12:00:00.000Z"),
      mentors: buildMentorRecords(),
      portals: index.records.map((record) => ({
        id: record.portalId,
        slug: record.portalSlug,
        name: record.startupName,
        updatedAt: record.updatedAt,
        portalState: null,
      })),
      events: [],
    });
    const resolution = resolveAskIntent({
      queryText: "What should Ember Finance focus on next?",
      snapshot,
    });

    expect(resolution.intentId).toBe("founder_status_summary");
    expect(resolution.context.founderPortalId).toBe("portal-ember");
    expect(resolution.routing).toBe("agentic");
    expect(resolution.reason).toContain("canned summary");
  });
});
