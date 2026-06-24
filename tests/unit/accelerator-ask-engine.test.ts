import { describe, expect, it } from "vitest";
import {
  buildAskAnswer,
  resolveAskIntent,
} from "@/lib/accelerator/ask";
import { buildStaleProfileSignals } from "@/lib/accelerator/background-jobs/stale-profile-signals";
import type { AcceleratorMentorRecord } from "@/lib/accelerator/mentors";
import { buildOperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import {
  buildComplementaryFounderTenantIndexFixture,
  buildMultiFounderTenantIndexFixture,
  buildTenantCapabilityFixtureIndex,
  buildTenantCapabilityRecord,
  buildTenantMentorFixtureSet,
} from "./tenant-controller-capabilities.fixtures";

function buildMentorRecords(): AcceleratorMentorRecord[] {
  return buildTenantMentorFixtureSet().map((mentor) => ({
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
    notes: null,
    createdBy: "operator-1",
    updatedBy: "operator-1",
    createdAt: "2026-05-04T12:00:00.000Z",
    updatedAt: "2026-05-04T12:00:00.000Z",
  }));
}

function buildSnapshot(kind: "stale" | "matches") {
  const index = kind === "stale"
    ? buildMultiFounderTenantIndexFixture()
    : buildComplementaryFounderTenantIndexFixture();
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

describe("accelerator ask answer engine", () => {
  it("builds grounded stale-founder answers with actions and citations", () => {
    const snapshot = buildSnapshot("stale");
    const resolution = resolveAskIntent({
      queryText: "Which founders have stale profiles right now?",
      snapshot,
    });
    const answer = buildAskAnswer({
      snapshot,
      resolution,
    });

    expect(answer.intentId).toBe("stale_founders");
    expect(answer.status).toBe("warning");
    expect(answer.citations.length).toBeGreaterThan(0);
    expect(answer.artifacts.length).toBeGreaterThan(0);
    expect(answer.actions.some((action) => action.invoke?.kind === "send_request_loop")).toBe(true);
    expect(answer.executionSteps.length).toBeGreaterThan(1);
    expect(answer.generation?.mode).toBe("deterministic");
  });

  it("builds founder intro answers from deterministic recommendations", () => {
    const snapshot = buildSnapshot("matches");
    const resolution = resolveAskIntent({
      queryText: "Which founder intro opportunities look strongest?",
      snapshot,
    });
    const answer = buildAskAnswer({
      snapshot,
      resolution,
    });

    expect(answer.intentId).toBe("founder_intro_opportunities");
    expect(answer.blocks[0]?.text).toContain("founder intro");
    expect(answer.exportData?.filename).toBe("founder-intro-opportunities.csv");
    expect(answer.actions.length).toBeGreaterThan(0);
    expect(answer.actions.some((action) => action.invoke?.kind === "draft_intro")).toBe(true);
    expect(answer.actions.some((action) => action.href === "/t/portal/ember-finance")).toBe(true);
    expect(answer.actions.some((action) => action.href === "/t/portal/harbor-ops")).toBe(true);
    expect(answer.generation?.mode).toBe("deterministic");
  });

  it("adds direct mentor-assignment actions to mentor fit answers", () => {
    const snapshot = buildSnapshot("matches");
    const resolution = resolveAskIntent({
      queryText: "Which mentor is the best fit for Ember Finance?",
      snapshot,
    });
    const answer = buildAskAnswer({
      snapshot,
      resolution,
    });

    expect(answer.intentId).toBe("mentor_fit_recommendations");
    expect(answer.actions.some((action) => action.invoke?.kind === "assign_mentor")).toBe(true);
    expect(answer.actions.some((action) => action.href === "/t/portal/ember-finance/mentors")).toBe(true);
  });

  it("builds deterministic fundraising answers from live snapshot signals", () => {
    const snapshot = buildSnapshot("stale");
    const resolution = resolveAskIntent({
      queryText: "Show me Cohort 7 fundraising momentum",
      snapshot,
    });
    const answer = buildAskAnswer({
      snapshot,
      resolution,
    });

    expect(answer.intentId).toBe("fundraising_momentum");
    expect(answer.status).not.toBe("unsupported");
    expect(answer.blocks[0]?.text).toContain("investor");
    expect(answer.artifacts.length).toBeGreaterThan(0);
    expect(answer.executionSteps.length).toBeGreaterThan(2);
    expect(answer.generation?.mode).toBe("deterministic");
  });

  it("answers the cohort-this-week prompt from normalized activity", () => {
    const record = buildTenantCapabilityRecord({
      portalId: "portal-pathwai",
      portalSlug: "pathwai",
      startupName: "Pathwai",
      founderName: "Femi Babs",
      stage: "MVP",
      updatedAt: "2026-05-15T11:48:00.000Z",
    });
    const index = buildTenantCapabilityFixtureIndex([record]);
    const snapshot = buildOperatorWorkspaceSnapshot({
      index,
      now: new Date("2026-05-15T12:00:00.000Z"),
      portals: [{
        id: record.portalId,
        slug: record.portalSlug,
        name: record.startupName,
        updatedAt: record.updatedAt,
        portalState: null,
      }],
      events: [{
        portalId: record.portalId,
        eventType: "founder_questionnaire_submitted",
        createdAt: "2026-05-15T11:48:00.000Z",
        payload: {
          requestTitle: "Upload Document",
          questionnaireTitle: "Upload Document",
          answerCount: 1,
        },
      }],
    });
    const resolution = resolveAskIntent({
      queryText: "What changed across the cohort this week?",
      snapshot,
    });
    const answer = buildAskAnswer({
      snapshot,
      resolution,
    });

    expect(resolution.context.cohortLabel).toBeNull();
    expect(answer.intentId).toBe("recent_portfolio_changes");
    expect(answer.status).toBe("supported");
    expect(answer.scopeSummary).toBe("1 activity update");
    expect(answer.citations[0]).toMatchObject({
      title: "Pathwai",
      summary: "Founder submitted Upload Document.",
    });
  });

  it("builds deterministic inactivity answers from activity timestamps", () => {
    const snapshot = buildSnapshot("stale");
    const resolution = resolveAskIntent({
      queryText: "Which founders haven't logged in for 14+ days?",
      snapshot,
    });
    const answer = buildAskAnswer({
      snapshot,
      resolution,
    });

    expect(answer.intentId).toBe("true_login_inactivity");
    expect(answer.blocks[0]?.text).toContain("portfolio activity");
    expect(answer.artifacts.length).toBeGreaterThan(0);
    expect(answer.generation?.mode).toBe("deterministic");
  });

  it("answers who has not replied from request delivery and response events", () => {
    const index = buildComplementaryFounderTenantIndexFixture();
    const snapshot = buildOperatorWorkspaceSnapshot({
      index,
      now: new Date("2026-09-20T12:00:00.000Z"),
      mentors: buildMentorRecords(),
      portals: index.records.map((record) => ({
        id: record.portalId,
        slug: record.portalSlug,
        name: record.startupName,
        updatedAt: record.updatedAt,
        portalState: null,
      })),
      events: [
        {
          portalId: "portal-ember",
          eventType: "founder_notification_delivery_sent",
          payload: {
            campaignId: "campaign-weekly-1",
            purpose: "update_request",
            channel: "email",
            campaign: {
              subject: "Weekly update",
              questionnaire: {
                title: "Weekly founder pulse",
              },
            },
          },
          createdAt: "2026-09-18T09:00:00.000Z",
        },
        {
          portalId: "portal-harbor",
          eventType: "founder_notification_delivery_sent",
          payload: {
            campaignId: "campaign-weekly-1",
            purpose: "update_request",
            channel: "email",
            campaign: {
              subject: "Weekly update",
              questionnaire: {
                title: "Weekly founder pulse",
              },
            },
          },
          createdAt: "2026-09-18T09:05:00.000Z",
        },
        {
          portalId: "portal-harbor",
          eventType: "founder_questionnaire_submitted",
          payload: {
            campaignId: "campaign-weekly-1",
            requestId: "request-weekly-harbor",
            questionnaireId: "weekly-pulse-all-cohorts",
            summary: "Founder completed Weekly founder pulse.",
          },
          createdAt: "2026-09-18T13:00:00.000Z",
        },
        {
          portalId: "portal-ember",
          eventType: "founder_questionnaire_submitted",
          payload: {
            campaignId: "campaign-other-1",
            requestId: "request-other-ember",
            questionnaireId: "weekly-pulse-all-cohorts",
            summary: "Founder completed a different weekly pulse.",
          },
          createdAt: "2026-09-18T14:00:00.000Z",
        },
      ],
    });
    const resolution = resolveAskIntent({
      queryText: "Who hasn't replied to the weekly update yet?",
      snapshot,
    });
    const answer = buildAskAnswer({
      snapshot,
      resolution,
    });

    expect(answer.intentId).toBe("pending_founder_responses");
    expect(answer.status).toBe("warning");
    expect(answer.scope).toMatchObject({
      level: "portfolio",
      label: "All founders",
    });
    expect(answer.blocks[0]?.text).toContain("Ember Finance");
    expect(answer.blocks[0]?.text).not.toContain("Harbor Ops");
    expect(answer.artifacts[0]?.kind).toBe("record_list");
    expect(answer.actions.some((action) => (
      action.invoke?.kind === "send_request_loop"
      && action.invoke.requestTemplate === "request_follow_up"
      && action.invoke.targetPortalIds.includes("portal-ember")
      && !action.invoke.targetPortalIds.includes("portal-harbor")
    ))).toBe(true);
  });

  it("scopes pending response answers to a named founder when requested", () => {
    const index = buildComplementaryFounderTenantIndexFixture();
    const snapshot = buildOperatorWorkspaceSnapshot({
      index,
      now: new Date("2026-09-20T12:00:00.000Z"),
      mentors: buildMentorRecords(),
      portals: index.records.map((record) => ({
        id: record.portalId,
        slug: record.portalSlug,
        name: record.startupName,
        updatedAt: record.updatedAt,
        portalState: null,
      })),
      events: [
        {
          portalId: "portal-ember",
          eventType: "founder_notification_delivery_sent",
          payload: {
            campaignId: "campaign-weekly-1",
            purpose: "update_request",
            channel: "email",
            campaign: {
              subject: "Weekly update",
              questionnaire: {
                title: "Weekly founder pulse",
              },
            },
          },
          createdAt: "2026-09-18T09:00:00.000Z",
        },
        {
          portalId: "portal-harbor",
          eventType: "founder_notification_delivery_sent",
          payload: {
            campaignId: "campaign-weekly-1",
            purpose: "update_request",
            channel: "email",
            campaign: {
              subject: "Weekly update",
              questionnaire: {
                title: "Weekly founder pulse",
              },
            },
          },
          createdAt: "2026-09-18T09:05:00.000Z",
        },
      ],
    });
    const resolution = resolveAskIntent({
      queryText: "Who hasn't replied for Harbor Ops?",
      snapshot,
    });
    const answer = buildAskAnswer({
      snapshot,
      resolution,
    });

    expect(answer.intentId).toBe("pending_founder_responses");
    expect(answer.status).toBe("warning");
    expect(answer.scope).toMatchObject({
      level: "founder",
      founderPortalId: "portal-harbor",
      label: "Harbor Ops",
    });
    expect(answer.blocks[0]?.text).toContain("Harbor Ops");
    expect(answer.blocks[0]?.text).not.toContain("Ember Finance");
    expect(answer.actions.some((action) => (
      action.invoke?.kind === "send_request_loop"
      && action.invoke.requestTemplate === "request_follow_up"
      && action.invoke.sourceCampaignId === "campaign-weekly-1"
      && action.invoke.targetPortalIds.includes("portal-harbor")
      && !action.invoke.targetPortalIds.includes("portal-ember")
    ))).toBe(true);
  });

  it("adds direct request-loop actions and portal links to named founder summaries", () => {
    const snapshot = buildSnapshot("matches");
    const resolution = resolveAskIntent({
      queryText: "Give me a quick status summary for Ember Finance.",
      snapshot,
    });
    const answer = buildAskAnswer({
      snapshot,
      resolution,
    });

    expect(answer.intentId).toBe("founder_status_summary");
    expect(answer.actions.some((action) => action.href === "/t/portal/ember-finance")).toBe(true);
    expect(answer.actions.some((action) => action.href === "/t/portal/ember-finance/documents")).toBe(true);
    expect(answer.actions.some((action) => action.invoke?.kind === "send_request_loop" && action.invoke.channel === "email")).toBe(true);
    expect(answer.actions.some((action) => action.invoke?.kind === "send_request_loop" && action.invoke.channel === "portal")).toBe(true);
    expect(answer.actions.some((action) => action.invoke?.kind === "assign_mentor")).toBe(true);
    expect(answer.actions.some((action) => action.invoke?.kind === "draft_intro")).toBe(true);
  });
});
