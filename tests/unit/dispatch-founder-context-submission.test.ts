import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildFounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import { buildBfnSamplePortalDataPack } from "@/lib/accelerator/demo/bfn-sample-portal";
import {
  buildPortfolioContextSubmission,
  buildPortfolioEnrichmentProposal,
} from "@/lib/accelerator/portfolio";
import { createSupabaseMock } from "../helpers/supabase";

const { applyAtomicAcceleratorPortalMutationMock } = vi.hoisted(() => ({
  applyAtomicAcceleratorPortalMutationMock: vi.fn(),
}));
const { buildUpdatedAcceleratorPortalStateMock } = vi.hoisted(() => ({
  buildUpdatedAcceleratorPortalStateMock: vi.fn(),
}));

vi.mock("@/lib/accelerator/portfolio/apply-atomic-accelerator-portal-mutation", () => ({
  applyAtomicAcceleratorPortalMutation: applyAtomicAcceleratorPortalMutationMock,
}));

vi.mock("@/lib/accelerator/update-packet/service", () => ({
  buildUpdatedAcceleratorPortalState: buildUpdatedAcceleratorPortalStateMock,
  buildUpdatedAcceleratorPortalStateWriteBundle: buildUpdatedAcceleratorPortalStateMock,
}));

vi.mock("@/lib/accelerator/trust-policy", () => ({
  buildProposalTrustPolicyAuditContext: vi.fn(() => ({
    actorClass: "founder",
    approvalRequirement: "no_human_review",
    actionClass: "propose_widget_update",
  })),
}));

describe("dispatch founder context submission", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    buildUpdatedAcceleratorPortalStateMock.mockReturnValue({
      portalState: {
        vertical: "accelerator",
      },
      portalStateGated: {
        vertical: "accelerator",
      },
    });
    applyAtomicAcceleratorPortalMutationMock.mockResolvedValue({
      eventIds: ["evt-context-1", "evt-proposal-1"],
      jobs: [],
    });
  });

  it("persists founder submissions and proposal audit state through one atomic mutation call", async () => {
    const currentDraft = buildFounderProfileDraft(buildBfnSamplePortalDataPack());
    const submission = buildPortfolioContextSubmission({
      portalId: "portal-1",
      actorId: "user-1",
      actorType: "founder",
      kind: "text",
      widgetId: "founder_snapshot",
      text: "We refined our story for investor conversations.",
      at: "2026-04-30T12:00:00.000Z",
    });
    const proposal = buildPortfolioEnrichmentProposal({
      portalId: "portal-1",
      submission,
      currentDraft,
      updates: {
        founderBio: "Updated founder narrative",
      },
      provider: "openai",
      model: "gpt-4o-mini",
    });
    const context = {
      portal: {
        id: "portal-1",
        tenant_id: "tenant-1",
        name: "Sora Health",
      },
      snapshot: {
        acceleratorDataPack: buildBfnSamplePortalDataPack(),
        portfolioState: null,
      },
      claimState: {
        founderClaimed: false,
        claimantParticipantId: null,
        claimantUserId: null,
        claimantEmail: null,
      },
    };

    const { dispatchFounderContextSubmission } = await import("@/lib/accelerator/portfolio/dispatch-founder-context-submission");
    const db = createSupabaseMock(() => ({ data: null, error: null }));
    const result = await dispatchFounderContextSubmission({
      db: db as never,
      context: context as never,
      submission,
      proposal,
      actorId: "user-1",
    });

    expect(applyAtomicAcceleratorPortalMutationMock).toHaveBeenCalledWith(expect.objectContaining({
      engagementId: "portal-1",
      tenantId: "tenant-1",
      portalState: {
        vertical: "accelerator",
      },
      events: [
        expect.objectContaining({
          eventType: "founder_context_submitted",
          actorId: "user-1",
          payload: expect.objectContaining({
            portalBlockStream: expect.objectContaining({
              streamKind: "context_submission",
              version: 1,
            }),
          }),
        }),
        expect.objectContaining({
          eventType: "founder_ai_enrichment_proposed",
          actorId: "user-1",
          payload: expect.objectContaining({
            portalBlockStream: expect.objectContaining({
              tokens: expect.arrayContaining([
                expect.objectContaining({
                  kind: "proposal_change",
                  label: "snapshot.bio",
                }),
              ]),
            }),
          }),
        }),
      ],
      backgroundJobs: expect.arrayContaining([
        expect.objectContaining({
          jobType: "accelerator.proposal.persist",
          payload: {
            tenantId: "tenant-1",
            portalId: "portal-1",
            proposalId: proposal.id,
            reason: "founder_ai_enrichment_proposed",
            triggerEventType: "founder_ai_enrichment_proposed",
          },
        }),
        expect.objectContaining({
          jobType: "accelerator.analytics-health.refresh",
          payload: {
            tenantId: "tenant-1",
            portalId: "portal-1",
            reason: "founder_ai_enrichment_proposed",
            triggerEventType: "founder_ai_enrichment_proposed",
          },
        }),
      ]),
    }));
    expect(result.submissionEventId).toBe("evt-context-1");
    expect(result.proposalEventId).toBe("evt-proposal-1");
    expect(result.submission.metadata?.acceleratorPortalBlockStreamVersion).toBe(1);
    expect(result.proposal.metadata?.acceleratorPortalBlockStream).toMatchObject({
      streamKind: "context_submission",
    });
  });
});
