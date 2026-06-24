import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  buildFounderNetworkMatchesForPortalMock,
  loadOperatorWorkspaceSnapshotMock,
  searchAskRetrievalIndexMock,
} = vi.hoisted(() => ({
  buildFounderNetworkMatchesForPortalMock: vi.fn(),
  loadOperatorWorkspaceSnapshotMock: vi.fn(),
  searchAskRetrievalIndexMock: vi.fn(),
}));

vi.mock("@/lib/accelerator/founder-network", () => ({
  buildFounderNetworkMatchesForPortal: buildFounderNetworkMatchesForPortalMock,
}));

vi.mock("@/lib/accelerator/operator-workspace/load", () => ({
  loadOperatorWorkspaceSnapshot: loadOperatorWorkspaceSnapshotMock,
}));

vi.mock("@/lib/accelerator/ask/retrieval", () => ({
  searchAskRetrievalIndex: searchAskRetrievalIndexMock,
}));

describe("resolveLiveFounderMemberSuggestions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns grounded Ask-style member suggestions and filters weak candidates", async () => {
    loadOperatorWorkspaceSnapshotMock.mockResolvedValue({
      founderDetails: [
        {
          portalId: "portal-source",
          portalSlug: "source-founder",
          founderName: "Naomi Clarke",
          startupName: "Sora Health",
          headline: "Care navigation for underserved patients.",
        },
        {
          portalId: "portal-strong",
          portalSlug: "beacon-care",
          founderName: "Bianca Reed",
          startupName: "Beacon Care",
          headline: "Operational tooling for care teams.",
        },
        {
          portalId: "portal-low-signal",
          portalSlug: "atlas-labs",
          founderName: "Andre James",
          startupName: "Atlas Labs",
          headline: "Workflow systems for student support teams.",
        },
      ],
      index: { records: [] },
      matchEdges: [],
    });
    searchAskRetrievalIndexMock.mockReturnValue({
      bundle: {
        relationshipCandidates: [
          {
            id: "self",
            sourceEntityId: "portal-source",
            targetEntityId: "portal-source",
            targetEntityType: "founder",
            relationKind: "founder_intro",
            score: 98,
            reasons: ["Should never appear"],
            supportDocIds: ["doc-1", "doc-2"],
            conflictFlags: [],
          },
          {
            id: "thin-support",
            sourceEntityId: "portal-source",
            targetEntityId: "portal-strong",
            targetEntityType: "founder",
            relationKind: "founder_intro",
            score: 92,
            reasons: ["Too little support"],
            supportDocIds: ["doc-1"],
            conflictFlags: ["thin_support"],
          },
          {
            id: "valid-strong",
            sourceEntityId: "portal-source",
            targetEntityId: "portal-strong",
            targetEntityType: "founder",
            relationKind: "founder_intro",
            score: 86,
            reasons: ["Shared healthtech buyer motion", "Complementary operator strengths"],
            supportDocIds: ["doc-1", "doc-2", "doc-3"],
            conflictFlags: [],
          },
          {
            id: "valid-low-signal",
            sourceEntityId: "portal-source",
            targetEntityId: "portal-low-signal",
            targetEntityType: "founder",
            relationKind: "founder_intro",
            score: 88,
            reasons: ["Relevant peer topic overlap", "Good stage adjacency"],
            supportDocIds: ["doc-1", "doc-2", "doc-3"],
            conflictFlags: ["low_signal_profile"],
          },
          {
            id: "mentor-match",
            sourceEntityId: "portal-source",
            targetEntityId: "mentor-1",
            targetEntityType: "mentor",
            relationKind: "mentor_match",
            score: 96,
            reasons: ["Mentor only"],
            supportDocIds: ["doc-1", "doc-2"],
            conflictFlags: [],
          },
        ],
      },
    });

    const { resolveLiveFounderMemberSuggestions } = await import("@/lib/accelerator/assistant/live-member-suggestions");

    const result = await resolveLiveFounderMemberSuggestions({
      db: {} as never,
      portalId: "portal-source",
      queryText: "Who should Naomi meet next for health system distribution?",
      tenantId: "tenant-1",
    });

    expect(result).toMatchObject({
      status: "grounded",
      source: "ask_retrieval",
    });
    expect(result.suggestions).toHaveLength(2);
    expect(result.suggestions[0]).toMatchObject({
      founderName: "Bianca Reed",
      startupName: "Beacon Care",
      evidenceCount: 3,
      warningLabel: null,
    });
    expect(result.suggestions[1]).toMatchObject({
      founderName: "Andre James",
      warningLabel: "Low profile signal",
    });
    expect(loadOperatorWorkspaceSnapshotMock).toHaveBeenCalledWith({
      db: {} as never,
      tenantId: "tenant-1",
      founderProfileAuthority: "published_snapshot",
      viewer: {
        scopes: [],
        accessGates: [],
      },
    });
  }, 10_000);

  it("can resolve the current founder from the live portal slug when the portal id does not match directly", async () => {
    loadOperatorWorkspaceSnapshotMock.mockResolvedValue({
      founderDetails: [
        {
          portalId: "portal-source",
          portalSlug: "source-founder",
          founderName: "Naomi Clarke",
          startupName: "Sora Health",
          headline: "Care navigation for underserved patients.",
        },
        {
          portalId: "portal-strong",
          portalSlug: "beacon-care",
          founderName: "Bianca Reed",
          startupName: "Beacon Care",
          headline: "Operational tooling for care teams.",
        },
      ],
      index: { records: [] },
      matchEdges: [],
    });
    searchAskRetrievalIndexMock.mockReturnValue({
      bundle: {
        relationshipCandidates: [
          {
            id: "valid-strong",
            sourceEntityId: "portal-source",
            targetEntityId: "portal-strong",
            targetEntityType: "founder",
            relationKind: "founder_intro",
            score: 86,
            reasons: ["Shared healthtech buyer motion", "Complementary operator strengths"],
            supportDocIds: ["doc-1", "doc-2", "doc-3"],
            conflictFlags: [],
          },
        ],
      },
    });

    const { resolveLiveFounderMemberSuggestions } = await import("@/lib/accelerator/assistant/live-member-suggestions");

    const result = await resolveLiveFounderMemberSuggestions({
      db: {} as never,
      founderPortalSlug: "source-founder",
      portalId: "portal-runtime-access-record",
      queryText: "Who should Naomi meet next for health system distribution?",
      tenantId: "tenant-1",
    });

    expect(result).toMatchObject({
      status: "grounded",
      source: "ask_retrieval",
    });
    expect(result.suggestions[0]).toMatchObject({
      founderName: "Bianca Reed",
      startupName: "Beacon Care",
    });
  });

  it("falls back to founder-network matches when Ask-style evidence is unavailable", async () => {
    loadOperatorWorkspaceSnapshotMock.mockResolvedValue({
      founderDetails: [
        {
          portalId: "portal-source",
          portalSlug: "source-founder",
          founderName: "Naomi Clarke",
          startupName: "Sora Health",
          headline: "Care navigation for underserved patients.",
        },
      ],
      index: { records: [] },
      matchEdges: [],
    });
    searchAskRetrievalIndexMock.mockReturnValue({
      bundle: {
        relationshipCandidates: [],
      },
    });
    buildFounderNetworkMatchesForPortalMock.mockReturnValue([
      {
        id: "portal-fallback",
        slug: "lattice-works",
        founderName: "Lina Shah",
        startupName: "Lattice Works",
        summary: "Community ops tooling for education teams.",
        href: "/lattice-works",
        score: 77,
        reasons: ["Shared operator workflow focus", "Adjacent institutional buyer motion"],
        feedback: {
          acceptedAt: null,
          repliedAt: null,
          metAt: null,
          usefulAt: null,
          notUsefulAt: null,
          latestOutcome: null,
        },
      },
    ]);

    const { resolveLiveFounderMemberSuggestions } = await import("@/lib/accelerator/assistant/live-member-suggestions");

    const result = await resolveLiveFounderMemberSuggestions({
      db: {} as never,
      portalId: "portal-source",
      queryText: "Recommend the strongest next connection.",
      tenantId: "tenant-1",
    });

    expect(result).toMatchObject({
      status: "grounded",
      source: "founder_network_fallback",
      message: expect.stringContaining("fall back"),
    });
    expect(result.suggestions[0]).toMatchObject({
      founderName: "Lina Shah",
      href: "/t/portal/lattice-works",
      evidenceCount: 0,
      warningLabel: "Fallback ranking",
    });
  });

  it("returns an insufficient result when the current founder is missing from the snapshot", async () => {
    loadOperatorWorkspaceSnapshotMock.mockResolvedValue({
      founderDetails: [],
      index: { records: [] },
      matchEdges: [],
    });

    const { resolveLiveFounderMemberSuggestions } = await import("@/lib/accelerator/assistant/live-member-suggestions");

    const result = await resolveLiveFounderMemberSuggestions({
      db: {} as never,
      portalId: "portal-source",
      queryText: "Who should I connect with next?",
      tenantId: "tenant-1",
    });

    expect(result).toMatchObject({
      status: "insufficient",
      source: "none",
      suggestions: [],
    });
    expect(result.message).toContain("could not be resolved");
  });
});
