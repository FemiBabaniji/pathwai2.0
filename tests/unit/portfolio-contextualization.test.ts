import { describe, expect, it } from "vitest";
import { buildFounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import {
  applyPortfolioContextualizationState,
  buildPortfolioSourceMetadata,
  buildPortfolioContextSubmission,
  buildPortfolioEnrichmentProposal,
  resolveProposalWidgetIdsForDraftKeys,
} from "@/lib/accelerator/portfolio";
import { buildBfnSamplePortalDataPack } from "@/lib/accelerator/demo/bfn-sample-portal";

function buildDraft() {
  return buildFounderProfileDraft(buildBfnSamplePortalDataPack());
}

describe("portfolio contextualization", () => {
  it("builds a text submission proposal for founder-snapshot fields", () => {
    const draft = buildDraft();
    const submission = buildPortfolioContextSubmission({
      portalId: "portal-1",
      actorId: "user-1",
      actorType: "founder",
      kind: "text",
      widgetId: "founder_snapshot",
      text: "We have a sharper founder story and stronger narrative design proof points now.",
      at: "2026-04-30T12:00:00.000Z",
    });
    const proposal = buildPortfolioEnrichmentProposal({
      portalId: "portal-1",
      submission,
      currentDraft: draft,
      updates: {
        founderBio: "Former nurse building culturally competent period care for Black and Brown women.",
        strengths: "Community building\nNarrative design",
      },
      provider: "openai",
      model: "gpt-4o-mini",
    });

    expect(proposal.widgetIds).toEqual(["founder_snapshot"]);
    expect(proposal.summary).toBe("Founder snapshot proposal ready for review.");
    expect(proposal.changes).toEqual([
      expect.objectContaining({
        draftKey: "founderBio",
        canonicalPath: "snapshot.bio",
        widgetId: "founder_snapshot",
      }),
      expect.objectContaining({
        draftKey: "strengths",
        canonicalPath: "snapshot.strengths",
        widgetId: "founder_snapshot",
      }),
    ]);
  });

  it("keeps document submissions source-aware without auto-publishing them", () => {
    const draft = buildDraft();
    const submission = buildPortfolioContextSubmission({
      portalId: "portal-1",
      actorId: "user-1",
      actorType: "founder",
      kind: "document",
      widgetId: "venture_summary",
      text: "Deck notes about the company serving postpartum families.",
      fileRef: "storage://deck.pdf",
      metadata: {
        fileName: "deck.pdf",
      },
      at: "2026-04-30T12:00:00.000Z",
    });
    const proposal = buildPortfolioEnrichmentProposal({
      portalId: "portal-1",
      submission,
      currentDraft: draft,
      updates: {
        startupOneLiner: "Digital postpartum care support for Black and Brown families.",
      },
    });

    const nextState = applyPortfolioContextualizationState({
      submission,
      proposal,
    });

    expect(nextState.contextSubmissions[0]).toMatchObject({
      kind: "document",
      fileRef: "storage://deck.pdf",
      metadata: {
        fileName: "deck.pdf",
      },
    });
    expect(nextState.proposals[0]).toMatchObject({
      inputKind: "document",
      status: "proposed",
    });
    expect(nextState.latestActivity[0]).toMatchObject({
      summary: "Founder shared document for Venture summary: deck.pdf.",
      at: "2026-04-30T12:00:00.000Z",
      source: "founder_portal_update",
      widgetId: "venture_summary",
    });
  });

  it("allows context-only submissions to produce no visible proposal changes", () => {
    const draft = buildDraft();
    const submission = buildPortfolioContextSubmission({
      portalId: "portal-1",
      actorId: "user-1",
      actorType: "founder",
      kind: "context",
      text: "Background: my fundraising timeline is sensitive and should inform tone, not be published directly.",
      at: "2026-04-30T12:00:00.000Z",
    });
    const proposal = buildPortfolioEnrichmentProposal({
      portalId: "portal-1",
      submission,
      currentDraft: draft,
      updates: {},
    });

    expect(proposal.summary).toBe("No safe founder-facing changes were proposed yet.");
    expect(proposal.changes).toEqual([]);
    expect(proposal.activitySummary).toBeNull();

    const nextState = applyPortfolioContextualizationState({
      submission,
      proposal,
    });

    expect(nextState.latestActivity[0]).toMatchObject({
      summary: "Founder saved AI-only context.",
      at: "2026-04-30T12:00:00.000Z",
      source: "founder_portal_update",
      widgetId: null,
    });
  });

  it("builds update submissions that can feed both review and later activity paths", () => {
    const draft = buildDraft();
    const submission = buildPortfolioContextSubmission({
      portalId: "portal-1",
      actorId: "user-1",
      actorType: "founder",
      kind: "update",
      widgetId: "open_to",
      text: "We now want retailer intros and advisors with women’s health distribution experience.",
      at: "2026-04-30T12:00:00.000Z",
    });
    const proposal = buildPortfolioEnrichmentProposal({
      portalId: "portal-1",
      submission,
      currentDraft: draft,
      updates: {
        openToSelections: "Retail partners\nAdvisors",
        mentorExpertise: "Women’s health distribution",
      },
    });

    expect(resolveProposalWidgetIdsForDraftKeys(["openToSelections", "mentorExpertise"])).toEqual(["open_to"]);
    expect(proposal.widgetIds).toEqual(["open_to"]);
    expect(proposal.activitySummary).toBe(
      "Founder shared update: We now want retailer intros and advisors with women’s health distribution experience.",
    );
    expect(proposal.changes.map((change) => change.canonicalPath)).toEqual([
      "networkIntent.mentorExpertise",
      "networkIntent.openTo",
    ]);
  });

  it("stamps stored-gated provenance when a private AI proposal is persisted for audit", () => {
    const draft = buildDraft();
    const submission = buildPortfolioContextSubmission({
      portalId: "portal-1",
      actorId: "user-1",
      actorType: "founder",
      kind: "update",
      widgetId: "venture_summary",
      text: "Share this internally only until we confirm the positioning shift.",
      metadata: buildPortfolioSourceMetadata({
        source: "ai_enrichment",
        visibilityScope: "private_to_pathwai",
        enableStoredGated: true,
      }),
      at: "2026-04-30T12:00:00.000Z",
    });
    const proposal = buildPortfolioEnrichmentProposal({
      portalId: "portal-1",
      submission,
      currentDraft: draft,
      updates: {
        startupOneLiner: "Internal positioning update for clinic operator workflow tooling.",
      },
      metadata: buildPortfolioSourceMetadata({
        source: "ai_enrichment",
        visibilityScope: "private_to_pathwai",
        enableStoredGated: true,
      }),
    });

    const nextState = applyPortfolioContextualizationState({
      submission,
      proposal,
    });

    expect(nextState.provenance["venture.oneLiner"]).toMatchObject({
      source: "ai_enrichment",
      trustTier: "stored_gated",
      requiredScopes: ["operator:internal_notes"],
    });
    expect(nextState.latestActivity[0]).toMatchObject({
      source: "founder_portal_update",
      trustTier: "stored_gated",
      requiredScopes: ["operator:internal_notes"],
    });
  });
});
