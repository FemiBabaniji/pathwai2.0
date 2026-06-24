import { describe, expect, it } from "vitest";
import {
  applyUngateToPortfolioStoredState,
  listActiveAcceleratorGatedFields,
  listFounderVisibleAcceleratorGatedFields,
  loadTenantAcceleratorGatedFields,
} from "@/lib/accelerator/gated-fields";
import {
  hashPortfolioGatedValue,
  isPortfolioFieldCurrentlyGated,
  normalizePortfolioStoredState,
} from "@/lib/accelerator/portfolio/provenance";
import { buildFounderPortalStateUpdateColumns } from "@/lib/founder/published-runtime-repository";
import { parseAcceleratorPublishedSnapshot } from "@/lib/accelerator/published-snapshot";
import { buildAcceleratorPublishedSnapshot } from "./tenant-portfolio-index.fixtures";
import { createSupabaseMock } from "../helpers/supabase";

describe("accelerator gated fields", () => {
  it("builds admin and founder audit rows from stored-gated provenance", () => {
    const storedState = {
      updatedAt: "2026-05-11T11:00:00.000Z",
      provenance: {
        "networkIntent.openTo": {
          source: "ai_enrichment",
          trustTier: "stored_gated",
          accessGate: "operator:internal_notes",
          requiredScopes: ["operator:internal_notes"],
          updatedAt: "2026-05-11T11:00:00.000Z",
          gatedReason: "Operator marked this as legal-disclosure.",
          gatedAt: "2026-05-11T11:00:00.000Z",
          lastValueHash: null,
        },
      },
      latestActivity: [],
      contextSubmissions: [
        {
          id: "submission-1",
          portalId: "portal-1",
          actorId: "founder-1",
          actorType: "founder",
          kind: "update",
          widgetId: "open_to",
          text: "Keep this private for Pathwai.",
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
          id: "proposal-1",
          portalId: "portal-1",
          widgetIds: ["open_to"],
          sourceSubmissionId: "submission-1",
          summary: "Private Pathwai match guidance.",
          inputKind: "update",
          activitySummary: null,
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
          provider: "openai",
          model: "gpt-4o-mini",
          metadata: {
            visibilityScope: "private_to_pathwai",
            sourceTrustTier: "stored_gated",
            requiredScopes: ["operator:internal_notes"],
            gatedReason: "Operator marked this as legal-disclosure.",
          },
          createdAt: "2026-05-11T11:00:00.000Z",
          confirmedAt: null,
        },
      ],
      matchFeedback: [],
      documentProcessing: {},
    } as const;

    const adminRows = listActiveAcceleratorGatedFields({
      portalId: "portal-1",
      storedState,
    });
    const founderRows = listFounderVisibleAcceleratorGatedFields({
      portalId: "portal-1",
      storedState,
    });

    expect(adminRows).toEqual([
      expect.objectContaining({
        provenanceId: "portal-1:networkIntent.openTo",
        portalId: "portal-1",
        canonicalPath: "networkIntent.openTo",
        requiredScopes: ["operator:internal_notes"],
        reason: "Operator marked this as legal-disclosure.",
        gatedAt: "2026-05-11T11:00:00.000Z",
        lastValueHash: hashPortfolioGatedValue("Clinic operators"),
      }),
    ]);
    expect(founderRows).toEqual([
      expect.objectContaining({
        provenanceId: "portal-1:networkIntent.openTo",
        value: "Clinic operators",
        reason: "Operator marked this as legal-disclosure.",
      }),
    ]);
  });

  it("supports temporary ungating without destroying the original gate", () => {
    const storedState = {
      updatedAt: "2026-05-11T11:00:00.000Z",
      provenance: {
        "networkIntent.openTo": {
          source: "ai_enrichment",
          trustTier: "stored_gated",
          accessGate: "operator:internal_notes",
          requiredScopes: ["operator:internal_notes"],
          updatedAt: "2026-05-11T11:00:00.000Z",
          gatedReason: "Operator marked this as legal-disclosure.",
          gatedAt: "2026-05-11T11:00:00.000Z",
          lastValueHash: hashPortfolioGatedValue("Clinic operators"),
        },
      },
      latestActivity: [],
      contextSubmissions: [],
      proposals: [],
      matchFeedback: [],
      documentProcessing: {},
    } as const;

    const nextState = applyUngateToPortfolioStoredState({
      storedState,
      canonicalPath: "networkIntent.openTo",
      reason: "Policy changed for this week.",
      ungatedAt: "2026-05-12T09:00:00.000Z",
      ungatedUntil: "2026-05-13T09:00:00.000Z",
    });
    const nextProvenance = nextState.provenance["networkIntent.openTo"];

    expect(nextProvenance.ungatedReason).toBe("Policy changed for this week.");
    expect(isPortfolioFieldCurrentlyGated({
      provenance: nextProvenance,
      now: new Date("2026-05-12T12:00:00.000Z"),
    })).toBe(false);
    expect(isPortfolioFieldCurrentlyGated({
      provenance: nextProvenance,
      now: new Date("2026-05-14T12:00:00.000Z"),
    })).toBe(true);
  });

  it("loads active gated rows from tenant portal snapshots", async () => {
    const snapshot = buildAcceleratorPublishedSnapshot({
      startupName: "Sora Health",
      founderName: "Naomi Clarke",
    });
    snapshot.portfolioState = {
      provenance: {
        "networkIntent.openTo": {
          source: "ai_enrichment",
          trustTier: "stored_gated",
          accessGate: "operator:internal_notes",
          requiredScopes: ["operator:internal_notes"],
          updatedAt: "2026-05-11T11:00:00.000Z",
          gatedReason: "Operator marked this as legal-disclosure.",
          gatedAt: "2026-05-11T11:00:00.000Z",
        },
      },
      latestActivity: [],
      contextSubmissions: [
        {
          id: "submission-1",
          portalId: "portal-1",
          actorId: "founder-1",
          actorType: "founder",
          kind: "update",
          widgetId: "open_to",
          text: "Keep this private for Pathwai.",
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
          id: "proposal-1",
          portalId: "portal-1",
          widgetIds: ["open_to"],
          sourceSubmissionId: "submission-1",
          summary: "Private Pathwai match guidance.",
          inputKind: "update",
          activitySummary: null,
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
          provider: "openai",
          model: "gpt-4o-mini",
          metadata: {
            visibilityScope: "private_to_pathwai",
            sourceTrustTier: "stored_gated",
            requiredScopes: ["operator:internal_notes"],
            gatedReason: "Operator marked this as legal-disclosure.",
          },
          createdAt: "2026-05-11T11:00:00.000Z",
          confirmedAt: null,
        },
      ],
      matchFeedback: [],
      documentProcessing: {},
    };
    snapshot.portalLedger = snapshot.portfolioState;
    const storedColumns = buildFounderPortalStateUpdateColumns({
      portalState: snapshot,
      updatedAt: "2026-05-11T11:00:00.000Z",
    });

    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: [
            {
              id: "portal-1",
              tenant_id: "tenant-1",
              ...storedColumns,
            },
          ],
          error: null,
        };
      }

      return { data: null, error: null };
    });

    const normalizedState = normalizePortfolioStoredState(snapshot.portfolioState);
    const parsedState = parseAcceleratorPublishedSnapshot(snapshot)?.portfolioState ?? null;
    expect(normalizedState).not.toBeNull();
    expect(parsedState).not.toBeNull();
    expect(listActiveAcceleratorGatedFields({
      portalId: "portal-1",
      storedState: normalizedState,
    })).toHaveLength(1);
    expect(listActiveAcceleratorGatedFields({
      portalId: "portal-1",
      storedState: parsedState,
    })).toHaveLength(1);

    await expect(loadTenantAcceleratorGatedFields({
      db: db as never,
      tenantId: "tenant-1",
    })).resolves.toEqual([
      expect.objectContaining({
        provenanceId: "portal-1:networkIntent.openTo",
        portalId: "portal-1",
        canonicalPath: "networkIntent.openTo",
        reason: "Operator marked this as legal-disclosure.",
      }),
    ]);
  });
});
