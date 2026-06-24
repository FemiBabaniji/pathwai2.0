import { describe, expect, it } from "vitest";
import { buildFounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import {
  applyPortfolioContextualizationState,
  buildPortfolioContextSubmission,
  buildPortfolioEnrichmentProposal,
} from "@/lib/accelerator/portfolio";
import { buildBfnSamplePortalDataPack } from "@/lib/accelerator/demo/bfn-sample-portal";
import {
  loadPersistedPortfolioProposalProjectionsForPortal,
  mergePortfolioProposalLifecycle,
  persistPortfolioProposalProjection,
} from "@/lib/accelerator/background-jobs/proposal-projections";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

function buildProposalFixture() {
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
  };
}

describe("accelerator proposal projections", () => {
  it("persists and reloads a durable proposal projection with source submission context", async () => {
    const fixture = buildProposalFixture();
    let storedRow: Record<string, unknown> | null = null;

    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_portfolio_proposal_projections" && state.action === "upsert") {
        storedRow = state.values as Record<string, unknown>;
        return { data: null, error: null };
      }

      if (state.table === "accelerator_portfolio_proposal_projections" && state.action === "select") {
        return { data: storedRow ? [storedRow] : [], error: null };
      }

      return { data: null, error: null };
    });

    const result = await persistPortfolioProposalProjection({
      db: db as never,
      tenantId: "tenant-1",
      portalId: "portal-1",
      proposal: fixture.proposal,
      sourceSubmission: fixture.submission,
      reason: "founder_ai_enrichment_proposed",
      triggerEventType: "founder_ai_enrichment_proposed",
    });

    expect(result).toMatchObject({
      tenantId: "tenant-1",
      portalId: "portal-1",
      proposalId: fixture.proposal.id,
      status: "proposed",
    });
    expect(findQuery(db.queries, "accelerator_portfolio_proposal_projections", "upsert")?.values).toMatchObject({
      proposal_id: fixture.proposal.id,
      tenant_id: "tenant-1",
      portal_id: "portal-1",
      status: "proposed",
      last_reason: "founder_ai_enrichment_proposed",
      last_trigger_event_type: "founder_ai_enrichment_proposed",
    });

    const projections = await loadPersistedPortfolioProposalProjectionsForPortal({
      db: db as never,
      tenantId: "tenant-1",
      portalId: "portal-1",
    });

    expect(projections).toHaveLength(1);
    expect(projections[0]).toMatchObject({
      proposalId: fixture.proposal.id,
      sourceSubmissionId: fixture.submission.id,
      proposal: {
        id: fixture.proposal.id,
        status: "proposed",
      },
      sourceSubmission: {
        id: fixture.submission.id,
        kind: "update",
      },
    });
  });

  it("keeps stored proposal lifecycle canonical while letting persisted rows fill read gaps", () => {
    const fixture = buildProposalFixture();
    const merged = mergePortfolioProposalLifecycle({
      storedState: {
        ...fixture.storedState,
        proposals: [
          {
            ...fixture.proposal,
            status: "edited",
          },
        ],
      },
      persistedProjections: [
        {
          proposalId: fixture.proposal.id,
          tenantId: "tenant-1",
          portalId: "portal-1",
          sourceSubmissionId: fixture.submission.id,
          proposal: fixture.proposal,
          sourceSubmission: fixture.submission,
          projectedAt: "2026-04-30T12:01:00.000Z",
          lastReason: "founder_ai_enrichment_proposed",
          lastTriggerEventType: "founder_ai_enrichment_proposed",
        },
      ],
    });

    expect(merged.proposals).toHaveLength(1);
    expect(merged.proposals[0]?.status).toBe("edited");
    expect(merged.sourceSubmissionByProposalId.get(fixture.proposal.id)).toMatchObject({
      id: fixture.submission.id,
    });
  });
});
