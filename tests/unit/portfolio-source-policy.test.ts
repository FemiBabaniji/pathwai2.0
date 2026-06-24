import { describe, expect, it } from "vitest";
import {
  applyPortfolioStoredStateMutation,
  buildPortfolioSourceMetadata,
  formatPortfolioSourceLabel,
  resolvePortfolioAppliedMutationSource,
  resolvePortfolioMutationPersistenceMode,
  resolvePortfolioMutationTrustTier,
  resolvePortfolioSourceTrustTier,
} from "@/lib/accelerator/portfolio";

describe("portfolio source policy", () => {
  it("keeps trust tier, persistence, and labels aligned for portfolio mutation sources", () => {
    expect(resolvePortfolioSourceTrustTier("founder_portal_update")).toBe("self_asserted_unverified");
    expect(resolvePortfolioMutationPersistenceMode("founder_portal_update")).toBe("apply_directly");
    expect(formatPortfolioSourceLabel("founder_portal_update")).toBe("Founder edit");

    expect(resolvePortfolioSourceTrustTier("operator_update")).toBe("operator_confirmed");
    expect(resolvePortfolioMutationPersistenceMode("operator_update")).toBe("apply_directly");
    expect(formatPortfolioSourceLabel("operator_update")).toBe("Operator edit");

    expect(resolvePortfolioSourceTrustTier("ai_enrichment")).toBe("ai_inferred_unconfirmed");
    expect(resolvePortfolioMutationPersistenceMode("ai_enrichment")).toBe("proposal_required");
    expect(formatPortfolioSourceLabel("ai_enrichment")).toBe("AI enrichment");
  });

  it("persists derived trust tiers alongside provenance and activity entries", () => {
    const next = applyPortfolioStoredStateMutation({
      source: "operator_update",
      changedCanonicalPaths: ["venture.oneLiner"],
      at: "2026-05-13T15:00:00.000Z",
      summary: "Operator approved a venture summary update.",
      widgetId: "venture_summary",
    });

    expect(next.provenance["venture.oneLiner"]).toMatchObject({
      source: "operator_update",
      trustTier: "operator_confirmed",
    });
    expect(next.latestActivity[0]).toMatchObject({
      source: "operator_update",
      trustTier: "operator_confirmed",
    });
    expect(next.updatedAt).toBe("2026-05-13T15:00:00.000Z");
  });

  it("marks private AI provenance as stored-gated when the feature flag path is enabled", () => {
    const metadata = buildPortfolioSourceMetadata({
      source: "ai_enrichment",
      visibilityScope: "private_to_pathwai",
      enableStoredGated: true,
    });

    expect(resolvePortfolioMutationPersistenceMode({
      source: "ai_enrichment",
      visibilityScope: "private_to_pathwai",
      enableStoredGated: true,
    })).toBe("store_gated");
    expect(resolvePortfolioMutationTrustTier({
      source: "ai_enrichment",
      visibilityScope: "private_to_pathwai",
      enableStoredGated: true,
    })).toBe("stored_gated");
    expect(metadata).toMatchObject({
      sourceTrustTier: "stored_gated",
      sourcePersistenceMode: "store_gated",
      requiredScopes: ["operator:internal_notes"],
    });
  });

  it("drops unrecognized field scopes from stored gated metadata", () => {
    const metadata = buildPortfolioSourceMetadata({
      source: "ai_enrichment",
      visibilityScope: "private_to_pathwai",
      enableStoredGated: true,
      requiredScopes: ["operator:internal_notes", "invalid:scope" as never],
    });

    expect(metadata).toMatchObject({
      requiredScopes: ["operator:internal_notes"],
    });
  });

  it("maps approved proposal writes onto the approver trust tier", () => {
    expect(resolvePortfolioAppliedMutationSource({ approverType: "founder" })).toBe("founder_portal_update");
    expect(resolvePortfolioAppliedMutationSource({ approverType: "operator" })).toBe("operator_update");
    expect(resolvePortfolioAppliedMutationSource({ approverType: null })).toBe("founder_portal_update");
  });
});
