import { describe, expect, it } from "vitest";
import {
  buildFounderJourneyAudits,
  buildOperatorJourneyAudits,
  selectPrimaryJourneyAudit,
} from "@/lib/accelerator/system-connection";

describe("system connection journeys", () => {
  it("marks founder discovery as pending when a confirmed update has not reached tenant recompute yet", () => {
    const summary = buildFounderJourneyAudits({
      canEdit: true,
      editReason: null,
      founderClaimed: true,
      activeProposalStatus: "confirmed",
      hasContextSubmission: true,
      events: [
        { eventType: "founder_networking_portal_bootstrapped", createdAt: "2026-05-10T10:00:00.000Z" },
        { eventType: "founder_networking_portal_ready_notification_sent", createdAt: "2026-05-10T10:01:00.000Z" },
        { eventType: "portal_viewed", createdAt: "2026-05-10T10:30:00.000Z" },
        { eventType: "founder_context_submitted", createdAt: "2026-05-12T09:00:00.000Z" },
        { eventType: "founder_ai_enrichment_proposed", createdAt: "2026-05-12T09:05:00.000Z" },
        { eventType: "founder_ai_enrichment_confirmed", createdAt: "2026-05-12T09:10:00.000Z" },
      ],
      currentMatchCount: 0,
      capabilityGeneratedAt: "2026-05-12T08:00:00.000Z",
      indexGeneratedAt: "2026-05-12T08:00:00.000Z",
      latestMeaningfulUpdateAt: "2026-05-12T09:10:00.000Z",
      rolloutState: "enabled",
      featureFlags: {
        founder_ai_search: true,
        founder_intro_recommendations: true,
      },
      primaryGap: {
        widgetId: "open_to",
        reason: "Networking intent is still too light.",
        suggestedAction: "Add the introductions, support areas, or mentor topics you need right now.",
      },
      analyticsProfile: {
        strongNetworkingProfile: false,
        lowSignal: true,
        stale: false,
      },
      hasProductConfig: true,
    });

    expect(summary.refreshPending).toBe(true);
    expect(summary.audits.find((audit) => audit.journeyKey === "confirmed_update_to_better_discovery")).toMatchObject({
      journeyKey: "confirmed_update_to_better_discovery",
      status: "pending_async",
    });
    expect(selectPrimaryJourneyAudit(summary.audits)).toMatchObject({
      journeyKey: "weak_widget_to_better_profile",
    });
  });

  it("marks founder matching as blocked when rollout disables discovery", () => {
    const summary = buildFounderJourneyAudits({
      canEdit: true,
      editReason: null,
      founderClaimed: true,
      activeProposalStatus: null,
      hasContextSubmission: false,
      events: [
        { eventType: "founder_networking_portal_bootstrapped", createdAt: "2026-05-10T10:00:00.000Z" },
        { eventType: "founder_networking_portal_ready_notification_sent", createdAt: "2026-05-10T10:01:00.000Z" },
        { eventType: "portal_viewed", createdAt: "2026-05-10T10:30:00.000Z" },
      ],
      currentMatchCount: 2,
      capabilityGeneratedAt: "2026-05-12T10:00:00.000Z",
      indexGeneratedAt: "2026-05-12T10:00:00.000Z",
      latestMeaningfulUpdateAt: null,
      rolloutState: "enabled",
      featureFlags: {
        founder_ai_search: false,
        founder_intro_recommendations: false,
      },
      primaryGap: null,
      analyticsProfile: {
        strongNetworkingProfile: true,
        lowSignal: false,
        stale: false,
      },
      hasProductConfig: true,
    });

    const journey = summary.audits.find((audit) => audit.journeyKey === "search_and_matching_to_useful_next_step");
    expect(journey).toMatchObject({
      status: "blocked",
    });
    expect(journey?.nextStep).toContain("Enable founder networking discovery");
  });

  it("marks operator campaign flow as pending when delivery happened but founder response has not closed the loop", () => {
    const summary = buildOperatorJourneyAudits({
      reviewTaskCount: 2,
      recordsNeedingAttention: 3,
      blockedDeliveryCount: 0,
      pendingFounderResponseCount: 2,
      staleProfileCount: 1,
      lowSignalProfileCount: 2,
      analyticsSummaryGeneratedAt: "2026-05-12T12:30:00.000Z",
      rolloutState: "enabled",
      founderRecommendationPanelEnabled: true,
      hasProductConfig: true,
    });

    const journey = summary.audits.find((audit) => audit.journeyKey === "campaign_decision_to_founder_response");
    expect(journey).toMatchObject({
      status: "pending_async",
    });
    expect(summary.pendingFounderResponseCount).toBe(2);
    expect(summary.health.overallStatus).toBe("pending_async");
  });
});
