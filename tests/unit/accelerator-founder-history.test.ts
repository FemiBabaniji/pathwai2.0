import { describe, expect, it } from "vitest";
import {
  buildAskAnswer,
} from "@/lib/accelerator/ask";
import type { AskIntentResolution } from "@/lib/accelerator/ask";
import {
  buildFounderHistoryProjection,
  type FounderHistoryProjection,
} from "@/lib/accelerator/founder-history";
import { buildOperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import type { PortfolioStoredState } from "@/lib/accelerator/portfolio";
import {
  buildTenantFounderMatchEdge,
} from "@/lib/accelerator/tenant-controller";
import {
  buildTenantCapabilityFixtureIndex,
  buildTenantCapabilityRecord,
} from "./tenant-controller-capabilities.fixtures";

function buildStoredState(portalId: string): PortfolioStoredState {
  return {
    provenance: {
      "networkIntent.openTo": {
        source: "founder_portal_update",
        updatedAt: "2026-05-12T10:00:00.000Z",
        eventId: "evt-confirm",
      },
      "program.goals": {
        source: "founder_portal_update",
        updatedAt: "2026-05-12T10:00:00.000Z",
        eventId: "evt-confirm",
      },
    },
    latestActivity: [],
    contextSubmissions: [{
      id: "sub-1",
      portalId,
      actorId: "founder-1",
      actorType: "founder",
      kind: "update",
      widgetId: "open_to",
      text: "Need warm investor intros and peer GTM advice.",
      fileRef: null,
      metadata: {},
      createdAt: "2026-05-10T09:00:00.000Z",
    }],
    proposals: [{
      id: "prop-1",
      portalId,
      widgetIds: ["open_to", "program_goals"],
      sourceSubmissionId: "sub-1",
      summary: "Open intro goals and program goals were refreshed.",
      inputKind: "update",
      activitySummary: "Founder shared a new fundraising update.",
      changes: [
        {
          draftKey: "openToSelections",
          canonicalPath: "networkIntent.openTo",
          widgetId: "open_to",
          previousValue: "Peer Mentorship",
          proposedValue: "Investors\nPeer Mentorship",
        },
        {
          draftKey: "programGoals",
          canonicalPath: "program.goals",
          widgetId: "program_goals",
          previousValue: "Warm pilots",
          proposedValue: "Warm pilots\nInvestor introductions",
        },
      ],
      status: "confirmed",
      provider: "openai",
      model: "gpt-4o-mini",
      metadata: {},
      createdAt: "2026-05-10T09:00:00.000Z",
      confirmedAt: "2026-05-12T10:00:00.000Z",
    }],
    matchFeedback: [{
      id: "feedback-1",
      sourcePortalId: portalId,
      targetPortalId: "portal-peer",
      targetFounderName: "Priya North",
      targetStartupName: "North Star",
      acceptedAt: null,
      repliedAt: null,
      metAt: null,
      usefulAt: "2026-05-13T11:00:00.000Z",
      notUsefulAt: null,
      updatedAt: "2026-05-13T11:00:00.000Z",
      note: "Helpful fundraising conversation.",
    }],
    documentProcessing: {},
  };
}

function buildHistoryProjection(): FounderHistoryProjection {
  const record = buildTenantCapabilityRecord({
    portalId: "portal-atlas",
    portalSlug: "atlas-health",
    startupName: "Atlas Health",
    founderName: "Alicia Stone",
    stage: "MVP",
    supportAreas: ["Fundraising"],
    goals: ["Warm pilots"],
    openTo: ["Peer Mentorship"],
    updatedAt: "2026-05-01T10:00:00.000Z",
    fieldSources: {
      openTo: {
        path: "acceleratorDataPack.networking.openTo",
        source: "founder_portal_update",
        updatedAt: "2026-05-01T10:00:00.000Z",
      },
      supportAreas: {
        path: "acceleratorDataPack.networking.supportAreas",
        source: "founder_portal_update",
        updatedAt: "2026-05-01T10:00:00.000Z",
      },
      goals: {
        path: "acceleratorDataPack.program.goals",
        source: "founder_portal_update",
        updatedAt: "2026-05-01T10:00:00.000Z",
      },
    },
  });

  return buildFounderHistoryProjection({
    record,
    storedState: buildStoredState(record.portalId),
    events: [
      {
        id: "evt-submitted",
        portalId: record.portalId,
        eventType: "founder_context_submitted",
        payload: {
          submissionId: "sub-1",
          kind: "update",
          widgetId: "open_to",
          text: "Need warm investor intros and peer GTM advice.",
        },
        createdAt: "2026-05-10T09:00:00.000Z",
      },
      {
        id: "evt-proposed",
        portalId: record.portalId,
        eventType: "founder_ai_enrichment_proposed",
        payload: {
          proposalId: "prop-1",
          summary: "Open intro goals and program goals were refreshed.",
          widgetIds: ["open_to", "program_goals"],
          changes: buildStoredState(record.portalId).proposals[0]?.changes ?? [],
        },
        createdAt: "2026-05-10T09:00:30.000Z",
      },
      {
        id: "evt-confirm",
        portalId: record.portalId,
        eventType: "founder_ai_enrichment_confirmed",
        payload: {
          proposalId: "prop-1",
          summary: "Founder confirmed the latest intro goals.",
          widgetIds: ["open_to", "program_goals"],
          changedCanonicalPaths: ["networkIntent.openTo", "program.goals"],
          changes: buildStoredState(record.portalId).proposals[0]?.changes ?? [],
        },
        createdAt: "2026-05-12T10:00:00.000Z",
      },
      {
        id: "evt-feedback",
        portalId: record.portalId,
        eventType: "accelerator_founder_network_outcome_recorded",
        payload: {
          targetPortalId: "portal-peer",
          outcome: "useful",
        },
        createdAt: "2026-05-13T11:00:00.000Z",
      },
    ],
    generatedAt: "2026-05-14T12:00:00.000Z",
  });
}

describe("accelerator founder history", () => {
  it("builds longitudinal founder history summaries and field recency from events plus stored state", () => {
    const projection = buildHistoryProjection();

    expect(projection.timelineEventCount).toBeGreaterThanOrEqual(4);
    expect(projection.summary.lastFounderSubmissionAt).toBe("2026-05-10T09:00:00.000Z");
    expect(projection.summary.lastAiConfirmedUpdateAt).toBe("2026-05-12T10:00:00.000Z");
    expect(projection.summary.lastNetworkingSignalUpdateAt).toBe("2026-05-12T10:00:00.000Z");
    expect(projection.fieldRecency.openTo?.updatedAt).toBe("2026-05-12T10:00:00.000Z");
    expect(projection.matchFeedback[0]?.latestOutcome).toBe("useful");
    expect(projection.recentChanges.some((change) => change.fieldKeys.includes("openTo"))).toBe(true);
  });

  it("boosts fresh asks and suppresses previously unhelpful founder matches", () => {
    const source = buildTenantCapabilityRecord({
      portalId: "portal-source",
      portalSlug: "atlas-health",
      startupName: "Atlas Health",
      founderName: "Alicia Stone",
      founderLocation: "Toronto",
      stage: "MVP",
      openTo: ["Peer Mentorship"],
      supportAreas: ["Fundraising"],
      goals: ["Investor intros"],
      updatedAt: "2026-05-01T10:00:00.000Z",
      fieldSources: {
        openTo: {
          path: "acceleratorDataPack.networking.openTo",
          source: "founder_portal_update",
          updatedAt: "2026-01-01T10:00:00.000Z",
        },
        supportAreas: {
          path: "acceleratorDataPack.networking.supportAreas",
          source: "founder_portal_update",
          updatedAt: "2026-01-01T10:00:00.000Z",
        },
        goals: {
          path: "acceleratorDataPack.program.goals",
          source: "founder_portal_update",
          updatedAt: "2026-01-01T10:00:00.000Z",
        },
      },
    });
    const target = buildTenantCapabilityRecord({
      portalId: "portal-target",
      portalSlug: "beacon-care",
      startupName: "Beacon Care",
      founderName: "Bianca Reed",
      founderLocation: "Toronto",
      stage: "MVP",
      openTo: ["Peer Mentorship"],
      expertiseOffered: ["Fundraising"],
      strengths: ["Fundraising"],
      updatedAt: "2026-05-10T10:00:00.000Z",
    });
    const baseEdge = buildTenantFounderMatchEdge({
      source,
      target,
      generatedAt: "2026-05-14T12:00:00.000Z",
    });
    const historyProjection: FounderHistoryProjection = {
      ...buildHistoryProjection(),
      portalId: source.portalId,
      portalSlug: source.portalSlug,
      founderName: source.founderName,
      startupName: source.startupName,
      fieldRecency: {
        openTo: {
          fieldKey: "openTo",
          updatedAt: "2026-05-13T09:00:00.000Z",
          source: "founder_portal_update",
          eventType: "founder_ai_enrichment_confirmed",
          changeCount: 2,
          latestEntryId: "evt-confirm",
        },
        supportAreas: {
          fieldKey: "supportAreas",
          updatedAt: "2026-05-13T09:00:00.000Z",
          source: "founder_portal_update",
          eventType: "founder_ai_enrichment_confirmed",
          changeCount: 2,
          latestEntryId: "evt-confirm",
        },
        goals: {
          fieldKey: "goals",
          updatedAt: "2026-05-13T09:00:00.000Z",
          source: "founder_portal_update",
          eventType: "founder_ai_enrichment_confirmed",
          changeCount: 1,
          latestEntryId: "evt-confirm",
        },
      },
      matchFeedback: [],
    };
    const freshEdge = buildTenantFounderMatchEdge({
      source,
      target,
      generatedAt: "2026-05-14T12:00:00.000Z",
      founderHistoryByPortalId: new Map([[source.portalId, historyProjection]]),
    });
    const suppressedEdge = buildTenantFounderMatchEdge({
      source,
      target,
      generatedAt: "2026-05-14T12:00:00.000Z",
      founderHistoryByPortalId: new Map([[
        source.portalId,
        {
          ...historyProjection,
          matchFeedback: [{
            id: "feedback-2",
            targetPortalId: target.portalId,
            targetFounderName: target.founderName,
            targetStartupName: target.startupName,
            acceptedAt: null,
            repliedAt: null,
            metAt: null,
            usefulAt: null,
            notUsefulAt: "2026-05-14T08:00:00.000Z",
            updatedAt: "2026-05-14T08:00:00.000Z",
            latestOutcome: "not_useful",
            note: "Not a useful intro.",
          }],
        },
      ]]),
    });

    expect(baseEdge?.score).toBeDefined();
    expect(freshEdge?.score).toBeGreaterThan(baseEdge?.score ?? 0);
    expect(suppressedEdge?.score).toBeLessThan(freshEdge?.score ?? 0);
  });

  it("answers recent-change Ask queries from founder-history evidence when available", () => {
    const record = buildTenantCapabilityRecord({
      portalId: "portal-atlas",
      portalSlug: "atlas-health",
      startupName: "Atlas Health",
      founderName: "Alicia Stone",
      stage: "MVP",
      supportAreas: ["Fundraising"],
      openTo: ["Peer Mentorship"],
      updatedAt: "2026-05-14T12:00:00.000Z",
    });
    const index = buildTenantCapabilityFixtureIndex([record]);
    const historyProjection = buildHistoryProjection();
    const snapshot = buildOperatorWorkspaceSnapshot({
      index,
      now: new Date("2026-05-14T12:00:00.000Z"),
      portals: [{
        id: record.portalId,
        slug: record.portalSlug,
        name: record.startupName,
        updatedAt: record.updatedAt,
        portalState: null,
      }],
      founderHistoryByPortalId: new Map([[record.portalId, historyProjection]]),
      events: [],
    });
    const resolution: AskIntentResolution = {
      queryText: "Show me recent portfolio changes",
      normalizedQuery: "show me recent portfolio changes",
      intentId: "recent_portfolio_changes",
      status: "supported",
      routing: "deterministic",
      routingReason: "Recent-change query matched the deterministic portfolio-changes intent.",
      resolutionConfidence: "high",
      title: "Recent portfolio changes",
      reason: null,
      context: {},
      matchedPortalIds: [],
    };
    const answer = buildAskAnswer({
      snapshot,
      resolution,
    });

    expect(answer.intentId).toBe("recent_portfolio_changes");
    expect(answer.citations[0]?.kind).toBe("history");
    expect(answer.blocks[0]?.text).toContain("founder-history projection");
    expect(answer.exportData?.rows[0]).toMatchObject({
      startup: "Atlas Health",
    });
  });

  it("treats self-asserted queued proposals as founder-submitted review items instead of AI activity", () => {
    const record = buildTenantCapabilityRecord({
      portalId: "portal-review",
      portalSlug: "review-co",
      startupName: "Review Co",
      founderName: "Riley Stone",
      updatedAt: "2026-05-01T10:00:00.000Z",
    });

    const projection = buildFounderHistoryProjection({
      record,
      storedState: {
        provenance: {},
        latestActivity: [],
        contextSubmissions: [],
        proposals: [],
        matchFeedback: [],
        documentProcessing: {},
      },
      events: [
        {
          id: "evt-proposed-review",
          portalId: record.portalId,
          eventType: "founder_ai_enrichment_proposed",
          payload: {
            proposalId: "prop-review-1",
            summary: "Founder update submitted for review.",
            widgetIds: ["venture_summary"],
            metadata: {
              source: "founder_portal_update",
              sourceTrustTier: "self_asserted_unverified",
            },
            changes: [
              {
                draftKey: "startupOneLiner",
                canonicalPath: "venture.oneLiner",
                widgetId: "venture_summary",
              },
            ],
          },
          createdAt: "2026-05-10T09:00:30.000Z",
        },
      ],
      generatedAt: "2026-05-14T12:00:00.000Z",
    });

    expect(projection.timeline[0]).toMatchObject({
      id: "evt-proposed-review",
      source: "founder_context",
      title: "Founder submitted profile updates for review",
      actorLabel: "Founder",
    });
  });
});
