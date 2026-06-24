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

describe("portal signature route", () => {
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
        canonicalApiPath: "/api/portal/demo/signature?token=share-token",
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

  it("records agreement signature events through the shared customer lifecycle action service", async () => {
    const { POST } = await import("@/app/api/portal/[slug]/signature/route");

    const response = await POST(new NextRequest("http://localhost/api/portal/demo/signature", {
      method: "POST",
      body: JSON.stringify({
        status: "signed",
        agreementId: "agreement-123",
        provider: "docusign",
        signerName: "Ava Grant",
        token: "share-token",
      }),
    }), {
      params: Promise.resolve({ slug: "demo" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      success: true,
      status: "signed",
      engagementEventId: "eng-event-1",
      lifecycleRecordId: "record-1",
      portalInstanceId: "instance-1",
    });

    expect(appendCustomerLifecycleActionMock).toHaveBeenCalledWith(expect.objectContaining({
      db: { tag: "db" },
      engagementId: "eng-1",
      tenantId: "tenant-1",
      engagementEventType: "agreement_signed",
      lifecycleEventCode: "agreement_signed",
      lifecycleEventPayload: expect.objectContaining({
        inputKind: "signature",
        status: "signed",
        agreementId: "agreement-123",
        provider: "docusign",
        signerName: "Ava Grant",
      }),
    }));
  });

  it("rejects invalid signature status", async () => {
    const { POST } = await import("@/app/api/portal/[slug]/signature/route");

    const response = await POST(new NextRequest("http://localhost/api/portal/demo/signature", {
      method: "POST",
      body: JSON.stringify({ status: "wrong" }),
    }), {
      params: Promise.resolve({ slug: "demo" }),
    });

    expect(response.status).toBe(400);
    expect(appendCustomerLifecycleActionMock).not.toHaveBeenCalled();
  });
});
