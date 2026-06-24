import { beforeEach, describe, expect, it, vi } from "vitest";
import { inferAcceleratorNetworkDirectoryMatches } from "@/lib/accelerator/network-directory/inference";
import type { AcceleratorNetworkDirectoryProfile } from "@/lib/accelerator/network-directory/types";

const { generateJsonCompletionMock } = vi.hoisted(() => ({
  generateJsonCompletionMock: vi.fn(),
}));

vi.mock("@/lib/ai/client", () => ({
  generateJsonCompletion: generateJsonCompletionMock,
}));

function buildProfile(overrides: Partial<AcceleratorNetworkDirectoryProfile>): AcceleratorNetworkDirectoryProfile {
  return {
    id: "profile-1",
    slug: "profile-1",
    founderName: "Founder One",
    founderRole: "Founder",
    founderLocation: "Toronto",
    founderBio: "Founder profile",
    startupName: "Startup One",
    headline: "Building software for operators",
    stage: "MVP",
    industries: ["SaaS"],
    cohort: "Spring 2026",
    openTo: [],
    supportAreas: [],
    mentorExpertise: [],
    expertiseOffered: [],
    peerTopics: [],
    strengths: [],
    growthAreas: [],
    goals: [],
    qualitiesSought: [],
    currentTools: [],
    links: [],
    updatedAt: "2026-04-29T12:00:00.000Z",
    publishedAt: "2026-04-29T12:00:00.000Z",
    ...overrides,
  };
}

describe("accelerator network directory inference", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("falls back to rules when there is no query or source profile", async () => {
    const result = await inferAcceleratorNetworkDirectoryMatches({
      tenantId: "tenant-1",
      tenantName: "BFN",
      profiles: [
        buildProfile({
          id: "profile-1",
          founderName: "Ada Lovelace",
          startupName: "Analytical Engines",
        }),
      ],
    });

    expect(generateJsonCompletionMock).not.toHaveBeenCalled();
    expect(result.mode).toBe("rules");
    expect(result.matches[0]).toMatchObject({
      profile: {
        founderName: "Ada Lovelace",
      },
      inferenceMode: "rules",
    });
  });

  it("can return an AI-ranked candidate that the rules scorer did not positively match", async () => {
    generateJsonCompletionMock.mockResolvedValue({
      auditId: "audit-1",
      provider: "openai",
      model: "gpt-4o-mini",
      text: "{}",
      usage: {
        tokensIn: 10,
        tokensOut: 20,
        totalTokens: 30,
        costUsd: 0.001,
      },
      budget: {
        enabled: true,
        allowed: true,
        reason: null,
        monthlyBudgetUsd: null,
        softLimitUsd: null,
        currentSpendUsd: 0,
        projectedSpendUsd: 0.001,
        softAlertTriggered: false,
        hardLimitReached: false,
      },
      value: {
        matches: [
          {
            profileId: "profile-2",
            score: 88,
            relationshipSummary: "Strong GTM operator fit for the founder's current fundraising and growth phase.",
            reasons: [
              "Offers go-to-market help relevant to growth-stage support.",
            ],
            matchedSignals: ["go-to-market", "growth"],
          },
        ],
      },
    });

    const result = await inferAcceleratorNetworkDirectoryMatches({
      tenantId: "tenant-1",
      tenantName: "BFN",
      query: "distribution strategy",
      profiles: [
        buildProfile({
          id: "profile-1",
          founderName: "Ada Lovelace",
          startupName: "Analytical Engines",
          supportAreas: ["Fundraising", "Growth"],
        }),
        buildProfile({
          id: "profile-2",
          slug: "profile-2",
          founderName: "Grace Hopper",
          startupName: "Compiler Cloud",
          expertiseOffered: ["Go-to-market", "Enterprise sales"],
          updatedAt: "2026-04-29T13:00:00.000Z",
        }),
      ],
      sourceProfile: buildProfile({
        id: "profile-1",
        founderName: "Ada Lovelace",
        startupName: "Analytical Engines",
        supportAreas: ["Fundraising", "Growth"],
      }),
      limit: 3,
    });

    expect(result.mode).toBe("ai");
    expect(result.matches[0]).toMatchObject({
      profile: {
        id: "profile-2",
        founderName: "Grace Hopper",
      },
      inferenceMode: "ai",
      score: 88,
    });
  });

  it("does not rebuild source-profile rule context locally when controller fallback matches are not provided", async () => {
    generateJsonCompletionMock.mockRejectedValue(new Error("AI unavailable"));

    const sourceProfile = buildProfile({
      id: "profile-1",
      founderName: "Ada Lovelace",
      startupName: "Analytical Engines",
      supportAreas: ["Fundraising"],
      openTo: ["Peer Mentorship"],
    });
    const candidateProfile = buildProfile({
      id: "profile-2",
      slug: "profile-2",
      founderName: "Grace Hopper",
      startupName: "Compiler Cloud",
      industries: ["SaaS"],
      expertiseOffered: ["Fundraising"],
      openTo: ["Peer Mentorship"],
      updatedAt: "2026-04-29T13:00:00.000Z",
    });

    const result = await inferAcceleratorNetworkDirectoryMatches({
      tenantId: "tenant-1",
      tenantName: "BFN",
      profiles: [sourceProfile, candidateProfile],
      sourceProfile,
      limit: 3,
    });

    expect(result.mode).toBe("rules");
    expect(result.matches).toEqual([
      expect.objectContaining({
        profile: expect.objectContaining({
          id: "profile-2",
        }),
        score: 0,
        reasons: [],
        inferenceMode: "rules",
      }),
    ]);
  });
});
