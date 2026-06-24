import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getDemoAdminClientMock = vi.fn();
const resolvePortalAccessFromBoundaryMock = vi.fn();
const resolvePortalRouteRuntimeBoundaryMock = vi.fn();
const processHospitalityLifecycleEventMock = vi.fn();
const buildHospitalityContextLifecycleEventPayloadMock = vi.fn();

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/portal/access", () => ({
  resolvePortalAccessFromBoundary: resolvePortalAccessFromBoundaryMock,
}));

vi.mock("@/lib/public-runtime/shared/boundary", () => ({
  resolvePortalRouteRuntimeBoundary: resolvePortalRouteRuntimeBoundaryMock,
}));

vi.mock("@/lib/hospitality/projector/process-lifecycle-event", () => ({
  processHospitalityLifecycleEvent: processHospitalityLifecycleEventMock,
}));

vi.mock("@/lib/hospitality/projector/event-payloads", () => ({
  buildHospitalityContextLifecycleEventPayload: buildHospitalityContextLifecycleEventPayloadMock,
}));

function createDb(args: {
  rooms: Array<{ id: string; key: string; visibility: string | null }>;
}) {
  return {
    from(table: string) {
      if (table === "engagement_rooms") {
        const filters = new Map<string, unknown>();

        return {
          select() {
            return this;
          },
          eq(column: string, value: unknown) {
            filters.set(column, value);
            return this;
          },
          order() {
            return Promise.resolve({ data: args.rooms, error: null });
          },
          single() {
            const roomKey = filters.get("key");
            const room = args.rooms.find((entry) => entry.key === roomKey) ?? null;
            return Promise.resolve({ data: room, error: null });
          },
        };
      }

      if (table === "engagement_blocks") {
        throw new Error("engagement_blocks should not be touched when no writable client-edit room exists");
      }

      throw new Error(`unexpected table ${table}`);
    },
    rpc() {
      throw new Error("rpc should not be touched when no writable client-edit room exists");
    },
  };
}

describe("portal context route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    resolvePortalRouteRuntimeBoundaryMock.mockResolvedValue({
      ok: true,
      boundary: {
        descriptor: { runtimeFamily: "hospitality" },
        engagementId: "eng-1",
        tenantId: "tenant-1",
        canonicalPagePath: "/portal/demo?token=share-token",
        canonicalApiPath: "/api/portal/demo/context?token=share-token",
      },
      response: null,
    });
    resolvePortalAccessFromBoundaryMock.mockResolvedValue({
      ok: true,
      engagement: {
        id: "eng-1",
        tenant_id: "tenant-1",
      },
    });
  });

  it("fails closed when no client-edit room exists", async () => {
    getDemoAdminClientMock.mockReturnValue(createDb({
      rooms: [
        { id: "room-1", key: "scope", visibility: "client_view" },
      ],
    }));

    const { POST } = await import("@/app/api/portal/[slug]/context/route");
    const response = await POST(new NextRequest("http://localhost/api/portal/demo/context", {
      method: "POST",
      headers: {
        host: "localhost",
      },
      body: JSON.stringify({
        token: "share-token",
        content: "Here is our latest update",
      }),
    }), {
      params: Promise.resolve({ slug: "demo" }),
    });

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toEqual({
      error: "This portal is not configured for client context input",
    });
    expect(processHospitalityLifecycleEventMock).not.toHaveBeenCalled();
    expect(buildHospitalityContextLifecycleEventPayloadMock).not.toHaveBeenCalled();
  });
});
