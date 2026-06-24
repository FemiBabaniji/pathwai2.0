import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getDemoAdminClientMock,
  createClientMock,
  loadFounderPortalEditingSessionMock,
  loadTenantPortfolioIndexMock,
  dispatchFounderMatchFeedbackMock,
} = vi.hoisted(() => ({
  getDemoAdminClientMock: vi.fn(),
  createClientMock: vi.fn(),
  loadFounderPortalEditingSessionMock: vi.fn(),
  loadTenantPortfolioIndexMock: vi.fn(),
  dispatchFounderMatchFeedbackMock: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: createClientMock,
}));

vi.mock("@/lib/accelerator/founder-portal-session", () => ({
  loadFounderPortalEditingSession: loadFounderPortalEditingSessionMock,
}));

vi.mock("@/lib/accelerator/tenant-controller", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/tenant-controller")>("@/lib/accelerator/tenant-controller");

  return {
    ...actual,
    loadTenantPortfolioIndex: loadTenantPortfolioIndexMock,
  };
});

vi.mock("@/lib/accelerator/portfolio/dispatch-founder-match-feedback", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/portfolio/dispatch-founder-match-feedback")>(
    "@/lib/accelerator/portfolio/dispatch-founder-match-feedback",
  );

  return {
    ...actual,
    dispatchFounderMatchFeedback: dispatchFounderMatchFeedbackMock,
  };
});

describe("founder network feedback route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("records founder match outcomes against the slugged BFN portal session", async () => {
    const db = { id: "db" };
    getDemoAdminClientMock.mockReturnValue(db);
    createClientMock.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: "user-1",
              email: "naomi@example.com",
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
            id: "portal-sora",
            tenant_id: "tenant-1",
            name: "Sora Health",
          },
          snapshot: {
            portfolioState: null,
          },
        },
      },
    });
    loadTenantPortfolioIndexMock.mockResolvedValue({
      tenant: {
        id: "tenant-1",
        name: "BFN",
      },
      generatedAt: "2026-05-03T10:00:00.000Z",
      recordCount: 2,
      records: [
        {
          tenantId: "tenant-1",
          portalId: "portal-sora",
          portalSlug: "sora-health",
          founderName: "Naomi Clarke",
          startupName: "Sora Health",
        },
        {
          tenantId: "tenant-1",
          portalId: "portal-beacon",
          portalSlug: "beacon-care",
          founderName: "Bianca Reed",
          startupName: "Beacon Care",
        },
      ],
    });
    dispatchFounderMatchFeedbackMock.mockResolvedValue({
      feedback: {
        id: "portal-sora:portal-beacon",
        sourcePortalId: "portal-sora",
        targetPortalId: "portal-beacon",
        targetFounderName: "Bianca Reed",
        targetStartupName: "Beacon Care",
        acceptedAt: "2026-05-03T12:00:00.000Z",
        repliedAt: null,
        metAt: null,
        usefulAt: null,
        notUsefulAt: null,
        updatedAt: "2026-05-03T12:00:00.000Z",
        note: null,
      },
    });

    const { POST } = await import("@/app/api/t/portal/[slug]/founder-network/feedback/route");
    const response = await POST(new NextRequest("http://localhost/api/t/portal/sora-health/founder-network/feedback", {
      method: "POST",
      body: JSON.stringify({
        token: "share-123",
        targetPortalId: "portal-beacon",
        outcome: "accepted",
      }),
    }), { params: Promise.resolve({ slug: "sora-health" }) });
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(loadTenantPortfolioIndexMock).toHaveBeenCalledWith({
      db,
      tenantId: "tenant-1",
    });
    expect(dispatchFounderMatchFeedbackMock).toHaveBeenCalledWith(expect.objectContaining({
      db,
      actorId: "user-1",
      sourcePortalId: "portal-sora",
      targetPortalId: "portal-beacon",
      targetFounderName: "Bianca Reed",
      targetStartupName: "Beacon Care",
      outcome: "accepted",
    }));
    expect(json.feedback).toMatchObject({
      targetPortalId: "portal-beacon",
      acceptedAt: "2026-05-03T12:00:00.000Z",
    });
  });
});
