import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  createClientMock,
  loadFounderPortalEditingSessionMock,
  loadTenantPortfolioIndexMock,
  dispatchFounderMatchFeedbackMock,
} = vi.hoisted(() => ({
  createClientMock: vi.fn(),
  loadFounderPortalEditingSessionMock: vi.fn(),
  loadTenantPortfolioIndexMock: vi.fn(),
  dispatchFounderMatchFeedbackMock: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: () => ({ id: "db" }),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: createClientMock,
}));

vi.mock("@/lib/immigration/founder-portal-session", () => ({
  loadFounderPortalEditingSession: loadFounderPortalEditingSessionMock,
}));

vi.mock("@/lib/immigration/tenant-controller", async () => {
  const actual = await vi.importActual<typeof import("@/lib/immigration/tenant-controller")>("@/lib/immigration/tenant-controller");

  return {
    ...actual,
    loadTenantPortfolioIndex: loadTenantPortfolioIndexMock,
  };
});

vi.mock("@/lib/immigration/portfolio/dispatch-founder-match-feedback", async () => {
  const actual = await vi.importActual<typeof import("@/lib/immigration/portfolio/dispatch-founder-match-feedback")>(
    "@/lib/immigration/portfolio/dispatch-founder-match-feedback",
  );

  return {
    ...actual,
    dispatchFounderMatchFeedback: dispatchFounderMatchFeedbackMock,
  };
});

describe("immigration founder network feedback route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("records immigration founder match outcomes through the shared handler", async () => {
    createClientMock.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: "user-1",
              email: "priya@example.com",
            },
          },
          error: null,
        }),
      },
    });
    loadFounderPortalEditingSessionMock.mockResolvedValue({
      ok: true,
      session: {
        canEdit: true,
        reason: null,
        context: {
          portal: {
            id: "portal-priya",
            tenant_id: "tenant-1",
            name: "Priya Singh Immigration Workspace",
          },
          snapshot: {
            portfolioState: null,
          },
        },
      },
    });
    loadTenantPortfolioIndexMock.mockResolvedValue({
      records: [
        {
          portalId: "portal-priya",
          founderName: "Priya Singh",
          startupName: "Priya Singh Immigration Workspace",
        },
        {
          portalId: "portal-beacon",
          founderName: "Bianca Reed",
          startupName: "Beacon Care",
        },
      ],
    });
    dispatchFounderMatchFeedbackMock.mockResolvedValue({
      feedback: {
        id: "portal-priya:portal-beacon",
        sourcePortalId: "portal-priya",
        targetPortalId: "portal-beacon",
        acceptedAt: "2026-05-03T12:00:00.000Z",
      },
    });

    const { POST } = await import("@/app/api/i/portal/[slug]/founder-network/feedback/route");
    const response = await POST(new NextRequest("http://localhost/api/i/portal/priya-singh-immigration-workspace/founder-network/feedback", {
      method: "POST",
      body: JSON.stringify({
        token: "share-123",
        targetPortalId: "portal-beacon",
        outcome: "accepted",
      }),
    }), { params: Promise.resolve({ slug: "priya-singh-immigration-workspace" }) });
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(dispatchFounderMatchFeedbackMock).toHaveBeenCalledWith(expect.objectContaining({
      actorId: "user-1",
      sourcePortalId: "portal-priya",
      targetPortalId: "portal-beacon",
      outcome: "accepted",
    }));
    expect(json.feedback).toMatchObject({
      targetPortalId: "portal-beacon",
    });
  });
});
