import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  requireAdminSolutionsRouteContextMock,
  reviewManagedObjectRuntimeProposalMock,
} = vi.hoisted(() => ({
  requireAdminSolutionsRouteContextMock: vi.fn(),
  reviewManagedObjectRuntimeProposalMock: vi.fn(),
}));

vi.mock("@/lib/accelerator/solutions/admin-route-helpers", () => ({
  readString: (value: unknown) => (typeof value === "string" && value.trim().length > 0 ? value.trim() : null),
  requireAdminSolutionsRouteContext: requireAdminSolutionsRouteContextMock,
}));

vi.mock("@/lib/accelerator/operator-workspace/review-managed-object-runtime-proposal", () => ({
  reviewManagedObjectRuntimeProposal: reviewManagedObjectRuntimeProposalMock,
}));

describe("admin accelerator managed-object runtime proposal review API", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    requireAdminSolutionsRouteContextMock.mockResolvedValue({
      success: true,
      context: {
        db: {},
        platformAdmin: {
          user: {
            id: "platform-admin-1",
            email: "ops@coarray.com",
          },
        },
        tenant: {
          id: "00000000-0000-4000-8000-000000000020",
          slug: "tenant_demo_accelerator",
          name: "Synthetic Demo Accelerator",
        },
      },
    });
    reviewManagedObjectRuntimeProposalMock.mockResolvedValue({
      schema: "coarray.production_console.runtime_proposal_review",
      version: 1,
      action: "approve",
      proposalId: "runtime_proposal_1",
      receiptId: "managed_object_receipt_review_1",
      runtimeDecision: "approved",
      status: "approved",
    });
  });

  it("uses the runtime tenant string id rather than the tenant UUID", async () => {
    const { POST } = await import("@/app/api/admin/accelerator/managed-objects/runtime-proposals/[proposalId]/review/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/managed-objects/runtime-proposals/runtime_proposal_1/review", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "tenant_demo_accelerator",
        action: "approve",
        note: "Approved from production console.",
      }),
    }), {
      params: Promise.resolve({ proposalId: "runtime_proposal_1" }),
    });
    const json = await response.json();

    expect(response.status, JSON.stringify(json)).toBe(200);
    expect(reviewManagedObjectRuntimeProposalMock).toHaveBeenCalledWith(expect.objectContaining({
      proposalId: "runtime_proposal_1",
      reviewerActorId: "platform-admin-1",
      tenantId: "tenant_demo_accelerator",
    }));
    expect(reviewManagedObjectRuntimeProposalMock).not.toHaveBeenCalledWith(expect.objectContaining({
      tenantId: "00000000-0000-4000-8000-000000000020",
    }));
  });
});
