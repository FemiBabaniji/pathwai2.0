import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  loadAcceleratorAdminSettingsForTenantMock,
  loadTenantPortfolioIndexMock,
  persistStaleProfileSignalsMock,
  loadPersistedPortfolioProposalProjectionsForPortalsMock,
  loadPersistedFounderHistoryProjectionsMock,
  loadTenantRolloutEvaluationMock,
  loadOperatorAutomationRulesMock,
  loadPersistedOperatorAutomationRequestsMock,
  dispatchOperatorAutomationRequestsMock,
  getTenantOnboardingStateMock,
} = vi.hoisted(() => ({
  loadAcceleratorAdminSettingsForTenantMock: vi.fn(),
  loadTenantPortfolioIndexMock: vi.fn(),
  persistStaleProfileSignalsMock: vi.fn(),
  loadPersistedPortfolioProposalProjectionsForPortalsMock: vi.fn(),
  loadPersistedFounderHistoryProjectionsMock: vi.fn(),
  loadTenantRolloutEvaluationMock: vi.fn(),
  loadOperatorAutomationRulesMock: vi.fn(),
  loadPersistedOperatorAutomationRequestsMock: vi.fn(),
  dispatchOperatorAutomationRequestsMock: vi.fn(),
  getTenantOnboardingStateMock: vi.fn(),
}));

vi.mock("@/lib/accelerator/tenant-controller", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/tenant-controller")>("@/lib/accelerator/tenant-controller");
  return {
    ...actual,
    loadTenantPortfolioIndex: loadTenantPortfolioIndexMock,
  };
});

vi.mock("@/lib/accelerator/tenant-controller/load-tenant-portfolio-index", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/tenant-controller/load-tenant-portfolio-index")>("@/lib/accelerator/tenant-controller/load-tenant-portfolio-index");
  return {
    ...actual,
    loadTenantPortfolioIndex: loadTenantPortfolioIndexMock,
  };
});

vi.mock("@/lib/accelerator/admin-settings", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/admin-settings")>("@/lib/accelerator/admin-settings");
  return {
    ...actual,
    loadAcceleratorAdminSettingsForTenant: loadAcceleratorAdminSettingsForTenantMock,
  };
});

vi.mock("@/lib/accelerator/background-jobs/stale-profile-signals", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/background-jobs/stale-profile-signals")>("@/lib/accelerator/background-jobs/stale-profile-signals");
  return {
    ...actual,
    persistStaleProfileSignals: persistStaleProfileSignalsMock,
  };
});

vi.mock("@/lib/accelerator/background-jobs/proposal-projections", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/background-jobs/proposal-projections")>("@/lib/accelerator/background-jobs/proposal-projections");
  return {
    ...actual,
    loadPersistedPortfolioProposalProjectionsForPortals: loadPersistedPortfolioProposalProjectionsForPortalsMock,
  };
});

vi.mock("@/lib/accelerator/background-jobs/founder-history-projections", () => ({
  loadPersistedFounderHistoryProjections: loadPersistedFounderHistoryProjectionsMock,
}));

vi.mock("@/lib/accelerator/rollout-experiments", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/rollout-experiments")>("@/lib/accelerator/rollout-experiments");
  return {
    ...actual,
    loadTenantRolloutEvaluation: loadTenantRolloutEvaluationMock,
    loadOperatorAutomationRules: loadOperatorAutomationRulesMock,
    loadPersistedOperatorAutomationRequests: loadPersistedOperatorAutomationRequestsMock,
    dispatchOperatorAutomationRequests: dispatchOperatorAutomationRequestsMock,
  };
});

vi.mock("@/lib/tenant/onboarding", () => ({
  getTenantOnboardingState: getTenantOnboardingStateMock,
}));

function buildAdminSettings(founderReminders = true) {
  return {
    programName: "Tenant One",
    cohortLabel: "Summer 2026",
    directoryVisibility: true,
    allowPublicProfiles: true,
    reviewBeforePublish: true,
    matchingEnabled: true,
    profileRequirements: {
      founderIdentity: "required" as const,
      founderSnapshot: "required" as const,
      ventureSummary: "required" as const,
      documents: "required" as const,
      links: "required" as const,
      tractionMetrics: "optional" as const,
    },
    completionThreshold: 80,
    promptSparseProfiles: true,
    roleLimits: {
      profileReviewers: 3,
      mentorManagers: 2,
      assignmentManagers: 2,
    },
    notifications: {
      mentorInvitationEmails: true,
      founderReminders,
      assignmentNotifications: true,
    },
    automation: {
      matchingSuggestions: true,
      autoAssignNewMembers: false,
      minimumMatchConfidence: 75,
    },
    onboarding: {
      compactIntakeCompletedAt: null,
    },
  };
}

describe("accelerator stale-profile detect job", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    loadAcceleratorAdminSettingsForTenantMock.mockResolvedValue(buildAdminSettings(true));
    loadPersistedFounderHistoryProjectionsMock.mockResolvedValue([]);
  });

  it("builds and persists durable stale-profile signals from the tenant index", { timeout: 30_000 }, async () => {
    loadTenantPortfolioIndexMock.mockResolvedValue({
      tenant: {
        id: "tenant-1",
        slug: "tenant-1",
        name: "Tenant One",
        hostname: null,
      },
      generatedAt: "2026-05-12T12:00:00.000Z",
      source: "controller_projection",
      recordCount: 1,
      records: [
        {
          tenantId: "tenant-1",
          portalId: "portal-stale",
          portalSlug: "stale-health",
          founderName: "Sam North",
          founderEmail: "sam@stale.example.com",
          founderRole: null,
          founderLocation: null,
          founderBio: null,
          startupName: "Stale Health",
          headline: null,
          stage: "Idea",
          revenueStatus: null,
          industries: [],
          cohort: null,
          openTo: [],
          supportAreas: [],
          supportQuestions: [],
          mentorExpertise: [],
          expertiseOffered: [],
          peerTopics: [],
          strengths: [],
          growthAreas: [],
          goals: [],
          qualitiesSought: [],
          currentTools: [],
          links: [],
          readinessScore: 35,
          readinessLabel: "Low",
          founderClaimed: true,
          status: "published",
          updatedAt: "2026-01-01T12:00:00.000Z",
          publishedAt: "2026-01-01T12:00:00.000Z",
          lastActivityAt: "2026-01-01T12:00:00.000Z",
        },
      ],
    });
    persistStaleProfileSignalsMock.mockResolvedValue({
      generatedAt: "2026-05-12T12:00:00.000Z",
      staleCount: 1,
      currentCount: 0,
    });
    loadPersistedPortfolioProposalProjectionsForPortalsMock.mockResolvedValue([]);
    loadTenantRolloutEvaluationMock.mockResolvedValue({
      tenantId: "tenant-1",
      rolloutState: "enabled",
      features: {
        founder_context_agent: {
          key: "founder_context_agent",
          enabled: true,
          rolloutState: "enabled",
          source: "default",
          reason: "enabled",
        },
        founder_ai_search: {
          key: "founder_ai_search",
          enabled: true,
          rolloutState: "enabled",
          source: "default",
          reason: "enabled",
        },
        founder_intro_recommendations: {
          key: "founder_intro_recommendations",
          enabled: true,
          rolloutState: "enabled",
          source: "default",
          reason: "enabled",
        },
        mentor_matching: {
          key: "mentor_matching",
          enabled: true,
          rolloutState: "enabled",
          source: "default",
          reason: "enabled",
        },
        operator_recommendation_panel: {
          key: "operator_recommendation_panel",
          enabled: true,
          rolloutState: "enabled",
          source: "default",
          reason: "enabled",
        },
        proposal_review_v2: {
          key: "proposal_review_v2",
          enabled: true,
          rolloutState: "enabled",
          source: "default",
          reason: "enabled",
        },
        network_health_dashboard: {
          key: "network_health_dashboard",
          enabled: true,
          rolloutState: "enabled",
          source: "default",
          reason: "enabled",
        },
      },
      experimentControls: [],
      updatedAt: "2026-05-12T12:00:00.000Z",
    });
    loadOperatorAutomationRulesMock.mockResolvedValue([]);
    loadPersistedOperatorAutomationRequestsMock.mockResolvedValue([]);
    dispatchOperatorAutomationRequestsMock.mockResolvedValue({
      requests: [],
      draftedCampaignCount: 0,
      operatorTaskCount: 0,
    });
    getTenantOnboardingStateMock.mockResolvedValue({
      tenantId: "tenant-1",
      startedAt: "2026-05-01T00:00:00.000Z",
      completedAt: "2026-05-01T00:00:00.000Z",
      dismissedBannerAt: null,
      completedStepKeys: [],
      steps: [],
      totalSteps: 0,
      completedCount: 0,
      isComplete: true,
      shouldShowBanner: false,
    });

    const { acceleratorStaleProfileDetectJob } = await import("@/jobs/accelerator-stale-profile-detect");
    const result = await acceleratorStaleProfileDetectJob.handler({
      db: {} as never,
      job: {
        id: "job-1",
        jobName: "accelerator.stale-profile.detect",
        payload: {
          tenantId: "tenant-1",
          reason: "tenant_index_refreshed",
        },
        tenantId: "tenant-1",
        attempts: 1,
        maxAttempts: 4,
        scheduledFor: "2026-05-12T12:00:00.000Z",
        lockedBy: "worker-1",
        idempotencyKey: "stale:tenant-1:index-1",
        status: "processing",
        errorMessage: null,
      },
      workerId: "worker-1",
      now: new Date("2026-05-12T12:00:00.000Z"),
    });

    expect(persistStaleProfileSignalsMock).toHaveBeenCalledWith(expect.objectContaining({
      tenantId: "tenant-1",
      reason: "tenant_index_refreshed",
      triggerEventType: "tenant_controller_index_refresh_requested",
      signals: expect.arrayContaining([
        expect.objectContaining({
          portalId: "portal-stale",
          status: "stale",
        }),
      ]),
    }));
    expect(result).toMatchObject({
      tenantId: "tenant-1",
      staleCount: 1,
      currentCount: 0,
      automationRequestCount: 0,
    });
    expect(loadAcceleratorAdminSettingsForTenantMock).toHaveBeenCalledWith({
      db: {} as never,
      tenantId: "tenant-1",
      tenantName: "Tenant One",
    });
  });

  it("filters stale-profile founder automation when founder reminders are disabled", { timeout: 30_000 }, async () => {
    loadAcceleratorAdminSettingsForTenantMock.mockResolvedValue(buildAdminSettings(false));
    loadTenantPortfolioIndexMock.mockResolvedValue({
      tenant: {
        id: "tenant-1",
        slug: "tenant-1",
        name: "Tenant One",
        hostname: null,
      },
      generatedAt: "2026-05-12T12:00:00.000Z",
      source: "controller_projection",
      recordCount: 1,
      records: [
        {
          tenantId: "tenant-1",
          portalId: "portal-stale",
          portalSlug: "stale-health",
          founderName: "Sam North",
          founderEmail: "sam@stale.example.com",
          founderRole: null,
          founderLocation: null,
          founderBio: null,
          startupName: "Stale Health",
          headline: null,
          stage: "Idea",
          revenueStatus: null,
          industries: [],
          cohort: null,
          openTo: [],
          supportAreas: [],
          supportQuestions: [],
          mentorExpertise: [],
          expertiseOffered: [],
          peerTopics: [],
          strengths: [],
          growthAreas: [],
          goals: [],
          qualitiesSought: [],
          currentTools: [],
          links: [],
          readinessScore: 35,
          readinessLabel: "Low",
          founderClaimed: true,
          status: "published",
          updatedAt: "2026-01-01T12:00:00.000Z",
          publishedAt: "2026-01-01T12:00:00.000Z",
          lastActivityAt: "2026-01-01T12:00:00.000Z",
        },
      ],
    });
    persistStaleProfileSignalsMock.mockResolvedValue({
      generatedAt: "2026-05-12T12:00:00.000Z",
      staleCount: 1,
      currentCount: 0,
    });
    loadPersistedPortfolioProposalProjectionsForPortalsMock.mockResolvedValue([]);
    loadTenantRolloutEvaluationMock.mockResolvedValue({
      tenantId: "tenant-1",
      rolloutState: "enabled",
      features: {
        founder_context_agent: {
          key: "founder_context_agent",
          enabled: true,
          rolloutState: "enabled",
          source: "default",
          reason: "enabled",
        },
        founder_ai_search: {
          key: "founder_ai_search",
          enabled: true,
          rolloutState: "enabled",
          source: "default",
          reason: "enabled",
        },
        founder_intro_recommendations: {
          key: "founder_intro_recommendations",
          enabled: true,
          rolloutState: "enabled",
          source: "default",
          reason: "enabled",
        },
        mentor_matching: {
          key: "mentor_matching",
          enabled: true,
          rolloutState: "enabled",
          source: "default",
          reason: "enabled",
        },
        operator_recommendation_panel: {
          key: "operator_recommendation_panel",
          enabled: true,
          rolloutState: "enabled",
          source: "default",
          reason: "enabled",
        },
        proposal_review_v2: {
          key: "proposal_review_v2",
          enabled: true,
          rolloutState: "enabled",
          source: "default",
          reason: "enabled",
        },
        network_health_dashboard: {
          key: "network_health_dashboard",
          enabled: true,
          rolloutState: "enabled",
          source: "default",
          reason: "enabled",
        },
      },
      experimentControls: [],
      updatedAt: "2026-05-12T12:00:00.000Z",
    });
    loadOperatorAutomationRulesMock.mockResolvedValue([
      {
        id: "tenant-1:profile_became_stale:request_context_update:founder",
        tenantId: "tenant-1",
        trigger: "profile_became_stale",
        action: "request_context_update",
        audience: "founder",
        isEnabled: true,
        cooldownHours: 24 * 7,
        targetWidgetId: "latest_activity",
        experimentKey: "stale_profile_nudge_copy",
        metadata: {
          recommendedPurpose: "stale_profile_nudge",
        },
        createdAt: "2026-05-12T12:00:00.000Z",
        updatedAt: "2026-05-12T12:00:00.000Z",
      },
    ]);
    loadPersistedOperatorAutomationRequestsMock.mockResolvedValue([]);
    dispatchOperatorAutomationRequestsMock.mockResolvedValue({
      requests: [],
      draftedCampaignCount: 0,
      operatorTaskCount: 0,
    });
    getTenantOnboardingStateMock.mockResolvedValue({
      tenantId: "tenant-1",
      startedAt: "2026-05-01T00:00:00.000Z",
      completedAt: "2026-05-01T00:00:00.000Z",
      dismissedBannerAt: null,
      completedStepKeys: [],
      steps: [],
      totalSteps: 0,
      completedCount: 0,
      isComplete: true,
      shouldShowBanner: false,
    });

    const { acceleratorStaleProfileDetectJob } = await import("@/jobs/accelerator-stale-profile-detect");
    const result = await acceleratorStaleProfileDetectJob.handler({
      db: {} as never,
      job: {
        id: "job-2",
        jobName: "accelerator.stale-profile.detect",
        payload: {
          tenantId: "tenant-1",
          reason: "tenant_index_refreshed",
        },
        tenantId: "tenant-1",
        attempts: 1,
        maxAttempts: 4,
        scheduledFor: "2026-05-12T12:00:00.000Z",
        lockedBy: "worker-1",
        idempotencyKey: "stale:tenant-1:index-2",
        status: "processing",
        errorMessage: null,
      },
      workerId: "worker-1",
      now: new Date("2026-05-12T12:00:00.000Z"),
    });

    expect(dispatchOperatorAutomationRequestsMock).toHaveBeenCalledWith(expect.objectContaining({
      adminSettings: expect.objectContaining({
        notifications: expect.objectContaining({
          founderReminders: false,
        }),
      }),
      requests: [],
    }));
    expect(result).toMatchObject({
      tenantId: "tenant-1",
      staleCount: 1,
      automationRequestCount: 0,
      draftedCampaignCount: 0,
    });
  });
});
