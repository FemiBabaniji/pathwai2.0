import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildAcceleratorPublishedSnapshot } from "../unit/tenant-portfolio-index.fixtures";
import { createSupabaseMock } from "../helpers/supabase";

const {
  requireAcceleratorRequestRoleMock,
  getDemoAdminClientMock,
} = vi.hoisted(() => ({
  requireAcceleratorRequestRoleMock: vi.fn(),
  getDemoAdminClientMock: vi.fn(),
}));

vi.mock("@/lib/accelerator/access", () => ({
  requireAcceleratorRequestRole: requireAcceleratorRequestRoleMock,
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

describe("accelerator gated mutations route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    requireAcceleratorRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: {
          id: "tenant-1",
        },
      },
    });
  });

  it("returns stored-gated proposal audits for owner and admin users", async () => {
    const snapshot = buildAcceleratorPublishedSnapshot({
      startupName: "Sora Health",
      founderName: "Naomi Clarke",
    });
    snapshot.portfolioState = {
      provenance: {
        "networkIntent.openTo": {
          source: "ai_enrichment",
          trustTier: "stored_gated",
          requiredScopes: ["operator:internal_notes"],
          updatedAt: "2026-05-11T11:05:00.000Z",
        },
      },
      latestActivity: [
        {
          summary: "Founder saved internal Pathwai context.",
          at: "2026-05-11T11:00:00.000Z",
          source: "founder_portal_update",
          trustTier: "stored_gated",
          requiredScopes: ["operator:internal_notes"],
          widgetId: "open_to",
        },
      ],
      contextSubmissions: [
        {
          id: "submission-private-1",
          portalId: "portal-1",
          actorId: "founder-1",
          actorType: "founder",
          kind: "update",
          widgetId: "open_to",
          text: "Keep this for Pathwai until admin review.",
          fileRef: null,
          metadata: {
            visibilityScope: "private_to_pathwai",
            sourceTrustTier: "stored_gated",
            requiredScopes: ["operator:internal_notes"],
          },
          createdAt: "2026-05-11T11:00:00.000Z",
        },
      ],
      proposals: [
        {
          id: "proposal-private-1",
          portalId: "portal-1",
          widgetIds: ["open_to"],
          sourceSubmissionId: "submission-private-1",
          summary: "Private Pathwai-only match guidance.",
          inputKind: "update",
          changes: [
            {
              draftKey: "openToSelections",
              canonicalPath: "networkIntent.openTo",
              widgetId: "open_to",
              previousValue: "Investors",
              proposedValue: "Clinic operators",
            },
          ],
          status: "proposed",
          metadata: {
            visibilityScope: "private_to_pathwai",
            sourceTrustTier: "stored_gated",
            requiredScopes: ["operator:internal_notes"],
          },
          createdAt: "2026-05-11T11:00:00.000Z",
          confirmedAt: null,
        },
      ],
      matchFeedback: [],
      documentProcessing: {},
    };

    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: [
            {
              id: "portal-1",
              slug: "sora-health",
              name: "Sora Health",
              portal_state: snapshot,
            },
          ],
          error: null,
        };
      }

      return {
        data: null,
        error: null,
      };
    });
    getDemoAdminClientMock.mockReturnValue(db);

    const { GET } = await import("@/app/api/accelerator/gated-mutations/route");
    const response = await GET(new NextRequest("http://localhost/api/accelerator/gated-mutations"));
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(requireAcceleratorRequestRoleMock).toHaveBeenCalled();
    expect(json.items).toEqual([
      expect.objectContaining({
        portalId: "portal-1",
        portalSlug: "sora-health",
        portalName: "Sora Health",
        proposalId: "proposal-private-1",
        submissionId: "submission-private-1",
        summary: "Private Pathwai-only match guidance.",
        note: "Keep this for Pathwai until admin review.",
        requiredScopes: ["operator:internal_notes"],
        changedCanonicalPaths: ["networkIntent.openTo"],
        provenance: [
          expect.objectContaining({
            canonicalPath: "networkIntent.openTo",
            trustTier: "stored_gated",
          }),
        ],
      }),
    ]);
  });
});
