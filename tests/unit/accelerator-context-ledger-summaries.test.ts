import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildAcceleratorPublishedSnapshot } from "./tenant-portfolio-index.fixtures";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

const { generateTextCompletionMock } = vi.hoisted(() => ({
  generateTextCompletionMock: vi.fn(),
}));

vi.mock("@/lib/ai/client", () => ({
  generateTextCompletion: generateTextCompletionMock,
}));

describe("accelerator context ledger summaries", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    generateTextCompletionMock.mockResolvedValue({
      provider: "anthropic",
      model: "claude-3-5-haiku-20241022",
      text: "Q1 summary: the founder kept asking for clinic operator intros and pilot-friendly distribution support.",
      usage: {
        tokensIn: 0,
        tokensOut: 0,
        costUsd: 0,
      },
    });
  });

  it("persists cached system summaries for founder submissions older than the truncation window", async () => {
    const snapshot = buildAcceleratorPublishedSnapshot({
      startupName: "Sora Health",
      founderName: "Naomi Clarke",
    });
    snapshot.portfolioState = {
      provenance: {},
      latestActivity: [],
      contextSubmissions: [
        {
          id: "submission-9",
          portalId: "portal-1",
          actorId: "founder-1",
          actorType: "founder",
          kind: "update",
          widgetId: "open_to",
          text: "We still need clinic operator intros for pilot distribution.",
          fileRef: null,
          metadata: {
            visibilityScope: "publishable_to_portal",
          },
          createdAt: "2026-01-15T10:00:00.000Z",
        },
        ...Array.from({ length: 8 }, (_, index) => ({
          id: `submission-${index + 1}`,
          portalId: "portal-1",
          actorId: "founder-1",
          actorType: "founder" as const,
          kind: "update" as const,
          widgetId: "open_to" as const,
          text: `Recent update ${index + 1}`,
          fileRef: null,
          metadata: {
            visibilityScope: "publishable_to_portal",
          },
          createdAt: `2026-05-${String(12 - index).padStart(2, "0")}T10:00:00.000Z`,
        })),
      ],
      proposals: [],
      matchFeedback: [],
      documentProcessing: {},
    };
    snapshot.portalLedger = snapshot.portfolioState;
    const rawSnapshot = JSON.parse(JSON.stringify(snapshot)) as Record<string, unknown>;

    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "update") {
        return {
          data: null,
          error: null,
        };
      }

      return {
        data: null,
        error: null,
      };
    });

    const { ensurePersistedAcceleratorContextLedgerSummaries } = await import("@/lib/accelerator/context-ledger-summaries");
    const result = await ensurePersistedAcceleratorContextLedgerSummaries({
      db: db as never,
      engagementId: "portal-1",
      tenantId: "tenant-1",
      rawSnapshot,
      snapshot,
      now: "2026-05-13T00:00:00.000Z",
      recentWindow: 8,
    });

    expect(generateTextCompletionMock).toHaveBeenCalledTimes(1);
    const summarySubmission = result.portfolioState?.contextSubmissions.find((submission) => submission.kind === "summary");
    expect(summarySubmission).toMatchObject({
      actorType: "system",
      kind: "summary",
      widgetId: "open_to",
      text: "Q1 summary: the founder kept asking for clinic operator intros and pilot-friendly distribution support.",
      metadata: expect.objectContaining({
        summarySourceSubmissionIds: ["submission-9"],
        summaryGroupQuarterKey: "2026-Q1",
      }),
    });
    expect(result.acceleratorDataPack.contextLedger?.some((entry) => entry.submissionId === "submission-9")).toBe(false);
    expect(result.acceleratorDataPack.contextLedger?.some((entry) => entry.kind === "summary")).toBe(true);

    const updateQuery = findQuery(db.queries, "engagements", "update");
    expect(updateQuery?.values).toMatchObject({
      portal_state: expect.objectContaining({
        portfolioState: expect.objectContaining({
          contextSubmissions: expect.arrayContaining([
            expect.objectContaining({
              actorType: "system",
              kind: "summary",
            }),
          ]),
        }),
      }),
    });

    const secondDb = createSupabaseMock(() => ({ data: null, error: null }));
    const secondResult = await ensurePersistedAcceleratorContextLedgerSummaries({
      db: secondDb as never,
      engagementId: "portal-1",
      tenantId: "tenant-1",
      rawSnapshot: JSON.parse(JSON.stringify(updateQuery?.values && (updateQuery.values as { portal_state?: unknown }).portal_state)) as Record<string, unknown>,
      snapshot: result,
      now: "2026-05-13T00:00:00.000Z",
      recentWindow: 8,
    });

    expect(secondResult.portfolioState?.contextSubmissions.filter((submission) => submission.kind === "summary")).toHaveLength(1);
    expect(generateTextCompletionMock).toHaveBeenCalledTimes(1);
    expect(findQuery(secondDb.queries, "engagements", "update")).toBeUndefined();
  });
});
