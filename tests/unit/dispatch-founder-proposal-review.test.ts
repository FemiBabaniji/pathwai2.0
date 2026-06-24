import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildFounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import {
  applyPortfolioContextualizationState,
  buildPortfolioContextSubmission,
  buildPortfolioEnrichmentProposal,
} from "@/lib/accelerator/portfolio";
import { buildBfnSamplePortalDataPack } from "@/lib/accelerator/demo/bfn-sample-portal";

const { dispatchFounderProfileMutationMock } = vi.hoisted(() => ({
  dispatchFounderProfileMutationMock: vi.fn(),
}));
const { applyApprovedDiscordProposalMock } = vi.hoisted(() => ({
  applyApprovedDiscordProposalMock: vi.fn(),
}));
const { reviewAcceleratorRecordProposalMock } = vi.hoisted(() => ({
  reviewAcceleratorRecordProposalMock: vi.fn(),
}));

vi.mock("@/lib/accelerator/portfolio/dispatch-founder-profile-mutation", () => ({
  dispatchFounderProfileMutation: dispatchFounderProfileMutationMock,
}));

vi.mock("@/lib/accelerator/discord-agent/apply-proposal", () => ({
  applyApprovedDiscordProposal: applyApprovedDiscordProposalMock,
}));

vi.mock("@/lib/accelerator/records/service", () => ({
  reviewAcceleratorRecordProposal: reviewAcceleratorRecordProposalMock,
}));

vi.mock("@/lib/accelerator/trust-policy", () => ({
  assertFounderProposalReviewAllowed: vi.fn(),
  buildProposalTrustPolicyAuditContext: vi.fn(() => ({
    actorClass: "founder",
    approvalRequirement: "no_human_review",
    actionClass: "propose_widget_update",
  })),
}));

function buildReviewFixture() {
  const draft = buildFounderProfileDraft(buildBfnSamplePortalDataPack());
  const submission = buildPortfolioContextSubmission({
    portalId: "portal-1",
    actorId: "user-1",
    actorType: "founder",
    kind: "update",
    widgetId: "venture_summary",
    text: "We refined pricing and signed two pilots.",
    at: "2026-04-30T12:00:00.000Z",
  });
  const proposal = buildPortfolioEnrichmentProposal({
    portalId: "portal-1",
    submission,
    currentDraft: draft,
    updates: {
      startupBusinessModel: "Subscription plus enterprise clinics",
    },
  });

  return {
    draft,
    submission,
    proposal,
    storedState: applyPortfolioContextualizationState({
      submission,
      proposal,
    }),
    context: {
      portal: {
        id: "portal-1",
        tenant_id: "tenant-1",
        name: "Sora Health",
      },
      snapshot: {
        portfolioState: applyPortfolioContextualizationState({
          submission,
          proposal,
        }),
      },
    },
  };
}

describe("dispatch founder proposal review", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    reviewAcceleratorRecordProposalMock.mockResolvedValue({
      id: "proposal-1",
      tenantId: "tenant-1",
      portalId: "portal-1",
      founderId: null,
      ventureId: null,
      evidenceId: null,
      sourceSubmissionId: null,
      proposalStatus: "confirmed",
      summary: null,
      proposedFieldPaths: [],
      proposedPatchJson: {},
      metadataJson: {},
      provider: null,
      model: null,
      actorUserId: null,
      reviewedByUserId: null,
      reviewedAt: null,
      decisionNote: null,
      createdAt: null,
      updatedAt: null,
    });
  });

  it("confirms proposals through the shared founder-profile mutation path with preserved proposal state", async () => {
    const fixture = buildReviewFixture();
    dispatchFounderProfileMutationMock.mockResolvedValue({
      nextProfile: {
        ...fixture.draft,
        startupBusinessModel: "Subscription plus enterprise clinics",
      },
      portalState: {
        vertical: "accelerator",
      },
      startupName: "Sora Health",
      changedCanonicalPaths: ["venture.businessModel"],
      updatedAt: "2026-04-30T12:05:00.000Z",
      eventId: "evt-1",
    });

    const { dispatchFounderProposalReview } = await import("@/lib/accelerator/portfolio/dispatch-founder-proposal-review");
    const result = await dispatchFounderProposalReview({
      db: {} as never,
      context: fixture.context as never,
      currentDraft: fixture.draft,
      proposalId: fixture.proposal.id,
      action: "confirm",
      actorId: "user-1",
    });

    expect(dispatchFounderProfileMutationMock).toHaveBeenCalledWith(expect.objectContaining({
      basePortfolioState: expect.objectContaining({
        proposals: [
          expect.objectContaining({
            id: fixture.proposal.id,
            status: "confirmed",
          }),
        ],
        contextSubmissions: [
          expect.objectContaining({
            id: fixture.submission.id,
          }),
        ],
      }),
      updates: {
        startupBusinessModel: "Subscription plus enterprise clinics",
      },
      source: "founder_portal_update",
      summary: "Founder shared update: We refined pricing and signed two pilots.",
      additionalBackgroundJobs: expect.arrayContaining([
        expect.objectContaining({
          jobType: "accelerator.proposal.persist",
          payload: {
            tenantId: "tenant-1",
            portalId: "portal-1",
            proposalId: fixture.proposal.id,
            reason: "founder_ai_enrichment_confirmed",
            triggerEventType: "founder_ai_enrichment_confirmed",
          },
        }),
      ]),
    }));
    expect(result.proposal.status).toBe("confirmed");
  });

  it("marks operator-approved proposal confirmations as explicit overrides", async () => {
    const fixture = buildReviewFixture();
    dispatchFounderProfileMutationMock.mockResolvedValue({
      nextProfile: {
        ...fixture.draft,
        startupBusinessModel: "Subscription plus enterprise clinics",
      },
      portalState: {
        vertical: "accelerator",
      },
      startupName: "Sora Health",
      changedCanonicalPaths: ["venture.businessModel"],
      updatedAt: "2026-04-30T12:05:00.000Z",
      eventId: "evt-operator-override-1",
    });

    const { dispatchFounderProposalReview } = await import("@/lib/accelerator/portfolio/dispatch-founder-proposal-review");
    await dispatchFounderProposalReview({
      db: {} as never,
      context: fixture.context as never,
      currentDraft: fixture.draft,
      proposalId: fixture.proposal.id,
      action: "confirm",
      actorId: "operator-1",
      approvalActorType: "operator",
    });

    expect(dispatchFounderProfileMutationMock).toHaveBeenCalledWith(expect.objectContaining({
      source: "operator_update",
      markOperatorOverrides: true,
      actorId: "operator-1",
      actorType: "operator",
    }));
  });

  it("confirms only the selected widget subset when a founder partially approves a proposal", async () => {
    const draft = buildFounderProfileDraft(buildBfnSamplePortalDataPack());
    const submission = buildPortfolioContextSubmission({
      portalId: "portal-1",
      actorId: "user-1",
      actorType: "founder",
      kind: "update",
      text: "Please keep the networking ask but not the founder snapshot rewrite.",
      at: "2026-04-30T12:00:00.000Z",
    });
    const proposal = buildPortfolioEnrichmentProposal({
      portalId: "portal-1",
      submission,
      currentDraft: draft,
      updates: {
        founderBio: "Updated founder story that should stay in draft review.",
        openToSelections: "Investors\nStrategic partnerships",
      },
    });
    const storedState = applyPortfolioContextualizationState({
      submission,
      proposal,
    });

    dispatchFounderProfileMutationMock.mockResolvedValue({
      nextProfile: {
        ...draft,
        openToSelections: "Investors\nStrategic partnerships",
      },
      portalState: {
        vertical: "accelerator",
      },
      startupName: "Sora Health",
      changedCanonicalPaths: ["networkIntent.openTo"],
      updatedAt: "2026-04-30T12:05:00.000Z",
      eventId: "evt-partial-1",
    });

    const { dispatchFounderProposalReview } = await import("@/lib/accelerator/portfolio/dispatch-founder-proposal-review");
    const result = await dispatchFounderProposalReview({
      db: {} as never,
      context: {
        portal: {
          id: "portal-1",
          tenant_id: "tenant-1",
          name: "Sora Health",
        },
        snapshot: {
          portfolioState: storedState,
        },
      } as never,
      currentDraft: draft,
      proposalId: proposal.id,
      action: "confirm",
      actorId: "user-1",
      selectedWidgetIds: ["open_to"],
    });

    expect(dispatchFounderProfileMutationMock).toHaveBeenCalledWith(expect.objectContaining({
      basePortfolioState: expect.objectContaining({
        proposals: [
          expect.objectContaining({
            id: proposal.id,
            status: "confirmed",
            widgetIds: ["open_to"],
            changes: [
              expect.objectContaining({
                widgetId: "open_to",
                draftKey: "openToSelections",
              }),
            ],
            metadata: expect.objectContaining({
              partialApproval: expect.objectContaining({
                confirmedWidgetIds: ["open_to"],
                rejectedWidgetIds: ["founder_snapshot"],
              }),
            }),
          }),
        ],
      }),
      updates: {
        openToSelections: "Investors\nStrategic partnerships",
      },
      summary: "Founder shared update: Please keep the networking ask but not the founder snapshot rewrite.",
    }));
    expect(result.proposal.widgetIds).toEqual(["open_to"]);
    expect(result.proposal.changes).toHaveLength(1);
    expect(result.proposal.changes[0]?.widgetId).toBe("open_to");
  });

  it("routes confirmed Discord-origin proposals through the dedicated Discord approval helper", async () => {
    const fixture = buildReviewFixture();
    fixture.context.snapshot.portfolioState = {
      ...fixture.context.snapshot.portfolioState,
      proposals: [
        {
          ...fixture.proposal,
          metadata: {
            source: "discord_agent_campaign_reply",
            campaignId: "campaign-1",
            requestPurpose: "update_request",
            visibilityScope: "publishable_to_portal",
            discordReply: {
              sourceMessageId: "discord-in-1",
            },
          },
        },
      ],
    };
    applyApprovedDiscordProposalMock.mockResolvedValue({
      nextProfile: {
        ...fixture.draft,
        startupBusinessModel: "Subscription plus enterprise clinics",
      },
      portalState: {
        vertical: "accelerator",
      },
      startupName: "Sora Health",
      changedCanonicalPaths: ["venture.businessModel"],
      updatedAt: "2026-04-30T12:05:00.000Z",
      eventId: "evt-discord-1",
      controllerEventId: "evt-controller-1",
      tenantControllerEventIds: ["evt-tenant-1"],
    });

    const { dispatchFounderProposalReview } = await import("@/lib/accelerator/portfolio/dispatch-founder-proposal-review");
    const result = await dispatchFounderProposalReview({
      db: {} as never,
      context: fixture.context as never,
      currentDraft: fixture.draft,
      proposalId: fixture.proposal.id,
      action: "confirm",
      actorId: "user-1",
    });

    expect(applyApprovedDiscordProposalMock).toHaveBeenCalledWith(expect.objectContaining({
      proposal: expect.objectContaining({
        id: fixture.proposal.id,
        status: "confirmed",
      }),
      approverType: "founder",
      actorId: "user-1",
    }));
    expect(dispatchFounderProfileMutationMock).not.toHaveBeenCalled();
    expect(result.eventId).toBe("evt-discord-1");
    expect(result.proposal.status).toBe("confirmed");
  });

  it("reverts confirmed proposals through founder-visible update semantics", async () => {
    const fixture = buildReviewFixture();
    dispatchFounderProfileMutationMock.mockResolvedValue({
      nextProfile: fixture.draft,
      portalState: {
        vertical: "accelerator",
      },
      startupName: "Sora Health",
      changedCanonicalPaths: ["venture.businessModel"],
      updatedAt: "2026-04-30T12:05:00.000Z",
      eventId: "evt-2",
    });

    const { dispatchFounderProposalReview } = await import("@/lib/accelerator/portfolio/dispatch-founder-proposal-review");

    await expect(dispatchFounderProposalReview({
      db: {} as never,
      context: fixture.context as never,
      currentDraft: fixture.draft,
      proposalId: fixture.proposal.id,
      action: "revert",
      actorId: "user-1",
    })).rejects.toThrow("Only confirmed proposals can be reverted");

    fixture.context.snapshot.portfolioState = {
      ...fixture.storedState,
      proposals: [
        {
          ...fixture.proposal,
          status: "confirmed",
          confirmedAt: "2026-04-30T12:03:00.000Z",
        },
      ],
    };

    const reverted = await dispatchFounderProposalReview({
      db: {} as never,
      context: fixture.context as never,
      currentDraft: {
        ...fixture.draft,
        startupBusinessModel: "Subscription plus enterprise clinics",
      },
      proposalId: fixture.proposal.id,
      action: "revert",
      actorId: "user-1",
    });

    expect(dispatchFounderProfileMutationMock).toHaveBeenCalledWith(expect.objectContaining({
      source: "founder_portal_update",
      updates: {
        startupBusinessModel: fixture.draft.startupBusinessModel,
      },
      summary: "Founder reverted AI proposal for Venture summary.",
      additionalBackgroundJobs: [
        expect.objectContaining({
          jobType: "accelerator.proposal.persist",
          payload: {
            tenantId: "tenant-1",
            portalId: "portal-1",
            proposalId: fixture.proposal.id,
            reason: "founder_ai_enrichment_reverted",
            triggerEventType: "founder_ai_enrichment_reverted",
          },
        }),
      ],
    }));
    expect(reverted.proposal.status).toBe("reverted");
  });

  it("blocks confirming submissions that are not publishable to the portal", async () => {
    const fixture = buildReviewFixture();
    fixture.context.snapshot.portfolioState = {
      ...fixture.context.snapshot.portfolioState,
      proposals: [
        {
          ...fixture.proposal,
          metadata: {
            visibilityScope: "ai_only",
          },
        },
      ],
    };

    const { dispatchFounderProposalReview } = await import("@/lib/accelerator/portfolio/dispatch-founder-proposal-review");

    await expect(dispatchFounderProposalReview({
      db: {} as never,
      context: fixture.context as never,
      currentDraft: fixture.draft,
      proposalId: fixture.proposal.id,
      action: "confirm",
      actorId: "user-1",
    })).rejects.toThrow("This submission is not publishable to the portal.");

    expect(dispatchFounderProfileMutationMock).not.toHaveBeenCalled();
  });
});
