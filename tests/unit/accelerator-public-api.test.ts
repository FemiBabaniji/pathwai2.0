import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock } from "../helpers/supabase";
import { buildAcceleratorPublishedSnapshot } from "./tenant-portfolio-index.fixtures";

const {
  loadPublishedAcceleratorPortalRuntimeByEngagementIdMock,
  resolveAcceleratorPublicAccessFromBoundaryMock,
  resolvePortalRouteRuntimeBoundaryMock,
} = vi.hoisted(() => ({
  loadPublishedAcceleratorPortalRuntimeByEngagementIdMock: vi.fn(),
  resolveAcceleratorPublicAccessFromBoundaryMock: vi.fn(),
  resolvePortalRouteRuntimeBoundaryMock: vi.fn(),
}));

vi.mock("@/lib/accelerator/published-runtime", () => ({
  loadPublishedAcceleratorPortalRuntimeByEngagementId: loadPublishedAcceleratorPortalRuntimeByEngagementIdMock,
}));

vi.mock("@/lib/accelerator/public-access", () => ({
  resolveAcceleratorPublicAccessFromBoundary: resolveAcceleratorPublicAccessFromBoundaryMock,
}));

vi.mock("@/lib/public-runtime/shared/boundary", () => ({
  resolvePortalRouteRuntimeBoundary: resolvePortalRouteRuntimeBoundaryMock,
}));

vi.mock("@/lib/portal-ai/runtime/accelerator/assistant-route", () => ({
  postAcceleratorPortalAssistantRoute: vi.fn(),
}));

describe("accelerator public api", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("reuses a resolved public boundary during portal page preload", async () => {
    const db = createSupabaseMock(async (state) => {
      if (state.table === "engagement_events" && state.action === "select") {
        return {
          data: [{
            event_type: "portal_updated",
            payload: {
              summary: "Latest traction metrics were updated.",
            },
            created_at: "2026-05-10T12:00:00.000Z",
          }],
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

      return { data: null, error: null };
    }) as never;

    resolveAcceleratorPublicAccessFromBoundaryMock.mockResolvedValue({
      ok: true,
      accessMode: "token",
      participant: null,
      tenantRole: null,
      engagement: {
        id: "eng-1",
        slug: "atlas-health",
        name: "Atlas Health",
        tenant_id: "tenant-1",
      },
    });
    loadPublishedAcceleratorPortalRuntimeByEngagementIdMock.mockResolvedValue({
      data: {
        publishedSnapshot: buildAcceleratorPublishedSnapshot({
          startupName: "Atlas Health",
          founderName: "Atlas Founder",
        }),
      },
      error: null,
    });

    const { preloadAcceleratorPortalPageEngagement } = await import("@/lib/accelerator/public-api");
    const engagement = await preloadAcceleratorPortalPageEngagement({
      db,
      slug: "atlas-health",
      token: "share-token",
      pathname: "/t/portal/atlas-health",
      hostname: "bfn.example.com",
      resolvedBoundary: {
        ok: true,
        descriptor: {
          runtimeFamily: "accelerator",
        },
        engagementId: "eng-1",
        tenantId: "tenant-1",
        canonicalPagePath: "/t/portal/atlas-health?token=share-token",
        canonicalApiPath: "/api/t/portal/atlas-health?token=share-token",
        metrics: {
          engagementLookupMs: 2,
          descriptorResolutionMs: 1,
          totalMs: 3,
          descriptorResolutionCount: 1,
        },
      },
    });

    expect(resolvePortalRouteRuntimeBoundaryMock).not.toHaveBeenCalled();
    expect(resolveAcceleratorPublicAccessFromBoundaryMock).toHaveBeenCalledWith(expect.objectContaining({
      token: "share-token",
    }));
    expect(loadPublishedAcceleratorPortalRuntimeByEngagementIdMock).toHaveBeenCalledWith({
      db,
      engagementId: "eng-1",
    });
    expect(engagement).toMatchObject({
      id: "eng-1",
      slug: "atlas-health",
      tenantSlug: "bfn-uoft",
      latestChanges: ["Latest traction metrics were updated."],
      assistantAllowed: false,
      acceleratorCanvas: {
        directoryHref: "/t/portal/atlas-health/directory?token=share-token",
      },
    });
  });
});
