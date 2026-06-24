import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildAcceleratorPublishedSnapshot } from "./tenant-portfolio-index.fixtures";
import { createSupabaseMock } from "../helpers/supabase";

const {
  resolvePortalRouteRuntimeBoundaryMock,
  resolveAcceleratorPublicAccessFromBoundaryMock,
  runAcceleratorPortalRuntimeAssistantMock,
  generateTextEmbeddingMock,
} = vi.hoisted(() => ({
  resolvePortalRouteRuntimeBoundaryMock: vi.fn(),
  resolveAcceleratorPublicAccessFromBoundaryMock: vi.fn(),
  runAcceleratorPortalRuntimeAssistantMock: vi.fn(),
  generateTextEmbeddingMock: vi.fn(),
}));

vi.mock("@/lib/public-runtime/shared/boundary", () => ({
  resolvePortalRouteRuntimeBoundary: resolvePortalRouteRuntimeBoundaryMock,
}));

vi.mock("@/lib/accelerator/public-access", () => ({
  resolveAcceleratorPublicAccessFromBoundary: resolveAcceleratorPublicAccessFromBoundaryMock,
}));

vi.mock("@/lib/portal-ai/runtime/accelerator/assistant", () => ({
  runAcceleratorPortalRuntimeAssistant: runAcceleratorPortalRuntimeAssistantMock,
}));

vi.mock("@/lib/ai/embeddings", () => ({
  generateTextEmbedding: generateTextEmbeddingMock,
  resolveOpenAiEmbeddingModel: vi.fn(() => "text-embedding-3-small"),
  resolveOpenAiEmbeddingDimension: vi.fn(() => 1536),
}));

describe("accelerator portal assistant route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    resolvePortalRouteRuntimeBoundaryMock.mockResolvedValue({
      ok: true,
      boundary: {
        engagementId: "portal-1",
      },
    });
    resolveAcceleratorPublicAccessFromBoundaryMock.mockResolvedValue({
      ok: true,
      accessMode: "tenant_member",
      participant: null,
      tenantRole: "admin",
      engagement: {
        id: "portal-1",
        tenant_id: "tenant-1",
      },
    });
    runAcceleratorPortalRuntimeAssistantMock.mockResolvedValue({
      answer: "Your recent note focused on clinic operator intros.",
      provider: "openai",
      model: "gpt-4o-mini",
      memberSuggestionMessage: null,
      memberSuggestions: [],
      memberSuggestionStatus: "not_requested",
      sourceContextIncluded: false,
      sourcesUsed: [],
      connectionSuggestionCount: 0,
      connectionSuggestions: [],
    });
    generateTextEmbeddingMock.mockResolvedValue([0.8, 0.1, 0.2]);
  });

  it("rebuilds assistant context ledger from the live published snapshot portfolio state", async () => {
    const snapshot = buildAcceleratorPublishedSnapshot({
      startupName: "Sora Health",
      founderName: "Naomi Clarke",
    });
    snapshot.acceleratorDataPack = {
      ...snapshot.acceleratorDataPack,
      contextLedger: [],
    };
    snapshot.portfolioState = {
      provenance: {},
      latestActivity: [],
      contextSubmissions: [
        {
          id: "submission-1",
          portalId: "portal-1",
          actorId: "founder-1",
          actorType: "founder",
          kind: "context",
          widgetId: "open_to",
          text: "Keep this in AI only context. Prioritize mentors and founders with clinic operator distribution experience.",
          fileRef: null,
          metadata: {
            visibilityScope: "ai_only",
          },
          createdAt: "2026-05-11T11:00:00.000Z",
        },
      ],
      proposals: [
        {
          id: "proposal-1",
          portalId: "portal-1",
          widgetIds: ["open_to"],
          sourceSubmissionId: "submission-1",
          summary: "Internal founder context captured.",
          inputKind: "context",
          changes: [],
          status: "proposed",
          metadata: {
            visibilityScope: "ai_only",
          },
          createdAt: "2026-05-11T11:00:00.000Z",
          confirmedAt: null,
        },
      ],
      matchFeedback: [],
      documentProcessing: {},
    };

    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            id: "portal-1",
            tenant_id: "tenant-1",
            portal_template_version_id: "template-v1",
            published_runtime_family: "accelerator",
            published_runtime_json: snapshot,
            published_runtime_updated_at: "2026-05-11T11:00:05.000Z",
          },
          error: null,
        };
      }

      if (state.table === "tenants" && state.action === "select") {
        return {
          data: {
            slug: "bfn-uoft",
          },
          error: null,
        };
      }

      return {
        data: null,
        error: null,
      };
    });

    const { postAcceleratorPortalAssistantRoute } = await import("@/lib/portal-ai/runtime/accelerator/assistant-route");
    const request = new NextRequest("http://localhost/api/t/portal/sora-health/assistant", {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({
        messages: [
          {
            role: "user",
            content: "What note did I add for AI only use?",
          },
        ],
      }),
    });

    const response = await postAcceleratorPortalAssistantRoute({
      db: db as never,
      request,
      params: Promise.resolve({ slug: "sora-health" }),
    });

    expect(response.status).toBe(200);
    expect(runAcceleratorPortalRuntimeAssistantMock).toHaveBeenCalledWith(expect.objectContaining({
      tenantRole: "admin",
      includeIndexedDocuments: true,
      queryEmbedding: [0.8, 0.1, 0.2],
      dataPack: expect.objectContaining({
        contextLedger: [
          expect.objectContaining({
            submissionId: "submission-1",
            visibilityScope: "ai_only",
            note: "Keep this in AI only context. Prioritize mentors and founders with clinic operator distribution experience.",
            proposalSummary: "Internal founder context captured.",
          }),
        ],
      }),
    }));
  }, 15000);

  it("filters stored-gated portfolio context from the public assistant data pack", async () => {
    const snapshot = buildAcceleratorPublishedSnapshot({
      startupName: "Sora Health",
      founderName: "Naomi Clarke",
    });
    snapshot.acceleratorDataPack = {
      ...snapshot.acceleratorDataPack,
      contextLedger: [
        {
          id: "stale-entry",
          submittedAt: "2026-05-11T11:00:00.000Z",
          visibilityScope: "private_to_pathwai",
          note: "This stale stored-gated entry should be replaced.",
        },
      ],
    };
    snapshot.portfolioState = {
      provenance: {
        "networkIntent.openTo": {
          source: "ai_enrichment",
          trustTier: "stored_gated",
          requiredScopes: ["operator:internal_notes"],
          updatedAt: "2026-05-11T11:00:00.000Z",
        },
      },
      latestActivity: [
        {
          summary: "Founder saved internal Pathwai context.",
          at: "2026-05-11T11:00:00.000Z",
          source: "founder_portal_update",
          trustTier: "stored_gated",
          requiredScopes: ["operator:internal_notes"],
          widgetId: "open_to",
        },
      ],
      contextSubmissions: [
        {
          id: "submission-private-1",
          portalId: "portal-1",
          actorId: "founder-1",
          actorType: "founder",
          kind: "update",
          widgetId: "open_to",
          text: "Private Pathwai note about clinic operator intros.",
          fileRef: null,
          metadata: {
            visibilityScope: "private_to_pathwai",
            sourceTrustTier: "stored_gated",
            requiredScopes: ["operator:internal_notes"],
          },
          createdAt: "2026-05-11T11:00:00.000Z",
        },
      ],
      proposals: [
        {
          id: "proposal-private-1",
          portalId: "portal-1",
          widgetIds: ["open_to"],
          sourceSubmissionId: "submission-private-1",
          summary: "Internal only proposal.",
          inputKind: "update",
          changes: [
            {
              draftKey: "openToSelections",
              canonicalPath: "networkIntent.openTo",
              widgetId: "open_to",
              previousValue: "Mentors",
              proposedValue: "Clinic operators",
            },
          ],
          status: "proposed",
          metadata: {
            visibilityScope: "private_to_pathwai",
            sourceTrustTier: "stored_gated",
            requiredScopes: ["operator:internal_notes"],
          },
          createdAt: "2026-05-11T11:00:00.000Z",
          confirmedAt: null,
        },
      ],
      matchFeedback: [],
      documentProcessing: {},
    };

    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            id: "portal-1",
            tenant_id: "tenant-1",
            portal_template_version_id: "template-v1",
            published_runtime_family: "accelerator",
            published_runtime_json: snapshot,
            published_runtime_updated_at: "2026-05-11T11:00:05.000Z",
          },
          error: null,
        };
      }

      if (state.table === "tenants" && state.action === "select") {
        return {
          data: {
            slug: "bfn-uoft",
          },
          error: null,
        };
      }

      return {
        data: null,
        error: null,
      };
    });

    const { postAcceleratorPortalAssistantRoute } = await import("@/lib/portal-ai/runtime/accelerator/assistant-route");
    const request = new NextRequest("http://localhost/api/t/portal/sora-health/assistant", {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({
        messages: [
          {
            role: "user",
            content: "What private internal note did I add?",
          },
        ],
      }),
    });

    const response = await postAcceleratorPortalAssistantRoute({
      db: db as never,
      request,
      params: Promise.resolve({ slug: "sora-health" }),
    });

    expect(response.status).toBe(200);
    expect(runAcceleratorPortalRuntimeAssistantMock).toHaveBeenCalledWith(expect.objectContaining({
      dataPack: expect.objectContaining({
        contextLedger: [],
      }),
    }));
  });

  it("blocks share-link viewers from using the accelerator portal assistant", async () => {
    resolveAcceleratorPublicAccessFromBoundaryMock.mockResolvedValue({
      ok: true,
      accessMode: "token",
      participant: null,
      tenantRole: null,
      engagement: {
        id: "portal-1",
        tenant_id: "tenant-1",
      },
    });

    const db = createSupabaseMock(() => ({
      data: null,
      error: null,
    }));

    const { postAcceleratorPortalAssistantRoute } = await import("@/lib/portal-ai/runtime/accelerator/assistant-route");
    const request = new NextRequest("http://localhost/api/t/portal/sora-health/assistant?token=share-token", {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({
        messages: [
          {
            role: "user",
            content: "Summarize the Pathwai spec document.",
          },
        ],
      }),
    });

    const response = await postAcceleratorPortalAssistantRoute({
      db: db as never,
      request,
      params: Promise.resolve({ slug: "sora-health" }),
    });

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toMatchObject({
      error: "The accelerator assistant is available only to tenant members/operators and the portal owner.",
    });
    expect(runAcceleratorPortalRuntimeAssistantMock).not.toHaveBeenCalled();
  });

  it("allows the portal owner assistant to use indexed document context", async () => {
    resolveAcceleratorPublicAccessFromBoundaryMock.mockResolvedValue({
      ok: true,
      accessMode: "participant",
      participant: {
        id: "participant-1",
        role: "client_contact",
      },
      tenantRole: null,
      engagement: {
        id: "portal-1",
        tenant_id: "tenant-1",
      },
    });

    const snapshot = buildAcceleratorPublishedSnapshot({
      startupName: "Sora Health",
      founderName: "Naomi Clarke",
    });
    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            id: "portal-1",
            tenant_id: "tenant-1",
            portal_template_version_id: "template-v1",
            published_runtime_family: "accelerator",
            published_runtime_json: snapshot,
            published_runtime_updated_at: "2026-05-11T11:00:05.000Z",
          },
          error: null,
        };
      }

      if (state.table === "tenants" && state.action === "select") {
        return {
          data: {
            slug: "bfn-uoft",
          },
          error: null,
        };
      }

      return {
        data: null,
        error: null,
      };
    });

    const { postAcceleratorPortalAssistantRoute } = await import("@/lib/portal-ai/runtime/accelerator/assistant-route");
    const request = new NextRequest("http://localhost/api/t/portal/sora-health/assistant", {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({
        messages: [
          {
            role: "user",
            content: "What is in the Pathwai spec document?",
          },
        ],
      }),
    });

    const response = await postAcceleratorPortalAssistantRoute({
      db: db as never,
      request,
      params: Promise.resolve({ slug: "sora-health" }),
    });

    expect(response.status).toBe(200);
    expect(runAcceleratorPortalRuntimeAssistantMock).toHaveBeenCalledWith(expect.objectContaining({
      tenantRole: null,
      includeIndexedDocuments: true,
    }));
  });
});
