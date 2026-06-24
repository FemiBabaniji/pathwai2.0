import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  applyAtomicAcceleratorPortalMutationMock,
  buildUpdatedAcceleratorPortalStateWriteBundleMock,
  loadAcceleratorPortalContextMock,
} = vi.hoisted(() => ({
  applyAtomicAcceleratorPortalMutationMock: vi.fn(),
  buildUpdatedAcceleratorPortalStateWriteBundleMock: vi.fn(),
  loadAcceleratorPortalContextMock: vi.fn(),
}));

vi.mock("@/lib/accelerator/update-packet/service", () => ({
  buildUpdatedAcceleratorPortalStateWriteBundle: buildUpdatedAcceleratorPortalStateWriteBundleMock,
  loadAcceleratorPortalContext: loadAcceleratorPortalContextMock,
}));

vi.mock("@/lib/accelerator/portfolio/apply-atomic-accelerator-portal-mutation", () => ({
  applyAtomicAcceleratorPortalMutation: applyAtomicAcceleratorPortalMutationMock,
}));

import { ungateAcceleratorGatedField } from "@/lib/accelerator/gated-fields";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

function buildStoredState() {
  return {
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
        lastValueHash: "hash-1",
      },
    },
    latestActivity: [],
    contextSubmissions: [],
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
}

describe("ungateAcceleratorGatedField", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    buildUpdatedAcceleratorPortalStateWriteBundleMock.mockImplementation(({ portfolioState }) => ({
      portalState: portfolioState,
      portalStateGated: {
        gated: true,
      },
    }));
    applyAtomicAcceleratorPortalMutationMock.mockResolvedValue({
      eventIds: ["event-1"],
    });
  });

  it("clears the active gate row after persisting the portfolio ungate", async () => {
    const storedState = buildStoredState();
    loadAcceleratorPortalContextMock.mockResolvedValue({
      portal: {
        id: "portal-1",
        name: "Sora Health",
      },
      snapshot: {
        portfolioState: storedState,
      },
    });

    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_field_access_gates" && state.action === "update") {
        return {
          data: [
            {
              id: "gate-1",
            },
          ],
          error: null,
        };
      }

      return { data: null, error: null };
    });

    const result = await ungateAcceleratorGatedField({
      db: db as never,
      tenantId: "tenant-1",
      portalId: "portal-1",
      canonicalPath: "networkIntent.openTo",
      actorUserId: "user-1",
      reason: "Policy changed for this week.",
      ungatedUntil: "2026-05-13T09:00:00.000Z",
    });

    expect(loadAcceleratorPortalContextMock).toHaveBeenCalledWith({
      db: db as never,
      tenantId: "tenant-1",
      portalId: "portal-1",
    });
    expect(buildUpdatedAcceleratorPortalStateWriteBundleMock).toHaveBeenCalledWith(expect.objectContaining({
      portalName: "Sora Health",
      updateSource: "operator_update",
    }));
    expect(buildUpdatedAcceleratorPortalStateWriteBundleMock.mock.calls[0]?.[0]?.portfolioState.provenance["networkIntent.openTo"]).toEqual(expect.objectContaining({
      ungatedReason: "Policy changed for this week.",
      ungatedUntil: "2026-05-13T09:00:00.000Z",
    }));
    expect(applyAtomicAcceleratorPortalMutationMock).toHaveBeenCalledWith(expect.objectContaining({
      db: db as never,
      engagementId: "portal-1",
      tenantId: "tenant-1",
      portalName: "Sora Health",
      events: [
        expect.objectContaining({
          eventType: "accelerator_gated_field_ungated",
          actorId: "user-1",
          actorType: "operator",
          payload: expect.objectContaining({
            canonicalPath: "networkIntent.openTo",
            provenanceId: "portal-1:networkIntent.openTo",
            reason: "Policy changed for this week.",
            requiredScopes: ["operator:internal_notes"],
            lastValueHash: "hash-1",
            ungatedUntil: "2026-05-13T09:00:00.000Z",
          }),
        }),
      ],
    }));

    const clearQuery = findQuery(
      db.queries,
      "accelerator_field_access_gates",
      "update",
      (query) => (
        query.filters.some((filter) => filter.op === "eq" && filter.column === "tenant_id" && filter.value === "tenant-1")
        && query.filters.some((filter) => filter.op === "eq" && filter.column === "portal_id" && filter.value === "portal-1")
        && query.filters.some((filter) => filter.op === "eq" && filter.column === "field_path" && filter.value === "networkIntent.openTo")
        && query.filters.some((filter) => filter.op === "is" && filter.column === "cleared_at" && filter.value === null)
      ),
    );

    expect(clearQuery?.values).toEqual(expect.objectContaining({
      cleared_at: expect.any(String),
      cleared_reason: "Policy changed for this week.",
      cleared_by_actor_id: "user-1",
      cleared_by_actor_type: "operator",
    }));
    expect(result).toEqual(expect.objectContaining({
      eventId: "event-1",
      row: expect.objectContaining({
        canonicalPath: "networkIntent.openTo",
      }),
    }));
  });
});
