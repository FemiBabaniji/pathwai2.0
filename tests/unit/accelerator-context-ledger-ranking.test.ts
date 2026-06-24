import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PortfolioStoredState } from "@/lib/accelerator/portfolio";

const { generateTextEmbeddingMock } = vi.hoisted(() => ({
  generateTextEmbeddingMock: vi.fn(),
}));

vi.mock("@/lib/ai/embeddings", () => ({
  generateTextEmbedding: generateTextEmbeddingMock,
  resolveOpenAiEmbeddingModel: vi.fn(() => "text-embedding-3-small"),
  resolveOpenAiEmbeddingDimension: vi.fn(() => 1536),
}));

const PORTFOLIO_STATE = {
  provenance: {},
  latestActivity: [],
  contextSubmissions: [
    {
      id: "submission-recent",
      portalId: "portal-1",
      actorId: "founder-1",
      actorType: "founder",
      kind: "context",
      widgetId: "open_to",
      text: "We need fundraising support and investor intros.",
      fileRef: null,
      metadata: {
        visibilityScope: "ai_only",
      },
      createdAt: "2026-05-10T10:00:00.000Z",
    },
    {
      id: "submission-old",
      portalId: "portal-1",
      actorId: "founder-1",
      actorType: "founder",
      kind: "update",
      widgetId: "open_to",
      text: "Warm intros should focus on clinic operators with distribution experience.",
      fileRef: null,
      metadata: {
        visibilityScope: "publishable_to_portal",
      },
      createdAt: "2026-04-01T10:00:00.000Z",
    },
    {
      id: "summary-1",
      portalId: "portal-1",
      actorId: null,
      actorType: "system",
      kind: "summary",
      widgetId: "open_to",
      text: "Q1 summary: clinic operator distribution experience remained the top intro priority.",
      fileRef: null,
      metadata: {
        visibilityScope: "publishable_to_portal",
        summaryGroupKey: "open_to:2026-Q1",
        summaryContentHash: "hash-1",
        summarySourceSubmissionIds: ["submission-old"],
      },
      createdAt: "2026-04-01T10:00:00.000Z",
    },
  ],
  proposals: [
    {
      id: "proposal-old",
      portalId: "portal-1",
      widgetIds: ["open_to"],
      sourceSubmissionId: "submission-old",
      summary: "Open to proposal ready for review.",
      inputKind: "update",
      changes: [],
      status: "confirmed",
      metadata: {
        visibilityScope: "publishable_to_portal",
      },
      createdAt: "2026-04-01T10:00:00.000Z",
      confirmedAt: "2026-04-01T11:00:00.000Z",
    },
  ],
  matchFeedback: [],
  documentProcessing: {},
} satisfies PortfolioStoredState;

describe("accelerator context ledger ranking", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("replaces summarized source submissions with the persisted system summary entry", async () => {
    const { buildAcceleratorContextLedger } = await import("@/lib/accelerator/context-ledger");
    const ledger = buildAcceleratorContextLedger({
      portfolioState: PORTFOLIO_STATE,
      limit: 8,
      now: "2026-05-13T00:00:00.000Z",
    });

    expect(ledger.map((entry) => entry.submissionId)).toEqual([
      "submission-recent",
      "summary-1",
    ]);
    expect(ledger.some((entry) => entry.submissionId === "submission-old")).toBe(false);
  });

  it("uses query relevance to let an older but more relevant publishable entry outrank a newer ai-only note", async () => {
    generateTextEmbeddingMock.mockImplementation(async ({ input }: { input: string }) => {
      if (input.includes("clinic operator")) return [1, 0, 0];
      if (input.includes("fundraising")) return [0, 1, 0];
      return [0, 0, 1];
    });

    const { buildAcceleratorContextLedgerForQuery } = await import("@/lib/accelerator/context-ledger");
    const ledger = await buildAcceleratorContextLedgerForQuery({
      portfolioState: {
        ...PORTFOLIO_STATE,
        contextSubmissions: PORTFOLIO_STATE.contextSubmissions.filter((submission) => submission.id !== "summary-1"),
      },
      queryText: "Who should this founder meet for clinic operator distribution intros?",
      queryEmbedding: [1, 0, 0],
      limit: 2,
      now: "2026-05-13T00:00:00.000Z",
    });

    expect(ledger[0]?.submissionId).toBe("submission-old");
    expect(ledger[1]?.submissionId).toBe("submission-recent");
  });
});
