import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AskAnswerPayload } from "@/lib/accelerator/ask";

const buildAskAnswerMock = vi.fn();
const buildAskAgenticAnswerMock = vi.fn();
const getAskThreadMock = vi.fn();
const persistAskAnswerMock = vi.fn();
const resolveAskIntentMock = vi.fn();
const loadOperatorWorkspaceSnapshotMock = vi.fn();
const getDemoAdminClientMock = vi.fn();
const requireAcceleratorAskSlugRequestRoleMock = vi.fn();
const resolveAcceleratorUserFieldScopesMock = vi.fn();
const loadAcceleratorTenantProductConfigMock = vi.fn();

vi.mock("@/lib/accelerator/ask", () => ({
  buildAskAnswer: buildAskAnswerMock,
  buildAskAgenticAnswer: buildAskAgenticAnswerMock,
  getAskThread: getAskThreadMock,
  persistAskAnswer: persistAskAnswerMock,
  resolveAskIntent: resolveAskIntentMock,
}));

vi.mock("@/lib/accelerator/operator-workspace/load", () => ({
  loadOperatorWorkspaceSnapshot: loadOperatorWorkspaceSnapshotMock,
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/accelerator/access", () => ({
  requireAcceleratorAskSlugRequestRole: requireAcceleratorAskSlugRequestRoleMock,
}));

vi.mock("@/lib/accelerator/field-scope-access", () => ({
  resolveAcceleratorUserFieldScopes: resolveAcceleratorUserFieldScopesMock,
}));

vi.mock("@/lib/accelerator/productization/tenant-product-config-load", () => ({
  loadAcceleratorTenantProductConfig: loadAcceleratorTenantProductConfigMock,
}));

function buildAnswer(
  status: "supported" | "unsupported" | "warning",
  mode: "deterministic" | "llm_fallback" | "agentic_reviewed",
): AskAnswerPayload {
  return {
    questionText: "Test question",
    intentId: status === "supported" ? "stale_founders" : "fundraising_momentum",
    status,
    title: "Test question",
    scopeSummary: "Test scope",
    freshness: {
      generatedAt: "2026-05-05T12:00:00.000Z",
      label: "Snapshot refreshed within the hour",
      warning: null,
    },
    confidence: {
      label: "medium" as const,
      score: 0.62,
      rationale: "Test confidence",
    },
    blocks: [
      {
        kind: "paragraph" as const,
        text: "Test block",
        citationIds: [],
      },
    ],
    executionSteps: [],
    citations: [],
    artifacts: [],
    actions: [],
    generation: {
      mode,
      provider: mode === "deterministic" ? null : "openai",
      model: mode === "deterministic" ? null : "gpt-4o-mini",
      auditId: mode === "deterministic" ? null : "audit-1",
    },
    exportData: null,
  };
}

function buildThreadDetail(answer: AskAnswerPayload) {
  const assistantMessage = {
    id: "message-2",
    role: "assistant" as const,
    contentText: answer.blocks.map((block) => block.text).join("\n\n"),
    questionText: answer.questionText,
    resolvedIntentId: answer.intentId,
    answerStatus: answer.status,
    confidenceLabel: answer.confidence.label,
    confidenceScore: answer.confidence.score,
    scopeSummary: answer.scopeSummary,
    freshnessLabel: answer.freshness.label,
    freshnessGeneratedAt: answer.freshness.generatedAt,
    latencyMs: 120,
    answerPayload: answer,
    exportData: null,
    createdAt: "2026-05-05T12:00:00.000Z",
    updatedAt: "2026-05-05T12:00:00.000Z",
  };

  return {
    thread: {
      id: "thread-1",
      title: "Test question",
      latestQuestionText: answer.questionText,
      latestIntentId: answer.intentId,
      latestStatus: answer.status,
      latestConfidenceLabel: answer.confidence.label,
      latestMessageAt: "2026-05-05T12:00:00.000Z",
      messageCount: 2,
      saved: false,
      exportCount: 0,
      lastExportedAt: null,
      createdAt: "2026-05-05T12:00:00.000Z",
      updatedAt: "2026-05-05T12:00:00.000Z",
    },
    messages: [
      {
        id: "message-1",
        role: "user" as const,
        contentText: answer.questionText,
        questionText: answer.questionText,
        resolvedIntentId: null,
        answerStatus: null,
        confidenceLabel: null,
        confidenceScore: null,
        scopeSummary: null,
        freshnessLabel: null,
        freshnessGeneratedAt: null,
        latencyMs: null,
        answerPayload: null,
        exportData: null,
        createdAt: "2026-05-05T12:00:00.000Z",
        updatedAt: "2026-05-05T12:00:00.000Z",
      },
      assistantMessage,
    ],
    latestAssistantMessage: assistantMessage,
  };
}

async function readStreamEvents(response: Response) {
  const reader = response.body?.getReader();
  expect(reader).toBeTruthy();

  const decoder = new TextDecoder();
  let buffer = "";
  const events: Array<Record<string, unknown>> = [];

  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");

    let boundaryIndex = buffer.indexOf("\n\n");
    while (boundaryIndex !== -1) {
      const chunk = buffer.slice(0, boundaryIndex);
      buffer = buffer.slice(boundaryIndex + 2);

      const data = chunk
        .split("\n")
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5).trimStart())
        .join("\n");

      if (data) {
        events.push(JSON.parse(data) as Record<string, unknown>);
      }

      boundaryIndex = buffer.indexOf("\n\n");
    }
  }

  return events;
}

describe("accelerator ask query stream route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    requireAcceleratorAskSlugRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: { id: "tenant-1" },
        user: { id: "user-1" },
        tenantRole: "admin",
        isPlatformAdmin: false,
      },
    });
    getDemoAdminClientMock.mockReturnValue({ ok: true });
    loadAcceleratorTenantProductConfigMock.mockResolvedValue({ rbac: null });
    resolveAcceleratorUserFieldScopesMock.mockResolvedValue(["operator:internal_notes"]);
    loadOperatorWorkspaceSnapshotMock.mockResolvedValue({
      generatedAt: "2026-05-05T12:00:00.000Z",
      founderDetails: [{ id: "founder-1" }, { id: "founder-2" }],
      mentors: [{ id: "mentor-1" }],
      tenantId: "tenant-1",
      tenantSlug: "bfn-uoft",
    });
    getAskThreadMock.mockResolvedValue(null);
  });

  it("streams deterministic Ask runs in the expected order", async () => {
    const resolution = {
      queryText: "Which founders have stale profiles right now?",
      normalizedQuery: "which founders have stale profiles right now",
      intentId: "stale_founders",
      status: "supported" as const,
      routing: "deterministic" as const,
      routingReason: "single curated intent match",
      resolutionConfidence: "high" as const,
      title: "Which founders have stale profiles right now?",
      context: {},
      matchedPortalIds: [],
    };
    const answer = {
      ...buildAnswer("supported", "deterministic"),
      executionSteps: [
        {
          id: "scope",
          label: "Loaded founders in scope from the operator snapshot",
          countLabel: "12 founders",
        },
        {
          id: "filter",
          label: "Checked investor-open and fundraising-support signals",
          countLabel: "6 founders",
        },
      ],
    };

    resolveAskIntentMock.mockReturnValue(resolution);
    buildAskAnswerMock.mockReturnValue(answer);
    persistAskAnswerMock.mockResolvedValue(buildThreadDetail(answer));

    const { POST } = await import("@/app/api/accelerator/ask/query/stream/route");
    const response = await POST(new NextRequest("http://localhost/api/accelerator/ask/query/stream", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        questionText: resolution.queryText,
      }),
    }));

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/event-stream");

    const events = await readStreamEvents(response);
    expect(events.map((event) => event.type)).toEqual([
      "start",
      "snapshot_loaded",
      "step_started",
      "step_completed",
      "step_started",
      "step_completed",
      "answer_block",
      "actions",
      "complete",
    ]);
    expect(events.at(2)).toMatchObject({
      type: "step_started",
      step: { id: "scope" },
    });
    expect(events.at(4)).toMatchObject({
      type: "step_started",
      step: { id: "filter" },
    });
    expect(loadOperatorWorkspaceSnapshotMock).toHaveBeenCalledWith({
      db: { ok: true },
      tenantId: "tenant-1",
      tenantRole: "admin",
      includeAllScopes: false,
      founderProfileAuthority: "published_snapshot",
      viewer: {
        scopes: ["operator:internal_notes"],
      },
    });
    expect(persistAskAnswerMock).toHaveBeenCalledWith(expect.objectContaining({
      answer,
    }));
  }, 10_000);

  it("streams llm fallback answers from the reviewed agent path", async () => {
    const resolution = {
      queryText: "Show me Cohort 7 fundraising momentum",
      normalizedQuery: "show me cohort 7 fundraising momentum",
      intentId: "fundraising_momentum",
      status: "unsupported" as const,
      routing: "agentic" as const,
      routingReason: "fallback over bounded evidence",
      resolutionConfidence: "low" as const,
      title: "Show me Cohort 7 fundraising momentum",
      context: { cohortLabel: "7" },
      matchedPortalIds: [],
    };
    const answer = {
      ...buildAnswer("warning", "llm_fallback"),
      executionSteps: [
        {
          id: "fallback-review",
          label: "Reviewed bounded evidence for a fallback answer",
          detail: "openai:gpt-4o-mini",
          countLabel: "2 refs",
        },
      ],
      actions: [
        {
          id: "open-directory",
          label: "Open directory",
          href: "/directory",
          tone: "secondary" as const,
        },
      ],
    };

    resolveAskIntentMock.mockReturnValue(resolution);
    buildAskAgenticAnswerMock.mockResolvedValue(answer);
    persistAskAnswerMock.mockResolvedValue(buildThreadDetail(answer));

    const { POST } = await import("@/app/api/accelerator/ask/query/stream/route");
    const response = await POST(new NextRequest("http://localhost/api/accelerator/ask/query/stream", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        questionText: resolution.queryText,
      }),
    }));

    const events = await readStreamEvents(response);
    expect(events.map((event) => event.type)).toEqual([
      "start",
      "snapshot_loaded",
      "step_completed",
      "answer_block",
      "actions",
      "complete",
    ]);
    expect(events.at(2)).toMatchObject({
      type: "step_completed",
      step: { id: "fallback-review", countLabel: "2 refs" },
    });
    expect(events.at(4)).toMatchObject({
      type: "actions",
      actions: [{ id: "open-directory" }],
    });
    expect(loadOperatorWorkspaceSnapshotMock).toHaveBeenCalledWith({
      db: { ok: true },
      tenantId: "tenant-1",
      tenantRole: "admin",
      includeAllScopes: false,
      founderProfileAuthority: "published_snapshot",
      viewer: {
        scopes: ["operator:internal_notes"],
      },
    });
  });

  it("streams live agentic callbacks without duplicating steps", async () => {
    const resolution = {
      queryText: "Which founders have stale profiles and need mentor recommendations?",
      normalizedQuery: "which founders have stale profiles and need mentor recommendations",
      intentId: "stale_founders",
      status: "unsupported" as const,
      routing: "agentic" as const,
      routingReason: "multi-intent founder support question",
      resolutionConfidence: "low" as const,
      title: "Ambiguous founder support question",
      context: {},
      matchedPortalIds: [],
    };
    const answer = {
      ...buildAnswer("warning", "agentic_reviewed"),
      blocks: [
        {
          kind: "paragraph" as const,
          text: "Two founders need support.",
          citationIds: [],
        },
      ],
      actions: [
        {
          id: "open-ask",
          label: "Stay in Ask",
          href: "/ask",
          tone: "primary" as const,
        },
      ],
    };

    resolveAskIntentMock.mockReturnValue(resolution);
    buildAskAgenticAnswerMock.mockImplementation(async ({ callbacks }) => {
      callbacks?.onStepStarted?.({
        id: "planner",
        specialist: "planner",
        label: "Planned a reviewed Ask run",
        detail: "openai:gpt-4o-mini",
        countLabel: "1 retrieval pass",
      });
      callbacks?.onStepCompleted?.({
        id: "planner",
        specialist: "planner",
        label: "Planned a reviewed Ask run",
        detail: "openai:gpt-4o-mini",
        countLabel: "1 retrieval pass",
        durationMs: 120,
      });
      callbacks?.onAnswerBlock?.(answer.blocks[0], 0);
      callbacks?.onActions?.(answer.actions);
      return answer;
    });
    persistAskAnswerMock.mockResolvedValue(buildThreadDetail(answer));

    const { POST } = await import("@/app/api/accelerator/ask/query/stream/route");
    const response = await POST(new NextRequest("http://localhost/api/accelerator/ask/query/stream", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        questionText: resolution.queryText,
      }),
    }));

    const events = await readStreamEvents(response);
    expect(events.map((event) => event.type)).toEqual([
      "start",
      "snapshot_loaded",
      "step_started",
      "step_completed",
      "answer_block",
      "actions",
      "complete",
    ]);
    expect(events.filter((event) => event.type === "step_completed")).toHaveLength(1);
    expect(events.at(5)).toMatchObject({
      type: "actions",
      actions: [{ id: "open-ask" }],
    });
  });

  it("emits an error event and skips persistence when the Ask build fails", async () => {
    const resolution = {
      queryText: "Which founders have stale profiles right now?",
      normalizedQuery: "which founders have stale profiles right now",
      intentId: "stale_founders",
      status: "supported" as const,
      routing: "deterministic" as const,
      routingReason: "single curated intent match",
      resolutionConfidence: "high" as const,
      title: "Which founders have stale profiles right now?",
      context: {},
      matchedPortalIds: [],
    };

    resolveAskIntentMock.mockReturnValue(resolution);
    buildAskAnswerMock.mockImplementation(() => {
      throw new Error("Boom");
    });

    const { POST } = await import("@/app/api/accelerator/ask/query/stream/route");
    const response = await POST(new NextRequest("http://localhost/api/accelerator/ask/query/stream", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        questionText: resolution.queryText,
      }),
    }));

    const events = await readStreamEvents(response);
    expect(events.map((event) => event.type)).toEqual([
      "start",
      "snapshot_loaded",
      "error",
    ]);
    expect(events.at(-1)).toMatchObject({
      type: "error",
      message: "Boom",
    });
    expect(persistAskAnswerMock).not.toHaveBeenCalled();
  });

  it("stops before persistence when the client aborts the stream", async () => {
    const resolution = {
      queryText: "Which founders have stale profiles right now?",
      normalizedQuery: "which founders have stale profiles right now",
      intentId: "stale_founders",
      status: "supported" as const,
      routing: "deterministic" as const,
      routingReason: "single curated intent match",
      resolutionConfidence: "high" as const,
      title: "Which founders have stale profiles right now?",
      context: {},
      matchedPortalIds: [],
    };
    const answer = buildAnswer("supported", "deterministic");
    const abortController = new AbortController();

    resolveAskIntentMock.mockReturnValue(resolution);
    buildAskAnswerMock.mockImplementation(() => {
      abortController.abort();
      return answer;
    });

    const { POST } = await import("@/app/api/accelerator/ask/query/stream/route");
    const response = await POST(new NextRequest(new Request("http://localhost/api/accelerator/ask/query/stream", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        questionText: resolution.queryText,
      }),
      signal: abortController.signal,
    })));

    const events = await readStreamEvents(response);
    expect(events.map((event) => event.type)).toEqual([
      "start",
      "snapshot_loaded",
    ]);
    expect(persistAskAnswerMock).not.toHaveBeenCalled();
  });
});
