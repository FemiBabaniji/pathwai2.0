import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildFounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import {
  applyPortfolioContextualizationState,
  buildPortfolioContextSubmission,
  buildPortfolioEnrichmentProposal,
} from "@/lib/accelerator/portfolio";
import { buildBfnSamplePortalDataPack } from "@/lib/accelerator/demo/bfn-sample-portal";

const { dispatchFounderProposalReviewMock } = vi.hoisted(() => ({
  dispatchFounderProposalReviewMock: vi.fn(),
}));

vi.mock("@/lib/accelerator/portfolio", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/portfolio")>("@/lib/accelerator/portfolio");
  return {
    ...actual,
  };
});

vi.mock("@/lib/accelerator/portfolio/dispatch-founder-proposal-review", () => ({
  dispatchFounderProposalReview: dispatchFounderProposalReviewMock,
}));

function buildFixture() {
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
  const storedState = applyPortfolioContextualizationState({
    submission,
    proposal,
  });

  return {
    draft,
    proposal,
    context: {
      portal: {
        id: "portal-1",
        tenant_id: "tenant-1",
        name: "Sora Health",
      },
      snapshot: {
        acceleratorDataPack: buildBfnSamplePortalDataPack(),
        portfolioState: storedState,
      },
    },
  };
}

describe("operator proposal review", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("routes approve through the shared founder proposal helper and records an operator event", async () => {
    const fixture = buildFixture();
    const rpc = vi.fn().mockResolvedValue({ data: "evt-operator-1", error: null });
    dispatchFounderProposalReviewMock.mockResolvedValue({
      action: "confirm",
      proposal: {
        ...fixture.proposal,
        status: "confirmed",
      },
      portalState: { vertical: "accelerator" },
      profile: {
        ...fixture.draft,
        startupBusinessModel: "Subscription plus enterprise clinics",
      },
      updatedAt: "2026-04-30T12:05:00.000Z",
      eventId: "evt-founder-1",
    });

    const { dispatchOperatorProposalReview } = await import("@/lib/accelerator/operator-workspace/dispatch-operator-proposal-review");
    const result = await dispatchOperatorProposalReview({
      db: { rpc } as never,
      context: fixture.context as never,
      currentDraft: fixture.draft,
      proposalId: fixture.proposal.id,
      action: "approve",
      actorId: "operator-1",
      tenantRole: "admin",
    });

    expect(dispatchFounderProposalReviewMock).toHaveBeenCalledWith(expect.objectContaining({
      proposalId: fixture.proposal.id,
      action: "confirm",
      actorId: "operator-1",
    }));
    expect(rpc).toHaveBeenCalledWith("insert_engagement_event", expect.objectContaining({
      p_event_type: "operator_proposal_approved",
      p_actor_id: "operator-1",
    }));
    expect(result.eventTypes).toEqual([
      "founder_ai_enrichment_confirmed",
      "operator_proposal_approved",
    ]);
  });

  it("supports defer without mutating founder-visible truth", async () => {
    const fixture = buildFixture();
    const rpc = vi.fn().mockResolvedValue({ data: "evt-operator-2", error: null });

    const { dispatchOperatorProposalReview } = await import("@/lib/accelerator/operator-workspace/dispatch-operator-proposal-review");
    const result = await dispatchOperatorProposalReview({
      db: { rpc } as never,
      context: fixture.context as never,
      currentDraft: fixture.draft,
      proposalId: fixture.proposal.id,
      action: "defer",
      actorId: "operator-1",
      tenantRole: "admin",
    });

    expect(dispatchFounderProposalReviewMock).not.toHaveBeenCalled();
    expect(rpc).toHaveBeenCalledWith("insert_engagement_event", expect.objectContaining({
      p_event_type: "operator_proposal_deferred",
    }));
    expect(result.proposal.status).toBe("proposed");
    expect(result.eventTypes).toEqual(["operator_proposal_deferred"]);
  });
});
