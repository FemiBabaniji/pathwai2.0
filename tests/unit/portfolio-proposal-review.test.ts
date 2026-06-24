import { describe, expect, it } from "vitest";
import { buildFounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import {
  applyPortfolioContextualizationState,
  applyPortfolioProposalReviewAction,
  buildFounderDraftUpdatesFromProposal,
  buildPortfolioContextSubmission,
  buildPortfolioEnrichmentProposal,
} from "@/lib/accelerator/portfolio";
import { buildBfnSamplePortalDataPack } from "@/lib/accelerator/demo/bfn-sample-portal";

function buildDraft() {
  return buildFounderProfileDraft(buildBfnSamplePortalDataPack());
}

function buildStoredProposal() {
  const draft = buildDraft();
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
  };
}

describe("portfolio proposal review", () => {
  it("persists edited proposal values before confirmation", () => {
    const { storedState, proposal } = buildStoredProposal();
    const result = applyPortfolioProposalReviewAction({
      storedState,
      proposalId: proposal.id,
      action: "save_edit",
      at: "2026-04-30T12:05:00.000Z",
      changes: [
        {
          draftKey: "startupBusinessModel",
          canonicalPath: "venture.businessModel",
          proposedValue: "Subscription plus employer wellness channels",
        },
      ],
    });

    expect(result.proposal.status).toBe("edited");
    expect(result.proposal.changes[0]?.proposedValue).toBe("Subscription plus employer wellness channels");
    expect(result.nextStoredState.contextSubmissions[0]?.id).toBe(storedState.contextSubmissions[0]?.id);
  });

  it("builds confirm and revert draft updates from the same proposal record", () => {
    const { draft, proposal } = buildStoredProposal();

    expect(buildFounderDraftUpdatesFromProposal({
      proposal,
      mode: "proposed",
    })).toMatchObject({
      startupBusinessModel: "Subscription plus enterprise clinics",
    });

    expect(buildFounderDraftUpdatesFromProposal({
      proposal,
      mode: "reverted",
    })).toMatchObject({
      startupBusinessModel: draft.startupBusinessModel,
    });
  });
});
