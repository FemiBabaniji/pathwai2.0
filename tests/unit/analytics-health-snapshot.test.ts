import { describe, expect, it } from "vitest";
import {
  buildAnalyticsHealthDashboardSummary,
  buildAnalyticsHealthSnapshot,
} from "@/lib/accelerator/analytics-health";
import {
  loadPersistedTenantAnalyticsHealthSnapshot,
  persistTenantAnalyticsHealthSnapshot,
} from "@/lib/accelerator/background-jobs/tenant-analytics-health-snapshots";
import {
  buildTenantControllerRecommendations,
  buildTenantCohortInsights,
  buildTenantFounderMatchEdges,
} from "@/lib/accelerator/tenant-controller";
import {
  buildTenantCapabilityFixtureIndex,
  buildTenantCapabilityRecord,
} from "./tenant-controller-capabilities.fixtures";
import { buildAcceleratorPublishedSnapshot } from "./tenant-portfolio-index.fixtures";
import { createSupabaseMock } from "../helpers/supabase";

function buildSnapshotFixture() {
  const portalStrong = {
    ...buildTenantCapabilityRecord({
      portalId: "portal-strong",
      portalSlug: "atlas-health",
      startupName: "Atlas Health",
      founderName: "Alicia Stone",
      founderEmail: "alicia@atlas.example.com",
      founderLocation: "Toronto",
      founderBio: "Building a care navigation platform.",
      headline: "Care navigation for newcomer families",
      stage: "MVP",
      industries: ["Health Tech"],
      openTo: ["Peer Mentorship", "Investors"],
      supportAreas: ["Fundraising"],
      expertiseOffered: ["Clinical Operations"],
      strengths: ["Product Strategy"],
      goals: ["Hospital pilots"],
      updatedAt: "2026-05-09T12:00:00.000Z",
    }),
    readinessScore: 92,
    readinessLabel: "Network-ready",
    publishedAt: "2026-04-01T12:00:00.000Z",
    lastActivityAt: "2026-05-09T12:00:00.000Z",
  };
  const portalSparse = {
    ...buildTenantCapabilityRecord({
      portalId: "portal-sparse",
      portalSlug: "sparrow-labs",
      startupName: "Sparrow Labs",
      founderName: "Sara Pope",
      founderEmail: "sara@sparrow.example.com",
      founderLocation: "Montreal",
      headline: null,
      founderBio: null,
      stage: null,
      industries: [],
      openTo: ["Investors"],
      supportAreas: ["Fundraising"],
      expertiseOffered: [],
      strengths: [],
      goals: [],
      updatedAt: "2026-01-01T12:00:00.000Z",
    }),
    readinessScore: 43,
    readinessLabel: "Needs more signal",
    publishedAt: "2026-01-01T12:00:00.000Z",
    lastActivityAt: "2026-01-01T12:00:00.000Z",
  };
  const portalPeer = {
    ...buildTenantCapabilityRecord({
      portalId: "portal-peer",
      portalSlug: "beacon-care",
      startupName: "Beacon Care",
      founderName: "Bianca Reed",
      founderEmail: "bianca@beacon.example.com",
      founderLocation: "Toronto",
      founderBio: "Improving family care coordination with AI.",
      headline: "Family care coordination with an AI assistant",
      stage: "MVP",
      industries: ["Health Tech"],
      openTo: ["Peer Mentorship"],
      supportAreas: ["Fundraising"],
      expertiseOffered: ["Fundraising"],
      strengths: ["Clinical Operations"],
      goals: ["Provider pilots"],
      updatedAt: "2026-05-08T12:00:00.000Z",
    }),
    readinessScore: 88,
    readinessLabel: "Network-ready",
    publishedAt: "2026-04-02T12:00:00.000Z",
    lastActivityAt: "2026-05-08T12:00:00.000Z",
  };

  const index = buildTenantCapabilityFixtureIndex([
    portalStrong,
    portalSparse,
    portalPeer,
  ]);
  const matchEdges = buildTenantFounderMatchEdges({
    index,
    generatedAt: "2026-05-10T12:00:00.000Z",
  });
  const insights = buildTenantCohortInsights({
    index,
    generatedAt: "2026-05-10T12:00:00.000Z",
  });
  const recommendations = buildTenantControllerRecommendations({
    index,
    matchEdges,
    insights,
    generatedAt: "2026-05-10T12:00:00.000Z",
  });

  const strongSnapshot = buildAcceleratorPublishedSnapshot({
    startupName: "Atlas Health",
    founderName: "Alicia Stone",
  });
  strongSnapshot.acceleratorPresentation.readinessScore = 92;
  strongSnapshot.acceleratorPresentation.readinessLabel = "Network-ready";
  strongSnapshot.portfolioState = {
    provenance: {
      "networkIntent.openTo": {
        source: "founder_portal_update",
        updatedAt: "2026-05-09T12:00:00.000Z",
      },
    },
    latestActivity: [{
      summary: "Founder refreshed networking asks.",
      at: "2026-05-09T12:00:00.000Z",
      source: "founder_portal_update",
      widgetId: "open_to",
    }],
    contextSubmissions: [],
    proposals: [],
    matchFeedback: [],
  };

  const sparseSnapshot = buildAcceleratorPublishedSnapshot({
    startupName: "Sparrow Labs",
    founderName: "Sara Pope",
    sparse: true,
  });
  sparseSnapshot.acceleratorPresentation.readinessScore = 43;
  sparseSnapshot.acceleratorPresentation.readinessLabel = "Needs more signal";
  sparseSnapshot.portfolioState = {
    provenance: {},
    latestActivity: [],
    contextSubmissions: [],
    proposals: [],
    matchFeedback: [],
  };

  const peerSnapshot = buildAcceleratorPublishedSnapshot({
    startupName: "Beacon Care",
    founderName: "Bianca Reed",
  });
  peerSnapshot.acceleratorPresentation.readinessScore = 88;
  peerSnapshot.acceleratorPresentation.readinessLabel = "Network-ready";
  peerSnapshot.portfolioState = {
    provenance: {
      "snapshot.bio": {
        source: "founder_portal_update",
        updatedAt: "2026-05-08T12:00:00.000Z",
      },
    },
    latestActivity: [{
      summary: "Founder updated traction and asks.",
      at: "2026-05-08T12:00:00.000Z",
      source: "founder_portal_update",
      widgetId: "venture_summary",
    }],
    contextSubmissions: [],
    proposals: [],
    matchFeedback: [],
  };

  const snapshot = buildAnalyticsHealthSnapshot({
    index,
    portalStates: [
      {
        portalId: portalStrong.portalId,
        portalSlug: portalStrong.portalSlug,
        portalName: portalStrong.startupName,
        createdAt: "2026-04-01T10:00:00.000Z",
        updatedAt: "2026-05-09T12:00:00.000Z",
        record: portalStrong,
        snapshot: strongSnapshot,
        portfolioState: strongSnapshot.portfolioState ?? null,
      },
      {
        portalId: portalSparse.portalId,
        portalSlug: portalSparse.portalSlug,
        portalName: portalSparse.startupName,
        createdAt: "2026-01-01T10:00:00.000Z",
        updatedAt: "2026-01-01T12:00:00.000Z",
        record: portalSparse,
        snapshot: sparseSnapshot,
        portfolioState: sparseSnapshot.portfolioState ?? null,
      },
      {
        portalId: portalPeer.portalId,
        portalSlug: portalPeer.portalSlug,
        portalName: portalPeer.startupName,
        createdAt: "2026-04-02T10:00:00.000Z",
        updatedAt: "2026-05-08T12:00:00.000Z",
        record: portalPeer,
        snapshot: peerSnapshot,
        portfolioState: peerSnapshot.portfolioState ?? null,
      },
    ],
    events: [
      {
        portalId: "portal-strong",
        eventType: "accelerator_founder_intake_received",
        createdAt: "2026-04-01T09:00:00.000Z",
        payload: {},
      },
      {
        portalId: "portal-strong",
        eventType: "founder_networking_portal_bootstrapped",
        createdAt: "2026-04-01T12:00:00.000Z",
        payload: {},
      },
      {
        portalId: "portal-strong",
        eventType: "founder_context_submitted",
        createdAt: "2026-04-02T09:00:00.000Z",
        payload: { widgetId: "venture_summary" },
      },
      {
        portalId: "portal-strong",
        eventType: "founder_ai_enrichment_proposed",
        createdAt: "2026-04-02T10:00:00.000Z",
        payload: { proposalId: "proposal-1" },
      },
      {
        portalId: "portal-strong",
        eventType: "founder_ai_enrichment_edited",
        createdAt: "2026-04-02T11:00:00.000Z",
        payload: { proposalId: "proposal-1" },
      },
      {
        portalId: "portal-strong",
        eventType: "founder_ai_enrichment_confirmed",
        createdAt: "2026-04-02T12:00:00.000Z",
        payload: { proposalId: "proposal-1" },
      },
      {
        portalId: "portal-strong",
        eventType: "accelerator_network_directory_search_executed",
        createdAt: "2026-05-10T10:00:00.000Z",
        payload: {
          sourcePortalId: "portal-strong",
          matchedPortalIds: ["portal-peer"],
        },
      },
      {
        portalId: "portal-strong",
        eventType: "accelerator_network_directory_matches_viewed",
        createdAt: "2026-05-10T10:01:00.000Z",
        payload: {
          sourcePortalId: "portal-strong",
          matchedPortalIds: ["portal-peer"],
        },
      },
      {
        portalId: "portal-strong",
        eventType: "portal_viewed",
        createdAt: "2026-05-05T12:30:00.000Z",
        payload: {},
      },
      {
        portalId: "portal-strong",
        eventType: "founder_portal_updated",
        createdAt: "2026-05-05T13:00:00.000Z",
        payload: {},
      },
      {
        portalId: "portal-sparse",
        eventType: "accelerator_founder_intake_received",
        createdAt: "2026-01-01T09:00:00.000Z",
        payload: {},
      },
      {
        portalId: "portal-sparse",
        eventType: "founder_networking_portal_bootstrapped",
        createdAt: "2026-01-01T12:00:00.000Z",
        payload: {},
      },
      {
        portalId: "portal-peer",
        eventType: "accelerator_founder_intake_received",
        createdAt: "2026-04-02T09:00:00.000Z",
        payload: {},
      },
      {
        portalId: "portal-peer",
        eventType: "founder_networking_portal_bootstrapped",
        createdAt: "2026-04-02T12:00:00.000Z",
        payload: {},
      },
      {
        portalId: "portal-peer",
        eventType: "founder_portal_updated",
        createdAt: "2026-05-08T12:00:00.000Z",
        payload: {},
      },
    ],
    deliveries: [
      {
        id: "delivery-1",
        tenantId: "tenant-1",
        portalId: "portal-strong",
        campaignId: "campaign-1",
        campaignPurpose: "context_refresh",
        campaignAudience: "segment",
        campaignStatus: "sent",
        channel: "email",
        notificationKey: "delivery-1",
        founderName: "Alicia Stone",
        founderEmail: "alicia@atlas.example.com",
        startupName: "Atlas Health",
        portalSlug: "atlas-health",
        targetWidgetId: "venture_summary",
        rationale: "Refresh traction details.",
        actionUrl: "https://example.com/atlas",
        subject: "Share your latest founder update",
        bodyText: "Please refresh your profile.",
        bodyHtml: "<p>Please refresh your profile.</p>",
        status: "sent",
        scheduledFor: "2026-05-05T12:00:00.000Z",
        sentAt: "2026-05-05T12:00:00.000Z",
        processedAt: "2026-05-05T12:00:00.000Z",
        providerMessageId: "msg-1",
        fromAddress: "BFN <noreply@example.com>",
        errorMessage: null,
        metadataJson: {},
        createdBy: "user-1",
      },
      {
        id: "delivery-2",
        tenantId: "tenant-1",
        portalId: "portal-sparse",
        campaignId: "campaign-2",
        campaignPurpose: "stale_profile_nudge",
        campaignAudience: "segment",
        campaignStatus: "sent",
        channel: "email",
        notificationKey: "delivery-2",
        founderName: "Sara Pope",
        founderEmail: "sara@sparrow.example.com",
        startupName: "Sparrow Labs",
        portalSlug: "sparrow-labs",
        targetWidgetId: "open_to",
        rationale: "Profile is stale.",
        actionUrl: "https://example.com/sparrow",
        subject: "Your networking profile could use one more update",
        bodyText: "Please refresh your profile.",
        bodyHtml: "<p>Please refresh your profile.</p>",
        status: "suppressed",
        scheduledFor: "2026-05-05T12:00:00.000Z",
        sentAt: null,
        processedAt: "2026-05-05T12:00:00.000Z",
        providerMessageId: null,
        fromAddress: "BFN <noreply@example.com>",
        errorMessage: "Recipient is suppressed",
        metadataJson: {},
        createdBy: "user-1",
      },
    ],
    campaigns: [],
    matchEdges,
    insights,
    recommendations,
    capabilityGeneratedAt: "2026-05-10T12:00:00.000Z",
    generatedAt: "2026-05-10T12:00:00.000Z",
  });

  return snapshot;
}

describe("analytics-health snapshot", () => {
  it("builds durable portfolio, proposal, match, campaign, and lifecycle metrics from canonical events and projections", () => {
    const snapshot = buildSnapshotFixture();

    expect(snapshot.founderProfiles).toHaveLength(3);
    expect(snapshot.metrics.portalHealth.networkReadyRate).toBeGreaterThan(0.6);
    expect(snapshot.metrics.profileFreshness.staleProfileRate).toBeGreaterThan(0.3);
    expect(snapshot.metrics.proposalFunnel.proposalCreatedCount).toBe(1);
    expect(snapshot.metrics.proposalFunnel.proposalConfirmRate).toBe(1);
    expect(snapshot.metrics.matchAndSearch.searchQueryCount).toBe(1);
    expect(snapshot.metrics.matchAndSearch.introRecommendationCount).toBeGreaterThan(0);
    expect(snapshot.metrics.matchAndSearch.introActionRate).toBe(1);
    expect(snapshot.metrics.campaignPerformance.deliverySuccessRate).toBe(0.5);
    expect(snapshot.metrics.campaignPerformance.campaignResponseRate).toBe(1);
    expect(snapshot.metrics.lifecycle.medianTimeFromIntakeToPortalReadyHours).toBeGreaterThan(0);
    expect(snapshot.tenantHealthScore.overall).toBeGreaterThan(0);

    const summary = buildAnalyticsHealthDashboardSummary(snapshot);
    expect(summary).toMatchObject({
      tenantId: "tenant-1",
      completedPortalCount: 2,
      networkReadyCount: 2,
      staleProfileCount: 1,
      lowSignalProfileCount: 1,
    });
  });

  it("persists and reloads the tenant analytics-health snapshot without losing the metric contract", async () => {
    const snapshot = buildSnapshotFixture();
    let stored: Record<string, unknown> | null = null;

    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_tenant_analytics_health_snapshots" && state.action === "upsert") {
        stored = state.values as Record<string, unknown>;
        return { data: state.values, error: null };
      }

      if (state.table === "accelerator_tenant_analytics_health_snapshots" && state.action === "select") {
        return {
          data: stored,
          error: null,
        };
      }

      return { data: null, error: null };
    });

    await persistTenantAnalyticsHealthSnapshot({
      db: db as never,
      snapshot,
      reason: "unit_test",
      triggerEventType: "founder_ai_enrichment_proposed",
    });

    const loaded = await loadPersistedTenantAnalyticsHealthSnapshot({
      db: db as never,
      tenantId: snapshot.tenant.id,
    });

    expect(loaded?.definitionVersion).toBe(snapshot.definitionVersion);
    expect(loaded?.tenant.id).toBe(snapshot.tenant.id);
    expect(loaded?.metrics.proposalFunnel.proposalCreatedCount).toBe(1);
    expect(loaded?.tenantHealthScore.overall).toBe(snapshot.tenantHealthScore.overall);
  });
});
