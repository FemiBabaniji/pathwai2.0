import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getDemoAdminClientMock,
  requireTenantRequestRoleMock,
  loadTenantVerticalMock,
  loadAcceleratorPortalContextMock,
  buildFounderProfileDraftMock,
  dispatchOperatorProposalReviewMock,
} = vi.hoisted(() => ({
  getDemoAdminClientMock: vi.fn(),
  requireTenantRequestRoleMock: vi.fn(),
  loadTenantVerticalMock: vi.fn(),
  loadAcceleratorPortalContextMock: vi.fn(),
  buildFounderProfileDraftMock: vi.fn(),
  dispatchOperatorProposalReviewMock: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/tenant/auth", () => ({
  requireTenantRequestRole: requireTenantRequestRoleMock,
}));

vi.mock("@/lib/accelerator/template-assistant/service", () => ({
  loadTenantVertical: loadTenantVerticalMock,
}));

vi.mock("@/lib/tenant/load-tenant-vertical", () => ({
  loadTenantVertical: loadTenantVerticalMock,
}));

vi.mock("@/lib/accelerator/update-packet/service", () => ({
  loadAcceleratorPortalContext: loadAcceleratorPortalContextMock,
}));

vi.mock("@/lib/accelerator/founder-profile-draft", () => ({
  buildFounderProfileDraft: buildFounderProfileDraftMock,
}));

vi.mock("@/lib/accelerator/operator-workspace/dispatch-operator-proposal-review", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/operator-workspace/dispatch-operator-proposal-review")>(
    "@/lib/accelerator/operator-workspace/dispatch-operator-proposal-review",
  );
  return {
    ...actual,
    dispatchOperatorProposalReview: dispatchOperatorProposalReviewMock,
  };
});

describe("accelerator operator proposal review route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("routes approve through the shared operator proposal-review helper", async () => {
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
    loadTenantVerticalMock.mockResolvedValue("accelerator");
    loadAcceleratorPortalContextMock.mockResolvedValue({
      portal: {
        id: "portal-1",
      },
      snapshot: {
        acceleratorDataPack: {
          founder: { name: "Naomi Clarke" },
        },
      },
    });
    buildFounderProfileDraftMock.mockReturnValue({
      founderName: "Naomi Clarke",
      startupName: "Sora Health",
    });
    dispatchOperatorProposalReviewMock.mockResolvedValue({
      action: "approve",
      proposal: {
        id: "proposal-1",
        status: "confirmed",
      },
      profile: {
        founderName: "Naomi Clarke",
        startupName: "Sora Health",
      },
      portalState: {
        vertical: "accelerator",
      },
      eventTypes: [
        "founder_ai_enrichment_confirmed",
        "operator_proposal_approved",
      ],
    });

    const { POST } = await import("@/app/api/accelerator/portals/[id]/proposals/review/route");
    const response = await POST(new NextRequest("http://localhost/api/accelerator/portals/portal-1/proposals/review", {
      method: "POST",
      body: JSON.stringify({
        action: "approve",
        proposalId: "proposal-1",
        changes: [
          {
            draftKey: "startupBusinessModel",
            canonicalPath: "venture.businessModel",
            proposedValue: "Subscription plus enterprise clinics",
          },
        ],
      }),
    }), {
      params: Promise.resolve({ id: "portal-1" }),
    });
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(dispatchOperatorProposalReviewMock).toHaveBeenCalledWith(expect.objectContaining({
      db,
      proposalId: "proposal-1",
      action: "approve",
      actorId: "user-1",
      changes: [
        {
          draftKey: "startupBusinessModel",
          canonicalPath: "venture.businessModel",
          proposedValue: "Subscription plus enterprise clinics",
        },
      ],
    }));
    expect(json.eventTypes).toEqual([
      "founder_ai_enrichment_confirmed",
      "operator_proposal_approved",
    ]);
  });

  it("returns not found when the portal context is missing", async () => {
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
    loadTenantVerticalMock.mockResolvedValue("accelerator");
    loadAcceleratorPortalContextMock.mockResolvedValue(null);

    const { POST } = await import("@/app/api/accelerator/portals/[id]/proposals/review/route");
    const response = await POST(new NextRequest("http://localhost/api/accelerator/portals/portal-1/proposals/review", {
      method: "POST",
      body: JSON.stringify({
        action: "defer",
        proposalId: "proposal-1",
      }),
    }), {
      params: Promise.resolve({ id: "portal-1" }),
    });
    const json = await response.json();

    expect(response.status).toBe(404);
    expect(json.error).toBe("Accelerator portal not found");
  });
});
