import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getDemoAdminClientMock,
  requireTenantRequestRoleMock,
  updateOperatorAutomationRequestStatusMock,
} = vi.hoisted(() => ({
  getDemoAdminClientMock: vi.fn(),
  requireTenantRequestRoleMock: vi.fn(),
  updateOperatorAutomationRequestStatusMock: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/tenant/auth", () => ({
  requireTenantRequestRole: requireTenantRequestRoleMock,
}));

vi.mock("@/lib/accelerator/rollout-experiments", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/rollout-experiments")>("@/lib/accelerator/rollout-experiments");
  return {
    ...actual,
    updateOperatorAutomationRequestStatus: updateOperatorAutomationRequestStatusMock,
  };
});

describe("accelerator rollout automation request status route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("updates workspace-level automation request status through the shared rollout runtime helper", async () => {
    const db = {};
    getDemoAdminClientMock.mockReturnValue(db);
    requireTenantRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: {
          id: "tenant-1",
        },
        user: {
          id: "user-1",
        },
      },
    });
    updateOperatorAutomationRequestStatusMock.mockResolvedValue({
      id: "request-1",
      tenantId: "tenant-1",
      status: "completed",
      metadata: {
        operatorResolution: {
          actorUserId: "user-1",
        },
      },
    });

    const { POST } = await import("@/app/api/accelerator/rollout/automation-requests/[requestId]/status/route");
    const response = await POST(new NextRequest("http://localhost/api/accelerator/rollout/automation-requests/request-1/status", {
      method: "POST",
      body: JSON.stringify({
        status: "completed",
        note: "Completed from the operator workspace side rail.",
      }),
    }), {
      params: Promise.resolve({ requestId: "request-1" }),
    });
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(updateOperatorAutomationRequestStatusMock).toHaveBeenCalledWith({
      db,
      tenantId: "tenant-1",
      requestId: "request-1",
      status: "completed",
      actorUserId: "user-1",
      note: "Completed from the operator workspace side rail.",
    });
    expect(json.request).toMatchObject({
      id: "request-1",
      status: "completed",
    });
  });

  it("passes dismissal notes through the shared rollout runtime helper", async () => {
    const db = {};
    getDemoAdminClientMock.mockReturnValue(db);
    requireTenantRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: {
          id: "tenant-1",
        },
        user: {
          id: "user-2",
        },
      },
    });
    updateOperatorAutomationRequestStatusMock.mockResolvedValue({
      id: "request-2",
      tenantId: "tenant-1",
      status: "dismissed",
      metadata: {
        operatorResolution: {
          actorUserId: "user-2",
          note: "Duplicate follow-up after manual onboarding review.",
        },
      },
    });

    const { POST } = await import("@/app/api/accelerator/rollout/automation-requests/[requestId]/status/route");
    const response = await POST(new NextRequest("http://localhost/api/accelerator/rollout/automation-requests/request-2/status", {
      method: "POST",
      body: JSON.stringify({
        status: "dismissed",
        note: "Duplicate follow-up after manual onboarding review.",
      }),
    }), {
      params: Promise.resolve({ requestId: "request-2" }),
    });
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(updateOperatorAutomationRequestStatusMock).toHaveBeenCalledWith({
      db,
      tenantId: "tenant-1",
      requestId: "request-2",
      status: "dismissed",
      actorUserId: "user-2",
      note: "Duplicate follow-up after manual onboarding review.",
    });
    expect(json.request).toMatchObject({
      id: "request-2",
      status: "dismissed",
    });
  });
});
