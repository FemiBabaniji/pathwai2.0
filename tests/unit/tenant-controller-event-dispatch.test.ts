import { describe, expect, it, vi } from "vitest";
import {
  buildTenantControllerEventRequestFromRecommendation,
  buildTenantIndexRefreshRequestedEvent,
  buildTenantInsightProposedEvent,
  buildTenantMatchesRecomputedEvent,
  buildTenantPortalEnrichmentRequestedEvent,
  buildTenantControllerRecommendations,
  buildTenantCohortInsights,
  buildTenantFounderMatchEdges,
  buildTenantControllerEventProposalSummary,
  dispatchTenantControllerEvent,
} from "@/lib/accelerator/tenant-controller";
import { buildMultiFounderTenantIndexFixture } from "./tenant-controller-capabilities.fixtures";

function createRpcOnlyDb() {
  return {
    rpc: vi.fn().mockResolvedValue({ data: "evt-1", error: null }),
    from: vi.fn(() => {
      throw new Error("dispatchTenantControllerEvent must not mutate portal rows directly");
    }),
  };
}

describe("tenant controller event dispatch", () => {
  it("converts capability insights into explainable proposal events without escalating write authority", () => {
    const index = buildMultiFounderTenantIndexFixture();
    const insight = buildTenantCohortInsights({ index }).find((entry) => entry.title === "Low-signal founder profiles need enrichment");
    if (!insight) {
      throw new Error("Expected low-signal insight fixture");
    }

    const event = buildTenantInsightProposedEvent({
      insight,
    });

    expect(event).toMatchObject({
      kind: "TENANT_INSIGHT_PROPOSED",
      writePolicy: "propose_only",
      relatedPortalIds: ["portal-sparrow"],
      payload: {
        capability: "operator_alerts",
        title: "Low-signal founder profiles need enrichment",
      },
    });
    expect(buildTenantControllerEventProposalSummary(event)).toBe(
      "Proposed tenant insight: Low-signal founder profiles need enrichment",
    );
  });

  it("converts enrichment recommendations into portal-targeted requests while preserving proposal-only authority", () => {
    const index = buildMultiFounderTenantIndexFixture();
    const recommendation = buildTenantControllerRecommendations({ index }).find((entry) => entry.targetWidgetId === "open_to");
    if (!recommendation) {
      throw new Error("Expected sparse-profile enrichment recommendation fixture");
    }

    const event = buildTenantControllerEventRequestFromRecommendation({
      recommendation,
    });

    expect(event).toMatchObject({
      kind: "TENANT_PORTAL_ENRICHMENT_REQUESTED",
      writePolicy: "propose_only",
      targetPortalIds: ["portal-sparrow"],
      payload: {
        targetPortalId: "portal-sparrow",
        targetWidgetId: "open_to",
      },
    });
  });

  it("converts multi-portal recommendations into explainable insight proposals instead of hidden write events", () => {
    const index = buildMultiFounderTenantIndexFixture();
    const recommendation = buildTenantControllerRecommendations({ index }).find((entry) => (
      entry.capability === "founder_matching"
      && entry.relatedPortalIds.length === 2
    ));
    if (!recommendation) {
      throw new Error("Expected founder intro recommendation fixture");
    }

    const event = buildTenantControllerEventRequestFromRecommendation({
      recommendation,
    });

    expect(event).toMatchObject({
      kind: "TENANT_INSIGHT_PROPOSED",
      writePolicy: "propose_only",
      relatedPortalIds: ["portal-atlas", "portal-beacon"],
      targetPortalIds: [],
      payload: {
        capability: "founder_matching",
        title: "Propose a founder intro between Atlas Health and Beacon Care",
      },
    });
  });

  it("rejects read-only event requests from dispatch while still allowing proposal objects to exist", async () => {
    const index = buildMultiFounderTenantIndexFixture();
    const matchEdges = buildTenantFounderMatchEdges({ index });
    const event = buildTenantMatchesRecomputedEvent({
      tenantId: "tenant-1",
      matchEdges,
      recordCount: index.recordCount,
    });

    const result = await dispatchTenantControllerEvent({
      event,
    });

    expect(result).toEqual({
      ok: false,
      status: 400,
      error: "read_only tenant-controller events cannot be dispatched or proposed as write-capable actions",
      tenantId: "tenant-1",
      kind: "TENANT_MATCHES_RECOMPUTED",
      writePolicy: "read_only",
    });
  });

  it("returns proposal-only results without touching the database for propose-only events", async () => {
    const db = createRpcOnlyDb();
    const event = buildTenantIndexRefreshRequestedEvent({
      tenantId: "tenant-1",
      reason: "Founder profile publish completed.",
      relatedPortalIds: ["portal-atlas"],
    });

    const result = await dispatchTenantControllerEvent({
      db: db as never,
      event,
    });

    expect(result).toEqual({
      ok: true,
      tenantId: "tenant-1",
      kind: "TENANT_INDEX_REFRESH_REQUESTED",
      writePolicy: "propose_only",
      applied: false,
      proposed: true,
      eventIds: [],
      relatedPortalIds: ["portal-atlas"],
      targetPortalIds: ["portal-atlas"],
    });
    expect(db.rpc).not.toHaveBeenCalled();
    expect(db.from).not.toHaveBeenCalled();
  });

  it("dispatches apply-via-portal-event requests through engagement events and never through direct row mutation", async () => {
    const db = createRpcOnlyDb();
    const event = buildTenantPortalEnrichmentRequestedEvent({
      tenantId: "tenant-1",
      capability: "operator_alerts",
      action: "Ask Sparrow Labs to complete networking profile signals",
      rationale: "Sparrow Labs is missing enough portfolio signals to support reliable cohort matching and recommendations.",
      targetPortalId: "portal-sparrow",
      targetWidgetId: "open_to",
      relatedPortalIds: ["portal-sparrow"],
      writePolicy: "apply_via_portal_event",
      actor: {
        type: "system",
      },
    });

    const result = await dispatchTenantControllerEvent({
      db: db as never,
      event,
    });

    expect(db.rpc).toHaveBeenCalledWith("insert_engagement_event", expect.objectContaining({
      p_engagement_id: "portal-sparrow",
      p_event_type: "tenant_controller_portal_enrichment_requested",
      p_actor_type: "system",
      p_payload: expect.objectContaining({
        tenantControllerEventKind: "TENANT_PORTAL_ENRICHMENT_REQUESTED",
        writePolicy: "apply_via_portal_event",
        targetPortalId: "portal-sparrow",
        payload: expect.objectContaining({
          targetWidgetId: "open_to",
        }),
      }),
    }));
    expect(db.from).not.toHaveBeenCalled();
    expect(result).toEqual({
      ok: true,
      tenantId: "tenant-1",
      kind: "TENANT_PORTAL_ENRICHMENT_REQUESTED",
      writePolicy: "apply_via_portal_event",
      applied: true,
      proposed: true,
      eventIds: ["evt-1"],
      relatedPortalIds: ["portal-sparrow"],
      targetPortalIds: ["portal-sparrow"],
    });
  });
});
