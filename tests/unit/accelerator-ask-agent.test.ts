import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildStaleProfileSignals } from "@/lib/accelerator/background-jobs/stale-profile-signals";
import type { AcceleratorMentorRecord } from "@/lib/accelerator/mentors";
import { buildOperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import { buildAskAgenticAnswer, resolveAskIntent } from "@/lib/accelerator/ask";
import { runAskAgentPlanner } from "@/lib/accelerator/ask/agent/planner";
import { buildAskAgentToolContext } from "@/lib/accelerator/ask/agent/tools";
import {
  buildComplementaryFounderTenantIndexFixture,
  buildMultiFounderTenantIndexFixture,
  buildTenantMentorFixtureSet,
} from "./tenant-controller-capabilities.fixtures";

const { generateJsonCompletionMock } = vi.hoisted(() => ({
  generateJsonCompletionMock: vi.fn(),
}));

vi.mock("@/lib/ai/client", () => ({
  generateJsonCompletion: generateJsonCompletionMock,
}));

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

function buildSnapshot(kind: "stale" | "matches" = "stale") {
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

describe("accelerator ask reviewed agent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("sanitizes the planner to bounded tool passes", async () => {
    const snapshot = buildSnapshot("stale");
    const resolution = resolveAskIntent({
      queryText: "Show me Cohort 7 fundraising momentum",
      snapshot,
    });

    generateJsonCompletionMock.mockResolvedValue({
      auditId: "audit-planner",
      provider: "openai",
      model: "gpt-4o-mini",
      value: {
        summary: "Overbroad plan",
        retrievalPasses: [
          {
            goal: "Pass 1",
            requests: [
              { tool: "search_snapshot", args: { query: "fundraising" } },
              { tool: "load_founder", args: { portalId: "portal-ember" } },
              { tool: "load_mentor", args: { mentorId: "mentor-1" } },
              { tool: "unknown_tool", args: {} },
            ],
          },
          {
            goal: "Pass 2",
            requests: [
              { tool: "load_activity", args: { refIds: ["activity:1"] } },
            ],
          },
          {
            goal: "Pass 3 should be trimmed",
            requests: [
              { tool: "search_snapshot", args: { query: "trim me" } },
            ],
          },
        ],
      },
    });

    const plan = await runAskAgentPlanner({
      snapshot,
      resolution,
      evidencePreview: {
        tenantSummary: "Tenant summary",
        freshnessLabel: "Snapshot refreshed within the hour",
        founderCount: 8,
        mentorCount: 5,
        insightCount: 6,
        recommendationCount: 6,
        historyCount: 4,
        activityCount: 10,
        campaignSegmentCount: 4,
      },
    });

    expect(plan.draft.retrievalPasses).toHaveLength(2);
    expect(plan.draft.retrievalPasses[0]?.requests).toHaveLength(3);
    expect(plan.draft.retrievalPasses[0]?.requests.every((request: { tool: string }) => request.tool !== "unknown_tool")).toBe(true);
  });

  it("keeps retrieval bounded and founder-aware for named queries", () => {
    const snapshot = buildSnapshot("matches");
    const resolution = resolveAskIntent({
      queryText: "How is Ember Finance fundraising right now?",
      snapshot,
    });
    const toolContext = buildAskAgentToolContext({
      snapshot,
      resolution,
    });

    const result = toolContext.execute({
      tool: "search_snapshot",
      args: {
        query: resolution.queryText,
      },
    });

    expect(result.refs.length).toBeLessThanOrEqual(6);
    expect(result.refs[0]?.id).toBe("founder:portal-ember");
  });

  it("builds an agentic reviewed answer with validated citations and trace metadata", async () => {
    const snapshot = buildSnapshot("matches");
    const resolution = resolveAskIntent({
      queryText: "How is Ember Finance fundraising right now?",
      snapshot,
    });
    const toolContext = buildAskAgentToolContext({
      snapshot,
      resolution,
    });
    const founderCitationId = toolContext.evidence.refs.find((ref) => ref.id === "founder:portal-ember")?.id ?? toolContext.evidence.refs[0]?.id;
    const activityCitationId = toolContext.evidence.refs.find((ref) => ref.kind === "activity" && ref.portalId === "portal-ember")?.id;

    generateJsonCompletionMock
      .mockResolvedValueOnce({
        auditId: "audit-planner",
        provider: "openai",
        model: "gpt-4o-mini",
        value: {
          summary: "Search first, then inspect the named founder.",
          routingRationale: "Unsupported fundraising questions should be reviewed over bounded evidence.",
          reasoningFocus: "Stay grounded in founder and activity evidence only.",
          retrievalPasses: [
            {
              goal: "Search the strongest evidence",
              requests: [
                { tool: "search_snapshot", args: { query: resolution.queryText } },
                { tool: "load_founder", args: { portalId: "portal-ember" } },
              ],
            },
          ],
        },
      })
      .mockResolvedValueOnce({
        auditId: "audit-reasoning",
        provider: "anthropic",
        model: "claude-sonnet-4-20250514",
        value: {
          status: "warning",
          scopeSummary: "Focused on Ember Finance and its current snapshot evidence",
          confidenceLabel: "medium",
          confidenceRationale: "Founder and activity evidence are present, but normalized fundraising-close telemetry is still missing.",
          evidenceSufficient: true,
          findings: [
            {
              paragraph: "Ember Finance has current founder context in the operator snapshot, but there is no normalized close-state or round-velocity field yet.",
              citationIds: [founderCitationId, activityCitationId].filter(Boolean),
            },
            {
              paragraph: "The strongest safe read is that the company is active and visible in the workspace while fundraising momentum itself remains unmodeled.",
              citationIds: founderCitationId ? [founderCitationId] : [],
            },
          ],
        },
      })
      .mockResolvedValueOnce({
        auditId: "audit-synthesis",
        provider: "openai",
        model: "gpt-4o-mini",
        value: {
          blocks: [
            {
              paragraph: "Ember Finance shows current founder context in the operator snapshot, but the workspace still does not expose a normalized close-state or round-velocity field.",
              citationIds: [founderCitationId, activityCitationId, "missing-citation"].filter(Boolean),
            },
            {
              paragraph: "The safest answer is that the team is active and visible in the current workspace, while fundraising momentum itself still needs a dedicated projection before it can be scored confidently.",
              citationIds: founderCitationId ? [founderCitationId] : [],
            },
          ],
        },
      });

    const answer = await buildAskAgenticAnswer({
      snapshot,
      resolution,
    });

    expect(answer.generation?.mode).toBe("agentic_reviewed");
    expect(answer.generation?.provider).toBe("openai");
    expect(answer.status).toBe("warning");
    expect(answer.citations.length).toBeGreaterThan(0);
    expect(answer.citations.some((citation) => citation.id === "missing-citation")).toBe(false);
    expect(answer.agentTrace?.steps.map((step) => step.specialist)).toEqual([
      "planner",
      "retrieval",
      "retrieval",
      "reasoning",
      "synthesis",
    ]);
  });

  it("reuses reasoning citations when synthesis omits them and links intro actions to portals", async () => {
    const snapshot = buildSnapshot("matches");
    const resolution = resolveAskIntent({
      queryText: "Who should Eden Brooks at Ember Finance meet next?",
      snapshot,
    });
    const toolContext = buildAskAgentToolContext({
      snapshot,
      resolution,
    });
    const sourceCitationId = toolContext.evidence.refs.find((ref) => ref.portalId === "portal-ember")?.id
      ?? toolContext.evidence.refs[0]?.id;
    const targetCitationId = toolContext.evidence.refs.find((ref) => ref.portalId === "portal-harbor")?.id;

    generateJsonCompletionMock
      .mockResolvedValueOnce({
        auditId: "audit-planner-match",
        provider: "openai",
        model: "gpt-4o-mini",
        value: {
          summary: "Search the strongest relationship evidence for Ember Finance.",
          routingRationale: "Named founder intro questions should stay on the reviewed matchmaking path.",
          reasoningFocus: "Ground the answer in founder profiles and relationship edges only.",
          retrievalPasses: [
            {
              goal: "Search candidate relationships",
              requests: [
                { tool: "search_snapshot", args: { query: resolution.queryText } },
              ],
            },
          ],
        },
      })
      .mockResolvedValueOnce({
        auditId: "audit-reasoning-match",
        provider: "openai",
        model: "gpt-4o-mini",
        value: {
          status: "supported",
          scopeSummary: "Ember Finance should likely meet Harbor Ops first, with Lattice Growth as a secondary option.",
          confidenceLabel: "medium",
          confidenceRationale: "The founder match edges and overlapping support themes provide enough support for a reviewed intro recommendation.",
          evidenceSufficient: true,
          findings: [
            {
              paragraph: "Harbor Ops is the strongest next peer intro for Ember Finance because the pair shares fintech context and complementary pricing and go-to-market strengths.",
              citationIds: [sourceCitationId, targetCitationId].filter(Boolean),
            },
          ],
        },
      })
      .mockResolvedValueOnce({
        auditId: "audit-synthesis-match",
        provider: "openai",
        model: "gpt-4o-mini",
        value: {
          blocks: [
            {
              paragraph: "Harbor Ops is the strongest next peer intro for Ember Finance because the pair shares fintech context and complementary pricing and go-to-market strengths.",
              citationIds: [],
            },
          ],
        },
      });

    const answer = await buildAskAgenticAnswer({
      snapshot,
      resolution,
    });

    expect(answer.status).toBe("supported");
    expect(answer.citations.length).toBeGreaterThan(0);
    expect(answer.blocks[0]?.citationIds?.length).toBeGreaterThan(0);
    expect(answer.actions.map((action) => action.href)).toContain("/t/portal/ember-finance");
    expect(answer.actions.map((action) => action.href)).toContain("/t/portal/harbor-ops");
  });

  it("falls back to a deterministic guardrail for ambiguous queries when the reviewed agent fails", async () => {
    const snapshot = buildSnapshot("stale");
    const resolution = resolveAskIntent({
      queryText: "Which founders have stale profiles and need mentor recommendations?",
      snapshot,
    });

    generateJsonCompletionMock.mockRejectedValue(new Error("planner exploded"));

    const answer = await buildAskAgenticAnswer({
      snapshot,
      resolution,
    });

    expect(answer.generation?.mode).toBe("deterministic");
    expect(answer.status).toBe("warning");
    expect(answer.blocks[0]?.text).toContain("could not complete this ambiguous query safely");
  });
});
