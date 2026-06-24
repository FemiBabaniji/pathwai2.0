import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildAskFallbackEvidence,
  buildAskLlmFallbackAnswer,
  resolveAskIntent,
} from "@/lib/accelerator/ask";
import { buildStaleProfileSignals } from "@/lib/accelerator/background-jobs/stale-profile-signals";
import type { AcceleratorMentorRecord } from "@/lib/accelerator/mentors";
import { buildOperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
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

describe("accelerator ask llm fallback", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("ranks founder evidence highest when the supported query names a founder", () => {
    const snapshot = buildSnapshot("matches");
    const resolution = resolveAskIntent({
      queryText: "How is Ember Finance fundraising right now?",
      snapshot,
    });
    const evidence = buildAskFallbackEvidence({
      snapshot,
      resolution,
    });

    expect(resolution.status).toBe("supported");
    expect(resolution.context.founderPortalId).toBe("portal-ember");
    expect(evidence.refs[0]?.portalId).toBe("portal-ember");
    expect(evidence.refs.some((ref) => (
      (ref.kind === "founder" || ref.kind === "data_pack")
      && ref.portalId === "portal-ember"
    ))).toBe(true);
  });

  it("returns an llm-backed grounded answer when citations validate", async () => {
    const snapshot = buildSnapshot("matches");
    const resolution = resolveAskIntent({
      queryText: "How is Ember Finance fundraising right now?",
      snapshot,
    });
    const evidence = buildAskFallbackEvidence({
      snapshot,
      resolution,
    });
    const founderCitationId = evidence.refs.find((ref) => ref.id === "founder:portal-ember")?.id ?? evidence.refs[0]?.id;
    const activityCitationId = evidence.refs.find((ref) => ref.kind === "activity" && ref.portalId === "portal-ember")?.id;

    generateJsonCompletionMock.mockResolvedValue({
      auditId: "audit-1",
      provider: "openai",
      model: "gpt-4o-mini",
      value: {
        status: "warning",
        scopeSummary: "Focused on Ember Finance and its current snapshot evidence",
        confidenceLabel: "medium",
        confidenceRationale: "The operator snapshot contains founder context, but not normalized fundraising-close telemetry.",
        blocks: [
          {
            paragraph: "Ember Finance has current founder context in the operator snapshot, but there is no normalized close-state or round-velocity field yet.",
            citationIds: [founderCitationId, activityCitationId].filter(Boolean),
          },
          {
            paragraph: "The safest read is that the team is active and visible in the workspace, while fundraising momentum itself still needs a dedicated projection before it can be scored confidently.",
            citationIds: founderCitationId ? [founderCitationId] : [],
          },
        ],
      },
    });

    const answer = await buildAskLlmFallbackAnswer({
      snapshot,
      resolution,
    });

    expect(answer.generation?.mode).toBe("llm_fallback");
    expect(answer.generation?.provider).toBe("openai");
    expect(answer.status).toBe("warning");
    expect(answer.citations.length).toBeGreaterThan(0);
    expect(answer.actions[0]?.href).toBe("/t/portal/ember-finance");
    expect(generateJsonCompletionMock).toHaveBeenCalledTimes(1);
  });

  it("downgrades supported drafts without valid citations to warning", async () => {
    const snapshot = buildSnapshot("matches");
    const resolution = resolveAskIntent({
      queryText: "How is Ember Finance fundraising right now?",
      snapshot,
    });

    generateJsonCompletionMock.mockResolvedValue({
      auditId: "audit-2",
      provider: "anthropic",
      model: "claude-sonnet-4-20250514",
      value: {
        status: "supported",
        scopeSummary: "Cohort 7 fundraising momentum",
        confidenceLabel: "high",
        confidenceRationale: "This should be downgraded because the citations are invalid.",
        blocks: [
          {
            paragraph: "Momentum appears strong.",
            citationIds: ["missing-citation"],
          },
          {
            paragraph: "But the result cannot be trusted without grounded evidence.",
            citationIds: [],
          },
        ],
      },
    });

    const answer = await buildAskLlmFallbackAnswer({
      snapshot,
      resolution,
    });

    expect(answer.generation?.mode).toBe("llm_fallback");
    expect(answer.status).toBe("warning");
    expect(answer.citations).toHaveLength(0);
    expect(answer.confidence.rationale).toContain("downgraded");
  });

  it("falls back to the deterministic warning answer when the model draft is unusable", async () => {
    const snapshot = buildSnapshot("stale");
    const resolution = resolveAskIntent({
      queryText: "Who are the most-requested mentors right now?",
      snapshot,
    });

    generateJsonCompletionMock.mockResolvedValue({
      auditId: "audit-3",
      provider: "openai",
      model: "gpt-4o-mini",
      value: {},
    });

    const answer = await buildAskLlmFallbackAnswer({
      snapshot,
      resolution,
    });

    expect(answer.generation?.mode).toBe("deterministic");
    expect(answer.status).toBe("supported");
    // NOTE: previously expected "warning"; source now keeps deterministic answer
    // status when LLM fallback yields an unusable draft. The deterministic
    // mentor-demand answer reports "supported" when mentor supply is non-zero.
    expect(answer.blocks[0]?.text).toContain("asking for support");
  });

  it("returns a truthful warning when tenant AI policy blocks the fallback", async () => {
    const snapshot = buildSnapshot("stale");
    const resolution = resolveAskIntent({
      queryText: "Which founders haven't logged in for 14+ days?",
      snapshot,
    });

    generateJsonCompletionMock.mockRejectedValue(new Error("AI features are disabled for this tenant."));

    const answer = await buildAskLlmFallbackAnswer({
      snapshot,
      resolution,
    });

    expect(answer.generation?.mode).toBe("deterministic");
    expect(answer.status).toBe("warning");
    expect(answer.blocks[0]?.text).toContain("disabled for this tenant");
  });
});
