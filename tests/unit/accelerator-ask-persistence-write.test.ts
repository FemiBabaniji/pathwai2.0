import { describe, expect, it, vi } from "vitest";

const {
  getAskThreadMock,
  revalidateAcceleratorTenantSidebarCountsCacheMock,
} = vi.hoisted(() => ({
  getAskThreadMock: vi.fn(),
  revalidateAcceleratorTenantSidebarCountsCacheMock: vi.fn(),
}));

vi.mock("@/lib/accelerator/ask/persistence-read", () => ({
  getAskThread: getAskThreadMock,
}));

vi.mock("@/lib/server/next-data-cache", () => ({
  revalidateAcceleratorTenantSidebarCountsCache: revalidateAcceleratorTenantSidebarCountsCacheMock,
}));

function buildAnswer() {
  return {
    questionText: "Which founders need support next?",
    intentId: "stale_founders",
    status: "warning" as const,
    title: "Founder support overview",
    scopeSummary: "Across the current operator snapshot",
    freshness: {
      generatedAt: "2026-09-20T12:00:00.000Z",
      label: "Snapshot refreshed within the hour",
      warning: null,
    },
    confidence: {
      label: "high" as const,
      score: 0.88,
      rationale: "Grounded in the latest bounded operator snapshot.",
    },
    blocks: [
      { kind: "paragraph" as const, text: "Northline Carbon Labs needs help with mentor follow-up.", citationIds: [] },
    ],
    executionSteps: [],
    citations: [],
    artifacts: [],
    actions: [],
    generation: {
      mode: "agentic_reviewed" as const,
      provider: "openai",
      model: "gpt-4.1",
      auditId: "audit-1",
    },
    exportData: null,
  };
}

describe("accelerator ask persistence write", () => {
  it("persists Ask answers through the transactional rpc and reloads the thread", async () => {
    const answer = buildAnswer();
    const rpc = vi.fn().mockResolvedValue({
      data: {
        threadId: "thread-1",
        createdThread: true,
      },
      error: null,
    });
    const reloadedThread = {
      thread: {
        id: "thread-1",
        title: answer.title,
        latestQuestionText: answer.questionText,
        latestIntentId: answer.intentId,
        latestStatus: answer.status,
        latestConfidenceLabel: answer.confidence.label,
        latestMessageAt: "2026-09-20T12:00:00.000Z",
        messageCount: 2,
        saved: false,
        exportCount: 0,
        lastExportedAt: null,
        createdAt: "2026-09-20T12:00:00.000Z",
        updatedAt: "2026-09-20T12:00:00.000Z",
      },
      messages: [],
      latestAssistantMessage: null,
    };
    getAskThreadMock.mockResolvedValue(reloadedThread);

    const { persistAskAnswer } = await import("@/lib/accelerator/ask/persistence-write");
    const result = await persistAskAnswer({
      db: { rpc } as never,
      tenantId: "tenant-1",
      userId: "user-1",
      questionText: answer.questionText,
      threadId: null,
      answer,
      latencyMs: 220,
    });

    expect(rpc).toHaveBeenCalledWith("accelerator_persist_ask_answer", {
      p_tenant_id: "tenant-1",
      p_user_id: "user-1",
      p_question_text: answer.questionText,
      p_thread_id: null,
      p_thread_title: answer.questionText,
      p_answer_payload: answer,
      p_serialized_answer_text: "Northline Carbon Labs needs help with mentor follow-up.",
      p_intent_id: answer.intentId,
      p_status: answer.status,
      p_confidence_label: answer.confidence.label,
      p_confidence_score: answer.confidence.score,
      p_scope_summary: answer.scopeSummary,
      p_freshness_label: answer.freshness.label,
      p_freshness_generated_at: answer.freshness.generatedAt,
      p_latency_ms: 220,
      p_export_json: null,
    });
    expect(getAskThreadMock).toHaveBeenCalledWith({
      db: { rpc },
      tenantId: "tenant-1",
      threadId: "thread-1",
    });
    expect(revalidateAcceleratorTenantSidebarCountsCacheMock).toHaveBeenCalledWith("tenant-1");
    expect(result).toBe(reloadedThread);
  });

  it("throws when the transactional rpc fails", async () => {
    const answer = buildAnswer();
    const rpc = vi.fn().mockResolvedValue({
      data: null,
      error: { message: "rpc exploded" },
    });

    const { persistAskAnswer } = await import("@/lib/accelerator/ask/persistence-write");
    await expect(persistAskAnswer({
      db: { rpc } as never,
      tenantId: "tenant-1",
      userId: "user-1",
      questionText: answer.questionText,
      threadId: null,
      answer,
      latencyMs: 220,
    })).rejects.toThrow("rpc exploded");
  });
});
