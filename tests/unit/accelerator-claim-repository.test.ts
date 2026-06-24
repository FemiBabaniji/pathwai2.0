import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock } from "../helpers/supabase";

const {
  createClientMock,
  getPortalServiceRoleDbMock,
  loadPublishedAcceleratorPortalRuntimeByEngagementIdMock,
  resolveAcceleratorPortalAccessFromBoundaryMock,
  resolvePortalRouteRuntimeBoundaryMock,
} = vi.hoisted(() => ({
  createClientMock: vi.fn(),
  getPortalServiceRoleDbMock: vi.fn(),
  loadPublishedAcceleratorPortalRuntimeByEngagementIdMock: vi.fn(),
  resolveAcceleratorPortalAccessFromBoundaryMock: vi.fn(),
  resolvePortalRouteRuntimeBoundaryMock: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: createClientMock,
}));

vi.mock("@/lib/public-runtime/shared/boundary", () => ({
  getPortalServiceRoleDb: getPortalServiceRoleDbMock,
  resolvePortalRouteRuntimeBoundary: resolvePortalRouteRuntimeBoundaryMock,
}));

vi.mock("@/lib/portal/accelerator-access", () => ({
  resolveAcceleratorPortalAccessFromBoundary: resolveAcceleratorPortalAccessFromBoundaryMock,
}));

vi.mock("@/lib/accelerator/published-runtime", () => ({
  loadPublishedAcceleratorPortalRuntimeByEngagementId:
    loadPublishedAcceleratorPortalRuntimeByEngagementIdMock,
}));

describe("accelerator claim repository", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("saves founder portal access without auto-creating a tenant membership row", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "engagement_participants" && state.action === "select") {
        return { data: null, error: null };
      }

      if (state.table === "engagement_participants" && state.action === "insert") {
        return {
          data: {
            id: "participant-1",
          },
          error: null,
        };
      }

      if (state.table === "client_contacts" && state.action === "select") {
        return { data: null, error: null };
      }

      return { data: null, error: null };
    });

    getPortalServiceRoleDbMock.mockReturnValue(db);
    createClientMock.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: "founder-user-1",
              email: "founder@example.com",
              user_metadata: {
                full_name: "Founder Example",
              },
            },
          },
          error: null,
        }),
      },
    });
    resolvePortalRouteRuntimeBoundaryMock.mockResolvedValue({
      ok: true,
      boundary: {
        descriptor: {
          runtimeFamily: "accelerator",
        },
      },
    });
    resolveAcceleratorPortalAccessFromBoundaryMock.mockResolvedValue({
      ok: true,
      engagement: {
        id: "eng-1",
        owner_id: "owner-1",
        client_id: "client-1",
      },
    });
    loadPublishedAcceleratorPortalRuntimeByEngagementIdMock.mockResolvedValue({
      data: {
        publishedSnapshot: {},
      },
      error: null,
    });

    const { POST } = await import("@/lib/public-runtime/accelerator/claim-repository");
    const response = await POST(
      new NextRequest("http://localhost/api/t/portal/sora-health/claim", {
        method: "POST",
        body: JSON.stringify({ token: "share-token-1" }),
        headers: {
          "content-type": "application/json",
        },
      }),
      {
        params: Promise.resolve({ slug: "sora-health" }),
      },
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      success: true,
      alreadySaved: false,
    });
    expect(db.queries.some((query) => query.table === "tenant_members")).toBe(false);
  });
});
