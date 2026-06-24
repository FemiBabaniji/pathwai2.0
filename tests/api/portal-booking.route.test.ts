import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getDemoAdminClientMock = vi.fn();
const resolvePortalAccessFromBoundaryMock = vi.fn();
const resolvePortalRouteRuntimeBoundaryMock = vi.fn();
const appendCustomerLifecycleActionMock = vi.fn();

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/portal/access", () => ({
  resolvePortalAccessFromBoundary: resolvePortalAccessFromBoundaryMock,
}));

vi.mock("@/lib/public-runtime/shared/boundary", () => ({
  resolvePortalRouteRuntimeBoundary: resolvePortalRouteRuntimeBoundaryMock,
}));

vi.mock("@/lib/hospitality/services/append-customer-lifecycle-action", () => ({
  appendCustomerLifecycleAction: appendCustomerLifecycleActionMock,
}));

describe("portal booking route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    getDemoAdminClientMock.mockReturnValue({ tag: "db" });
    resolvePortalRouteRuntimeBoundaryMock.mockResolvedValue({
      ok: true,
      boundary: {
        descriptor: { runtimeFamily: "hospitality" },
        engagementId: "eng-1",
        tenantId: "tenant-1",
        canonicalPagePath: "/portal/demo?token=share-token",
        canonicalApiPath: "/api/portal/demo/booking?token=share-token",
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
    appendCustomerLifecycleActionMock.mockResolvedValue({
      engagementEventId: "eng-event-1",
      lifecycleRecordId: "record-1",
      portalInstanceId: "instance-1",
    });
  });

  it("records booking confirmation through the shared customer lifecycle action service", async () => {
    const { POST } = await import("@/app/api/portal/[slug]/booking/route");

    const response = await POST(new NextRequest("http://localhost/api/portal/demo/booking", {
      method: "POST",
      headers: {
        host: "localhost",
      },
      body: JSON.stringify({
        status: "confirmed",
        bookingId: "booking-123",
        startsAt: "2026-05-01T10:00:00.000Z",
        hostName: "Morgan Lee",
        token: "share-token",
      }),
    }), {
      params: Promise.resolve({ slug: "demo" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      success: true,
      status: "confirmed",
      engagementEventId: "eng-event-1",
      lifecycleRecordId: "record-1",
      portalInstanceId: "instance-1",
    });

    expect(resolvePortalAccessFromBoundaryMock).toHaveBeenCalledWith(expect.objectContaining({
      boundary: expect.objectContaining({
        engagementId: "eng-1",
      }),
      token: "share-token",
      inviteToken: null,
      pathname: "/api/portal/demo/booking",
    }));
    expect(appendCustomerLifecycleActionMock).toHaveBeenCalledWith(expect.objectContaining({
      db: { tag: "db" },
      engagementId: "eng-1",
      tenantId: "tenant-1",
      engagementEventType: "booking_confirmed",
      lifecycleEventCode: "booking_confirmed",
      lifecycleEventPayload: expect.objectContaining({
        inputKind: "booking",
        status: "confirmed",
        bookingId: "booking-123",
      }),
    }));
  });

  it("rejects invalid booking status", async () => {
    const { POST } = await import("@/app/api/portal/[slug]/booking/route");

    const response = await POST(new NextRequest("http://localhost/api/portal/demo/booking", {
      method: "POST",
      body: JSON.stringify({ status: "bad-status" }),
    }), {
      params: Promise.resolve({ slug: "demo" }),
    });

    expect(response.status).toBe(400);
    expect(appendCustomerLifecycleActionMock).not.toHaveBeenCalled();
  });
});
