import { beforeEach, describe, expect, it, vi } from "vitest";
import type {
  OperatorAutomationRule,
  TenantRolloutHealthSummary,
} from "@/lib/accelerator/rollout-experiments";
import { createSupabaseMock } from "../helpers/supabase";
import { buildMultiFounderTenantIndexFixture } from "./tenant-controller-capabilities.fixtures";

const {
  loadTenantPortfolioIndexMock,
  loadPersistedTenantCapabilityProjectionMock,
  loadPersistedTenantAnalyticsHealthSnapshotMock,
  loadPersistedPortfolioProposalProjectionsForPortalsMock,
  loadPersistedStaleProfileSignalsMock,
  buildAnalyticsHealthDashboardSummaryMock,
  buildOperatorWorkspaceSnapshotMock,
  listOperatorWorkspaceEventTypesMock,
  loadTenantRolloutEvaluationMock,
  loadOperatorAutomationRulesMock,
  loadPersistedOperatorAutomationRequestsMock,
  buildTenantRolloutHealthSummaryMock,
  getTenantOnboardingStateMock,
  buildOperatorJourneyAuditsMock,
} = vi.hoisted(() => ({
  loadTenantPortfolioIndexMock: vi.fn(),
  loadPersistedTenantCapabilityProjectionMock: vi.fn(),
  loadPersistedTenantAnalyticsHealthSnapshotMock: vi.fn(),
  loadPersistedPortfolioProposalProjectionsForPortalsMock: vi.fn(),
  loadPersistedStaleProfileSignalsMock: vi.fn(),
  buildAnalyticsHealthDashboardSummaryMock: vi.fn(),
  buildOperatorWorkspaceSnapshotMock: vi.fn(),
  listOperatorWorkspaceEventTypesMock: vi.fn(),
  loadTenantRolloutEvaluationMock: vi.fn(),
  loadOperatorAutomationRulesMock: vi.fn(),
  loadPersistedOperatorAutomationRequestsMock: vi.fn(),
  buildTenantRolloutHealthSummaryMock: vi.fn(),
  getTenantOnboardingStateMock: vi.fn(),
  buildOperatorJourneyAuditsMock: vi.fn(),
}));

vi.mock("@/lib/accelerator/tenant-controller/load-tenant-portfolio-index", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/tenant-controller/load-tenant-portfolio-index")>("@/lib/accelerator/tenant-controller/load-tenant-portfolio-index");
  return {
    ...actual,
    loadTenantPortfolioIndex: loadTenantPortfolioIndexMock,
  };
});

vi.mock("@/lib/accelerator/background-jobs/tenant-capability-projections", () => ({
  loadPersistedTenantCapabilityProjection: loadPersistedTenantCapabilityProjectionMock,
}));

vi.mock("@/lib/accelerator/background-jobs/tenant-analytics-health-snapshots", () => ({
  loadPersistedTenantAnalyticsHealthSnapshot: loadPersistedTenantAnalyticsHealthSnapshotMock,
}));

vi.mock("@/lib/accelerator/background-jobs/proposal-projections", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/background-jobs/proposal-projections")>("@/lib/accelerator/background-jobs/proposal-projections");
  return {
    ...actual,
    loadPersistedPortfolioProposalProjectionsForPortals: loadPersistedPortfolioProposalProjectionsForPortalsMock,
  };
});

vi.mock("@/lib/accelerator/background-jobs/stale-profile-signals", () => ({
  loadPersistedStaleProfileSignals: loadPersistedStaleProfileSignalsMock,
  groupStaleProfileSignalsByPortalId: vi.fn(),
}));

vi.mock("@/lib/accelerator/analytics-health", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/analytics-health")>("@/lib/accelerator/analytics-health");
  return {
    ...actual,
    buildAnalyticsHealthDashboardSummary: buildAnalyticsHealthDashboardSummaryMock,
  };
});

vi.mock("@/lib/accelerator/operator-workspace/selectors", () => ({
  buildOperatorWorkspaceSnapshot: buildOperatorWorkspaceSnapshotMock,
  listOperatorWorkspaceEventTypes: listOperatorWorkspaceEventTypesMock,
}));

vi.mock("@/lib/accelerator/rollout-experiments", () => ({
  loadTenantRolloutEvaluation: loadTenantRolloutEvaluationMock,
  loadOperatorAutomationRules: loadOperatorAutomationRulesMock,
  loadPersistedOperatorAutomationRequests: loadPersistedOperatorAutomationRequestsMock,
  buildTenantRolloutHealthSummary: buildTenantRolloutHealthSummaryMock,
}));

vi.mock("@/lib/tenant/onboarding", () => ({
  getTenantOnboardingState: getTenantOnboardingStateMock,
}));

vi.mock("@/lib/accelerator/system-connection", () => ({
  buildOperatorJourneyAudits: buildOperatorJourneyAuditsMock,
}));

describe("operator workspace load", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("passes persisted capability outputs into the shared workspace snapshot builder", async () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://app.coarray.test";
    process.env.AIRTABLE_INGESTION_SECRET = "airtable-secret";

    const index = buildMultiFounderTenantIndexFixture();
    const capabilityProjection = {
      tenantId: "tenant-1",
      indexGeneratedAt: index.generatedAt,
      generatedAt: index.generatedAt,
      recordCount: index.recordCount,
      matchEdges: [
        {
          tenantId: "tenant-1",
          sourcePortalId: "portal-atlas",
          targetPortalId: "portal-beacon",
          score: 12,
          matchedSignals: ["industry:health tech"],
          reasons: ["Shared industry fit: Health Tech"],
          generatedAt: index.generatedAt,
          inferenceMode: "rules" as const,
          inferenceProvider: null,
          inferenceModel: null,
        },
      ],
      insights: [],
      recommendations: [],
      lastReason: "tenant_index_refreshed",
    };
    const analyticsSnapshot = {
      tenant: {
        id: "tenant-1",
        name: "Tenant One",
        slug: "tenant-one",
        hostname: null,
      },
      generatedAt: "2026-05-12T12:30:00.000Z",
      metrics: {
        portalHealth: {
          portalCompletionRate: 75,
          networkReadyRate: 50,
          averageReadinessScore: 80,
          averageWidgetCompleteness: 78,
          lowConfidenceProfileRate: 10,
          profileFreshnessRate: 85,
        },
        proposalFunnel: {
          proposalCreatedCount: 2,
          proposalConfirmRate: 75,
          proposalRejectRate: 10,
          proposalRevertRate: 5,
          proposalEditBeforeConfirmRate: 25,
          medianTimeToProposalDecisionMinutes: 30,
        },
        profileFreshness: {
          staleProfileRate: 15,
          intakeOnlyProfileRate: 20,
          lowSignalProfileRate: 12,
          medianDaysSinceMeaningfulProfileUpdate: 10,
        },
        matchAndSearch: {
          searchQueryCount: 12,
          searchUsageRate: 28,
          matchViewRate: 35,
          introRecommendationCount: 4,
          introActionRate: 20,
          lowConfidenceMatchRate: 18,
          zeroMatchProfileRate: 9,
        },
        campaignPerformance: {
          campaignSendCount: 6,
          deliverySuccessRate: 92,
          suppressionRate: 2,
          failureRate: 1,
          campaignResponseRate: 50,
          updateAfterCampaignRate: 33,
        },
        lifecycle: {
          medianTimeFromIntakeToPortalReadyHours: 24,
          medianTimeFromIntakeToStrongNetworkingProfileHours: 24,
          medianTimeFromPortalReadyToFirstMeaningfulUpdateHours: 12,
        },
      },
      founderProfiles: [],
    };
    const analyticsSummary = {
      tenantId: "tenant-1",
      tenantName: "Tenant One",
      generatedAt: "2026-05-12T12:30:00.000Z",
      cohortHealthScore: 82,
      completedPortalCount: 1,
      networkReadyCount: 1,
      staleProfileCount: 0,
      lowSignalProfileCount: 0,
      proposalConfirmRate: 75,
      campaignResponseRate: 50,
      medianTimeToStrongProfileHours: 24,
    };
    const rollout = {
      tenantId: "tenant-1",
      rolloutState: "enabled",
      features: {
        operator_recommendation_panel: {
          key: "operator_recommendation_panel",
          enabled: true,
          rolloutState: "enabled",
          source: "default",
          reason: "Enabled in test fixture.",
        },
      },
      experimentControls: [],
      updatedAt: "2026-05-12T12:30:00.000Z",
    };
    const automationRules: OperatorAutomationRule[] = [];
    const automationRequests = [
      {
        id: "request-onboarding",
        tenantId: "tenant-1",
        ruleId: "rule-onboarding",
        trigger: "onboarding_step_incomplete",
        action: "create_operator_task",
        audience: "operator",
        portalId: null,
        targetWidgetId: null,
        summary: "Workspace onboarding is still incomplete.",
        rationale: "Operator onboarding follow-up is eligible under the tenant automation rule.",
        dedupeKey: "rule-onboarding:tenant:tenant-1",
        experimentKey: null,
        status: "requested",
        campaignId: null,
        triggerCount: 1,
        lastTriggeredAt: "2026-05-12T12:10:00.000Z",
        metadata: {},
        createdAt: "2026-05-12T12:10:00.000Z",
        updatedAt: "2026-05-12T12:10:00.000Z",
      },
    ];
    const rolloutHealth: TenantRolloutHealthSummary = {
      tenantId: "tenant-1",
      rolloutState: "enabled",
      features: [],
      experiments: [],
    };
    const onboardingState = {
      tenantId: "tenant-1",
      startedAt: "2026-05-12T09:00:00.000Z",
      completedAt: null,
      dismissedBannerAt: null,
      completedStepKeys: ["workspace_named"],
      steps: [],
      totalSteps: 4,
      completedCount: 1,
      isComplete: false,
      shouldShowBanner: true,
    };

    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: [
            {
              id: "portal-atlas",
              slug: "atlas-health",
              name: "Atlas Health",
              updated_at: "2026-05-12T12:00:00.000Z",
              share_token: "share-123",
              share_token_expires_at: null,
              share_token_revoked_at: null,
              portal_state: {},
            },
          ],
          error: null,
        };
      }

      if (state.table === "engagement_events" && state.action === "select") {
        return { data: [], error: null };
      }

      if (state.table === "engagement_observation_sources" && state.action === "select") {
        return {
          data: [
            {
              engagement_id: "portal-atlas",
              status: "active",
              last_seen_at: "2026-05-12T11:45:00.000Z",
              config_json: {
                baseId: "appBase1",
                tableName: "Founder Intake",
              },
            },
          ],
          error: null,
        };
      }

      return { data: null, error: null };
    });

    loadTenantPortfolioIndexMock.mockResolvedValue(index);
    loadPersistedTenantCapabilityProjectionMock.mockResolvedValue(capabilityProjection);
    loadPersistedTenantAnalyticsHealthSnapshotMock.mockResolvedValue(analyticsSnapshot);
    loadPersistedPortfolioProposalProjectionsForPortalsMock.mockResolvedValue([
      {
        proposalId: "proposal-1",
        tenantId: "tenant-1",
        portalId: "portal-atlas",
        sourceSubmissionId: "submission-1",
        proposal: {
          id: "proposal-1",
          portalId: "portal-atlas",
          widgetIds: ["open_to"],
          sourceSubmissionId: "submission-1",
          summary: "Open To proposal ready for review.",
          inputKind: "update",
          changes: [],
          status: "proposed",
          createdAt: "2026-05-12T10:00:00.000Z",
          confirmedAt: null,
        },
        sourceSubmission: {
          id: "submission-1",
          portalId: "portal-atlas",
          actorId: "user-1",
          actorType: "founder",
          kind: "update",
          widgetId: "open_to",
          text: "Please sharpen our asks.",
          fileRef: null,
          metadata: {},
          createdAt: "2026-05-12T10:00:00.000Z",
        },
        projectedAt: "2026-05-12T10:01:00.000Z",
        lastReason: "founder_ai_enrichment_proposed",
        lastTriggerEventType: "founder_ai_enrichment_proposed",
      },
    ]);
    loadPersistedStaleProfileSignalsMock.mockResolvedValue([
      {
        tenantId: "tenant-1",
        portalId: "portal-atlas",
        portalSlug: "atlas-health",
        founderName: "Alicia Stone",
        founderEmail: "alicia@atlashealth.example.com",
        startupName: "Atlas Health",
        status: "current",
        severity: "low",
        targetWidgetId: "venture_summary",
        summary: "Atlas Health has refreshed portfolio signals recently enough to stay current.",
        rationale: "No stale-profile follow-up is needed right now.",
        lastActivityAt: "2026-05-12T10:00:00.000Z",
        staleSince: null,
        staleDays: 0,
        generatedAt: "2026-05-12T12:00:00.000Z",
        detectedAt: "2026-05-12T12:00:00.000Z",
        metadata: {},
        lastReason: null,
        lastTriggerEventType: null,
      },
    ]);
    buildAnalyticsHealthDashboardSummaryMock.mockReturnValue(analyticsSummary);
    listOperatorWorkspaceEventTypesMock.mockReturnValue(["tenant_controller_matches_recomputed"]);
    buildOperatorWorkspaceSnapshotMock.mockReturnValue({
      analyticsSummary: null,
      records: [
        {
          portalId: "portal-atlas",
          portalSlug: "atlas-health",
          founderName: "Alicia Stone",
          founderEmail: "alicia@atlashealth.example.com",
          startupName: "Atlas Health",
          status: "needs_attention",
          lastActivityAt: "2026-05-12T12:00:00.000Z",
          readinessScore: 72,
          readinessLabel: "Good progress",
          attentionReasons: [],
          pendingProposalCount: 1,
        },
      ],
      reviewTasks: [],
      resolvedReviewTasks: [],
      connectionSummary: null,
    });
    loadTenantRolloutEvaluationMock.mockResolvedValue(rollout);
    loadOperatorAutomationRulesMock.mockResolvedValue(automationRules);
    loadPersistedOperatorAutomationRequestsMock.mockResolvedValue(automationRequests);
    buildTenantRolloutHealthSummaryMock.mockReturnValue(rolloutHealth);
    getTenantOnboardingStateMock.mockResolvedValue(onboardingState);
    buildOperatorJourneyAuditsMock.mockReturnValue({
      audits: [],
      health: {
        overallStatus: "healthy",
        healthyCount: 1,
        needsAttentionCount: 0,
        pendingAsyncCount: 0,
        blockedCount: 0,
        blockers: [],
        nextStep: null,
      },
      founderJourneyCoverageCount: 1,
      blockedDeliveryCount: 0,
      pendingFounderResponseCount: 0,
      staleProfileCount: 0,
      lowSignalProfileCount: 0,
    });

    const { loadOperatorWorkspaceSnapshot } = await import("@/lib/accelerator/operator-workspace/load");
    const snapshot = await loadOperatorWorkspaceSnapshot({
      db: db as never,
      tenantId: "tenant-1",
    });

    expect(loadPersistedTenantCapabilityProjectionMock).toHaveBeenCalledWith({
      db: db as never,
      tenantId: "tenant-1",
    });
    expect(loadPersistedTenantAnalyticsHealthSnapshotMock).toHaveBeenCalledWith({
      db: db as never,
      tenantId: "tenant-1",
    });
    expect(loadPersistedPortfolioProposalProjectionsForPortalsMock).toHaveBeenCalledWith({
      db: db as never,
      tenantId: "tenant-1",
      portalIds: ["portal-atlas"],
    });
    expect(loadPersistedStaleProfileSignalsMock).toHaveBeenCalledWith({
      db: db as never,
      tenantId: "tenant-1",
    });
    expect(getTenantOnboardingStateMock).toHaveBeenCalledWith(db as never, {
      tenantId: "tenant-1",
    });
    expect(buildOperatorWorkspaceSnapshotMock).toHaveBeenCalledWith(expect.objectContaining({
      index,
      proposalProjectionsByPortalId: expect.any(Map),
      staleSignals: expect.any(Array),
      matchEdges: capabilityProjection.matchEdges,
      insights: capabilityProjection.insights,
      recommendations: capabilityProjection.recommendations,
      automationRequests,
      onboardingState,
      portals: [
        expect.objectContaining({
          id: "portal-atlas",
          slug: "atlas-health",
          shareToken: "share-123",
          shareTokenExpiresAt: null,
          shareTokenRevokedAt: null,
        }),
      ],
    }));
    expect(buildAnalyticsHealthDashboardSummaryMock).toHaveBeenCalledWith(analyticsSnapshot);
    expect(buildOperatorJourneyAuditsMock).toHaveBeenCalled();
    expect(snapshot).toEqual(expect.objectContaining({
      analyticsSummary,
      connectionSummary: expect.objectContaining({
        health: expect.objectContaining({
          overallStatus: "healthy",
        }),
      }),
      rolloutSummary: {
        rollout,
        automationRules,
        health: rolloutHealth,
        airtableFounderIntake: {
          status: "live",
          webhookUrl: "https://app.coarray.test/api/intake/founder/airtable",
          tenantSlug: index.tenant.slug,
          secretConfigured: true,
          activeSourceCount: 1,
          linkedPortalCount: 1,
          baseCount: 1,
          tableLabels: ["Founder Intake"],
          lastSeenAt: "2026-05-12T11:45:00.000Z",
          loadError: null,
        },
      },
    }));
  }, 10_000);
});
