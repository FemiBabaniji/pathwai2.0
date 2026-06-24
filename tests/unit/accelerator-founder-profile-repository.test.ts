import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildBfnSamplePortalDataPack } from "@/lib/accelerator/demo/bfn-sample-portal";
import { buildFounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";

const {
  getPortalServiceRoleDbMock,
  dispatchFounderProfileMutationMock,
  dispatchFounderContextSubmissionMock,
} = vi.hoisted(() => ({
  getPortalServiceRoleDbMock: vi.fn(),
  dispatchFounderProfileMutationMock: vi.fn(),
  dispatchFounderContextSubmissionMock: vi.fn(),
}));

vi.mock("@/lib/public-runtime/shared/boundary", () => ({
  getPortalServiceRoleDb: getPortalServiceRoleDbMock,
}));

vi.mock("@/lib/accelerator/portfolio/dispatch-founder-profile-mutation", () => ({
  dispatchFounderProfileMutation: dispatchFounderProfileMutationMock,
}));

vi.mock("@/lib/accelerator/portfolio/dispatch-founder-context-submission", () => ({
  dispatchFounderContextSubmission: dispatchFounderContextSubmissionMock,
}));

describe("accelerator founder profile repository", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    getPortalServiceRoleDbMock.mockReturnValue({});
  });

  it("applies direct founder edits without routing them through the proposal queue", async () => {
    const currentDraft = buildFounderProfileDraft(buildBfnSamplePortalDataPack());
    const directResult = {
      nextProfile: {
        ...currentDraft,
        founderBio: "Updated founder bio",
      },
      portalState: {
        vertical: "accelerator",
      },
      startupName: "Sora Health",
      changedCanonicalPaths: ["snapshot.bio"],
      updatedAt: "2026-05-13T12:00:00.000Z",
      eventId: "evt-direct-1",
    };
    dispatchFounderProfileMutationMock.mockResolvedValue(directResult);

    const { dispatchAcceleratorFounderProfileMutationWithRepository } = await import("@/lib/public-runtime/accelerator/founder-profile-repository");
    const result = await dispatchAcceleratorFounderProfileMutationWithRepository({
      context: {
        portal: {
          id: "portal-1",
          tenant_id: "tenant-1",
          name: "Sora Health",
        },
      } as never,
      currentDraft,
      widgetId: "founder_snapshot",
      updates: {
        founderBio: "Updated founder bio",
      },
      source: "founder_portal_update",
      summary: "Founder updated Founder snapshot.",
      eventType: "founder_portal_updated",
      actorId: "user-1",
      buildEventPayload: vi.fn(),
    });

    expect(dispatchFounderProfileMutationMock).toHaveBeenCalledWith(expect.objectContaining({
      source: "founder_portal_update",
      db: {},
    }));
    expect(dispatchFounderContextSubmissionMock).not.toHaveBeenCalled();
    expect(result).toEqual(directResult);
  }, 20000);

  it("routes proposal-required sources through contextual submission persistence and preserves the live profile", async () => {
    const currentDraft = buildFounderProfileDraft(buildBfnSamplePortalDataPack());
    dispatchFounderContextSubmissionMock.mockImplementation(async ({ submission, proposal }) => ({
      submission,
      proposal,
      portalState: {
        vertical: "accelerator",
        queued: true,
      },
      updatedAt: submission.createdAt,
      submissionEventId: "evt-submission-1",
      proposalEventId: "evt-proposal-1",
    }));

    const { dispatchAcceleratorFounderProfileMutationWithRepository } = await import("@/lib/public-runtime/accelerator/founder-profile-repository");
    const result = await dispatchAcceleratorFounderProfileMutationWithRepository({
      context: {
        portal: {
          id: "portal-1",
          tenant_id: "tenant-1",
          name: "Sora Health",
        },
      } as never,
      currentDraft,
      widgetId: "venture_summary",
      updates: {
        startupOneLiner: "New one-liner for review",
      },
      source: "ai_enrichment",
      summary: "Founder update queued for review.",
      eventType: "founder_portal_updated",
      actorId: "user-1",
      buildEventPayload: vi.fn(),
    });

    expect(dispatchFounderProfileMutationMock).not.toHaveBeenCalled();
    expect(dispatchFounderContextSubmissionMock).toHaveBeenCalledWith(expect.objectContaining({
      db: {},
      actorId: "user-1",
      submission: expect.objectContaining({
        kind: "update",
        text: "Founder update queued for review.",
        metadata: expect.objectContaining({
          source: "ai_enrichment",
          sourceLabel: "AI enrichment",
          sourceTrustTier: "ai_inferred_unconfirmed",
          sourcePersistenceMode: "proposal_required",
        }),
      }),
      proposal: expect.objectContaining({
        status: "proposed",
        metadata: expect.objectContaining({
          source: "ai_enrichment",
          sourceTrustTier: "ai_inferred_unconfirmed",
        }),
      }),
    }));
    expect(result.nextProfile).toEqual(currentDraft);
    expect(result.portalState).toEqual({
      vertical: "accelerator",
      queued: true,
    });
    expect(result.changedCanonicalPaths).toEqual(["venture.oneLiner"]);
    expect(result.eventId).toBe("evt-proposal-1");
  }, 20000);
});
