import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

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
) {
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

function buildThreadDetail(answer: ReturnType<typeof buildAnswer>) {
  const assistantMessage = {
    id: "message-2",
    role: "assistant" as const,
    contentText: "Test block",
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

describe("accelerator ask query route", () => {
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
      tenantId: "tenant-1",
      tenantSlug: "bfn-uoft",
    });
    getAskThreadMock.mockResolvedValue(null);
  });

  it("keeps supported intents on the deterministic ask engine path", async () => {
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

    resolveAskIntentMock.mockReturnValue(resolution);
    buildAskAnswerMock.mockReturnValue(answer);
    persistAskAnswerMock.mockResolvedValue(buildThreadDetail(answer));

    const { POST } = await import("@/app/api/accelerator/ask/query/route");
    const response = await POST(new NextRequest("http://localhost/api/accelerator/ask/query", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        questionText: resolution.queryText,
      }),
    }));

    expect(response.status).toBe(200);
    expect(buildAskAnswerMock).toHaveBeenCalledTimes(1);
    expect(buildAskAgenticAnswerMock).not.toHaveBeenCalled();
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
  });

  it("routes agentic queries through the reviewed agent builder before persistence", async () => {
    const resolution = {
      queryText: "Show me Cohort 7 fundraising momentum",
      normalizedQuery: "show me cohort 7 fundraising momentum",
      intentId: "fundraising_momentum",
      status: "unsupported" as const,
      routing: "agentic" as const,
      routingReason: "deferred fundraising analysis",
      resolutionConfidence: "low" as const,
      title: "Show me Cohort 7 fundraising momentum",
      reason: "Deferred until raise-stage fields are modeled consistently.",
      context: {
        cohortLabel: "7",
      },
      matchedPortalIds: [],
    };
    const answer = buildAnswer("warning", "agentic_reviewed");

    resolveAskIntentMock.mockReturnValue(resolution);
    buildAskAgenticAnswerMock.mockResolvedValue(answer);
    persistAskAnswerMock.mockResolvedValue(buildThreadDetail(answer));

    const { POST } = await import("@/app/api/accelerator/ask/query/route");
    const response = await POST(new NextRequest("http://localhost/api/accelerator/ask/query", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        questionText: resolution.queryText,
      }),
    }));

    expect(response.status).toBe(200);
    expect(buildAskAgenticAnswerMock).toHaveBeenCalledTimes(1);
    expect(buildAskAnswerMock).not.toHaveBeenCalled();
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
  });

  it("returns a forbidden response when a portal owner tries to use Ask", async () => {
    requireAcceleratorAskSlugRequestRoleMock.mockResolvedValue({
      success: false,
      response: new Response(JSON.stringify({
        error: "Forbidden",
        message: "You do not have permission to use Ask AI in this workspace.",
      }), {
        status: 403,
        headers: {
          "content-type": "application/json",
        },
      }),
    });

    const { POST } = await import("@/app/api/accelerator/ask/query/route");
    const response = await POST(new NextRequest("http://localhost/api/accelerator/ask/query", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        questionText: "Who should I meet?",
      }),
    }));

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toMatchObject({
      error: "Forbidden",
    });
    expect(loadOperatorWorkspaceSnapshotMock).not.toHaveBeenCalled();
  });
});
