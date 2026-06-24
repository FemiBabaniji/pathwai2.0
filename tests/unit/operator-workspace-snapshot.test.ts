import { describe, expect, it } from "vitest";
import { buildDefaultAcceleratorAdminSettings } from "@/lib/accelerator/admin-settings";
import { buildAcceleratorPortalState } from "@/lib/accelerator/projector/build-portal-state";
import { STARTUP_PORTFOLIO_TEMPLATE } from "@/lib/accelerator/templates";
import {
  buildOperatorWorkspaceSnapshot,
  getOperatorWorkspaceFounderDetail,
  listOperatorAttentionQueue,
  listOperatorCampaignSegments,
  listOperatorResolvedReviewTasks,
  listOperatorReviewTasks,
} from "@/lib/accelerator/operator-workspace";
import {
  buildMultiFounderTenantIndexFixture,
  buildTenantCapabilityFixtureIndex,
  buildTenantCapabilityRecord,
} from "./tenant-controller-capabilities.fixtures";

const template = {
  templateId: "template-1",
  versionId: "template-version-1",
  slug: "startup_portfolio" as const,
  ref: "startup_portfolio",
  name: "Startup Portfolio",
  summary: "Startup portfolio page for incubator and accelerator tenants.",
  fleetId: null,
  version: 1,
  draft: STARTUP_PORTFOLIO_TEMPLATE,
};

function buildPortalState(args: {
  startupName: string;
  founderName: string;
  oneLiner: string;
  openTo?: readonly string[];
  supportAreas?: readonly string[];
  stage?: string | null;
  portfolioState?: Record<string, unknown>;
}) {
  return {
    ...buildAcceleratorPortalState({
      template,
      engagement: {
        name: args.startupName,
        phase: "intake",
      },
      existingDataPack: {
        founder: {
          name: args.founderName,
          role: "Founder",
        },
        startup: {
          name: args.startupName,
          oneLiner: args.oneLiner,
          stage: args.stage ?? undefined,
        },
        networking: {
          openTo: args.openTo ?? [],
          supportAreas: args.supportAreas ?? [],
        },
      },
      tenantBranding: {
        tenantName: "BFN Incubator UofT",
      },
    }),
    portfolioState: args.portfolioState ?? null,
  };
}

function buildWorkspacePortals(index: ReturnType<typeof buildMultiFounderTenantIndexFixture>) {
  return index.records.map((record) => ({
    id: record.portalId,
    slug: record.portalSlug ?? record.portalId,
    name: record.startupName,
    updatedAt: record.updatedAt,
    portalState: buildPortalState({
      startupName: record.startupName,
      founderName: record.founderName ?? record.startupName,
      oneLiner: record.headline ?? `${record.startupName} summary`,
      openTo: record.openTo,
      supportAreas: record.supportAreas,
      stage: record.stage,
    }),
  }));
}

describe("operator workspace snapshot", () => {
  it("builds attention queue, review tasks, and campaign segments from canonical portfolio and tenant-controller inputs", () => {
    const index = buildMultiFounderTenantIndexFixture();
    const snapshot = buildOperatorWorkspaceSnapshot({
      index,
      now: new Date("2026-05-12T12:00:00.000Z"),
      onboardingState: {
        tenantId: "tenant-1",
        surface: "tenant",
        startedAt: "2026-05-12T09:00:00.000Z",
        completedAt: null,
        dismissedBannerAt: null,
        completedStepKeys: ["workspace_named"],
        currentStepKey: "branding_set",
        currentStepTitle: "Add your brand",
        steps: [
          {
            key: "workspace_named",
            title: "Name your workspace",
            description: "Give your team a workspace name they'll recognize.",
            done: true,
            cta: { label: "Update name", href: "/dashboard/settings" },
            derivation: "explicit",
          },
          {
            key: "branding_set",
            title: "Add your brand",
            description: "Upload a logo and pick a primary color so portals match your business.",
            done: false,
            cta: { label: "Set branding", href: "/dashboard/settings#branding" },
            derivation: "system_state",
          },
        ],
        totalSteps: 2,
        completedCount: 1,
        isComplete: false,
        shouldShowBanner: true,
        headline: "Welcome — let's set up your workspace",
        description: "Four quick steps to get to your first portal. You can come back to this anytime.",
        continueHref: "/dashboard",
        continueLabel: "Go to dashboard ->",
        bannerTitle: "Finish setting up your workspace.",
        bannerHref: "/dashboard/onboarding",
      },
      portals: [
        {
          id: "portal-atlas",
          slug: "atlas-health",
          name: "Atlas Health",
          updatedAt: "2026-05-10T12:00:00.000Z",
          portalState: buildPortalState({
            startupName: "Atlas Health",
            founderName: "Alicia Stone",
            oneLiner: "Care navigation for newcomer families",
            openTo: ["Peer Mentorship", "Investors"],
            supportAreas: ["Fundraising"],
          }),
        },
        {
          id: "portal-sparrow",
          slug: "sparrow-labs",
          name: "Sparrow Labs",
          updatedAt: "2026-03-01T12:00:00.000Z",
          portalState: buildPortalState({
            startupName: "Sparrow Labs",
            founderName: "Sara Pope",
            oneLiner: "A sparse profile",
            portfolioState: {
              proposals: [
                {
                  id: "proposal-1",
                  portalId: "portal-sparrow",
                  widgetIds: ["open_to"],
                  sourceSubmissionId: "submission-1",
                  summary: "Open To proposal ready for review.",
                  inputKind: "update",
                  changes: [
                    {
                      draftKey: "openToSelections",
                      canonicalPath: "networkIntent.openTo",
                      widgetId: "open_to",
                      previousValue: null,
                      proposedValue: "Investors\nPeer Mentorship",
                    },
                  ],
                  status: "proposed",
                  createdAt: "2026-05-11T12:00:00.000Z",
                },
              ],
              latestActivity: [
                {
                  summary: "Founder asked for help refreshing networking goals.",
                  at: "2026-05-11T11:00:00.000Z",
                  source: "founder_portal_update",
                  widgetId: "open_to",
                },
              ],
              contextSubmissions: [],
              provenance: {},
            },
          }),
        },
      ],
      events: [
        {
          portalId: "portal-sparrow",
          eventType: "founder_notification_delivery_failed",
          createdAt: "2026-05-11T13:00:00.000Z",
          payload: {
            summary: "Campaign email delivery failed.",
          },
        },
      ],
    });

    const queue = listOperatorAttentionQueue(snapshot);
    expect(snapshot.analyticsSummary).toBeNull();
    expect(queue[0]).toMatchObject({
      portalId: "portal-sparrow",
      status: "blocked",
      pendingProposalCount: 1,
    });
    expect(queue[0]?.attentionReasons.map((reason) => reason.kind)).toEqual(expect.arrayContaining([
      "proposal_review_needed",
      "sparse_profile",
      "campaign_followup_needed",
    ]));

    const detail = getOperatorWorkspaceFounderDetail({
      snapshot,
      portalId: "portal-sparrow",
    });
    expect(detail).toMatchObject({
      portalId: "portal-sparrow",
      startupName: "Sparrow Labs",
    });
    expect(detail?.proposals).toHaveLength(1);
    expect(detail?.latestActivity[0]).toMatchObject({
      summary: "Campaign email delivery failed.",
      source: "campaign_delivery",
    });
    expect(detail?.recommendations.some((recommendation) => recommendation.relatedPortalIds.includes("portal-sparrow"))).toBe(true);

    expect(listOperatorReviewTasks(snapshot)).toEqual([
      expect.objectContaining({
        portalId: "portal-sparrow",
        type: "proposal_review",
        proposalId: "proposal-1",
      }),
    ]);

    expect(listOperatorCampaignSegments(snapshot).map((segment) => segment.purpose)).toEqual([
      "context_refresh",
      "portal_ready",
      "stale_profile_nudge",
      "update_request",
    ]);
    expect(snapshot.campaignSegments.find((segment) => segment.purpose === "stale_profile_nudge")?.targetPortalIds).toContain("portal-sparrow");
    expect(snapshot.campaignStudio.presets.map((preset) => preset.purpose)).toEqual([
      "portal_ready",
      "stale_profile_nudge",
      "context_refresh",
      "update_request",
    ]);
  });

  it("includes tenant-scoped automation follow-up tasks in the shared review backlog", () => {
    const index = buildTenantCapabilityFixtureIndex([
      buildTenantCapabilityRecord({
        portalId: "portal-atlas",
        portalSlug: "atlas-health",
        startupName: "Atlas Health",
        founderName: "Alicia Stone",
        founderEmail: "alicia@atlashealth.example.com",
        founderLocation: "Toronto",
        stage: "MVP",
        industries: ["Health Tech"],
        openTo: ["Investors"],
        supportAreas: ["Fundraising"],
      }),
    ]);

    const snapshot = buildOperatorWorkspaceSnapshot({
      index,
      now: new Date("2026-05-12T12:00:00.000Z"),
      onboardingState: {
        tenantId: "tenant-1",
        surface: "tenant",
        startedAt: "2026-05-12T09:00:00.000Z",
        completedAt: null,
        dismissedBannerAt: null,
        completedStepKeys: ["workspace_named"],
        currentStepKey: "branding_set",
        currentStepTitle: "Add your brand",
        steps: [
          {
            key: "workspace_named",
            title: "Name your workspace",
            description: "Give your team a workspace name they'll recognize.",
            done: true,
            cta: { label: "Update name", href: "/dashboard/settings" },
            derivation: "explicit",
          },
          {
            key: "branding_set",
            title: "Add your brand",
            description: "Upload a logo and pick a primary color so portals match your business.",
            done: false,
            cta: { label: "Set branding", href: "/dashboard/settings#branding" },
            derivation: "system_state",
          },
        ],
        totalSteps: 2,
        completedCount: 1,
        isComplete: false,
        shouldShowBanner: true,
        headline: "Welcome — let's set up your workspace",
        description: "Four quick steps to get to your first portal. You can come back to this anytime.",
        continueHref: "/dashboard",
        continueLabel: "Go to dashboard ->",
        bannerTitle: "Finish setting up your workspace.",
        bannerHref: "/dashboard/onboarding",
      },
      portals: [
        {
          id: "portal-atlas",
          slug: "atlas-health",
          name: "Atlas Health",
          updatedAt: "2026-05-10T12:00:00.000Z",
          portalState: buildPortalState({
            startupName: "Atlas Health",
            founderName: "Alicia Stone",
            oneLiner: "Care navigation for newcomer families",
            openTo: ["Investors"],
            supportAreas: ["Fundraising"],
          }),
        },
      ],
      automationRequests: [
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
          status: "acknowledged",
          campaignId: null,
          triggerCount: 1,
          lastTriggeredAt: "2026-05-12T12:00:00.000Z",
          metadata: {
            operatorResolution: {
              status: "acknowledged",
              previousStatus: "requested",
              actorUserId: "operator-1",
              note: "Acknowledged from the operator workspace side rail.",
              updatedAt: "2026-05-12T12:10:00.000Z",
            },
            operatorResolutionHistory: [
              {
                status: "acknowledged",
                previousStatus: "requested",
                actorUserId: "operator-1",
                note: "Acknowledged from the operator workspace side rail.",
                updatedAt: "2026-05-12T12:10:00.000Z",
              },
            ],
          },
          createdAt: "2026-05-12T12:00:00.000Z",
          updatedAt: "2026-05-12T12:00:00.000Z",
        },
        {
          id: "request-onboarding-dismissed",
          tenantId: "tenant-1",
          ruleId: "rule-onboarding-dismissed",
          trigger: "onboarding_step_incomplete",
          action: "create_operator_task",
          audience: "operator",
          portalId: null,
          targetWidgetId: null,
          summary: "Workspace onboarding follow-up is no longer needed.",
          rationale: "Operator confirmed the onboarding gap was already covered elsewhere.",
          dedupeKey: "rule-onboarding-dismissed:tenant:tenant-1",
          experimentKey: null,
          status: "dismissed",
          campaignId: null,
          triggerCount: 1,
          lastTriggeredAt: "2026-05-12T11:30:00.000Z",
          metadata: {
            operatorResolution: {
              status: "dismissed",
              previousStatus: "requested",
              actorUserId: "operator-2",
              note: "Duplicate follow-up after manual onboarding review.",
              updatedAt: "2026-05-12T12:25:00.000Z",
            },
            operatorResolutionHistory: [
              {
                status: "dismissed",
                previousStatus: "requested",
                actorUserId: "operator-2",
                note: "Duplicate follow-up after manual onboarding review.",
                updatedAt: "2026-05-12T12:25:00.000Z",
              },
            ],
          },
          createdAt: "2026-05-12T11:30:00.000Z",
          updatedAt: "2026-05-12T12:25:00.000Z",
        },
      ],
    });

    expect(listOperatorReviewTasks(snapshot)).toContainEqual(expect.objectContaining({
      portalId: null,
      type: "nudge_review",
      title: "Workspace onboarding follow-up",
      summary: "Workspace onboarding is still incomplete.",
      priority: "medium",
      automationStatus: "acknowledged",
      automationRationale: "Operator onboarding follow-up is eligible under the tenant automation rule.",
      automationResolution: {
        status: "acknowledged",
        actorUserId: "operator-1",
        note: "Acknowledged from the operator workspace side rail.",
        updatedAt: "2026-05-12T12:10:00.000Z",
        historyCount: 1,
      },
    }));
    expect(snapshot.onboardingState?.steps.find((step) => step.key === "branding_set")?.done).toBe(false);
    expect(listOperatorResolvedReviewTasks(snapshot)).toContainEqual(expect.objectContaining({
      portalId: null,
      type: "nudge_review",
      title: "Workspace onboarding follow-up",
      summary: "Workspace onboarding follow-up is no longer needed.",
      automationStatus: "dismissed",
      automationResolution: {
        status: "dismissed",
        actorUserId: "operator-2",
        note: "Duplicate follow-up after manual onboarding review.",
        updatedAt: "2026-05-12T12:25:00.000Z",
        historyCount: 1,
      },
    }));
  });

  it("derives stale, missing-intent, and match-opportunity reasons from canonical records without UI recomputation", () => {
    const index = buildTenantCapabilityFixtureIndex([
      buildTenantCapabilityRecord({
        portalId: "portal-anchor",
        portalSlug: "anchor-health",
        startupName: "Anchor Health",
        founderName: "Amara Cole",
        founderEmail: "amara@anchor.example.com",
        founderLocation: "Toronto",
        stage: "MVP",
        industries: ["Health Tech"],
        openTo: ["Investors"],
        supportAreas: ["Fundraising"],
        expertiseOffered: ["Operations"],
        strengths: ["Go-to-market"],
        goals: ["Hospital pilots"],
        updatedAt: "2026-05-10T12:00:00.000Z",
      }),
      buildTenantCapabilityRecord({
        portalId: "portal-bloom",
        portalSlug: "bloom-care",
        startupName: "Bloom Care",
        founderName: "Bianca Mills",
        founderEmail: "bianca@bloom.example.com",
        founderLocation: "Toronto",
        stage: "MVP",
        industries: ["Health Tech"],
        openTo: ["Investors"],
        supportAreas: ["Fundraising"],
        expertiseOffered: ["Clinical Ops"],
        strengths: ["Customer Discovery"],
        goals: ["Provider pilots"],
        updatedAt: "2026-05-09T12:00:00.000Z",
      }),
      buildTenantCapabilityRecord({
        portalId: "portal-quiet",
        portalSlug: "quiet-clinic",
        startupName: "Quiet Clinic",
        founderName: "Quinn Hart",
        founderEmail: "quinn@quiet.example.com",
        founderLocation: "Montreal",
        stage: "Idea",
        industries: ["Health Tech"],
        openTo: [],
        supportAreas: [],
        expertiseOffered: [],
        strengths: [],
        goals: [],
        updatedAt: "2025-12-01T12:00:00.000Z",
      }),
    ]);

    const snapshot = buildOperatorWorkspaceSnapshot({
      index,
      now: new Date("2026-05-12T12:00:00.000Z"),
      portals: [
        {
          id: "portal-anchor",
          slug: "anchor-health",
          name: "Anchor Health",
          updatedAt: "2026-05-10T12:00:00.000Z",
          portalState: buildPortalState({
            startupName: "Anchor Health",
            founderName: "Amara Cole",
            oneLiner: "Care navigation for hospital discharge teams",
            openTo: ["Investors"],
            supportAreas: ["Fundraising"],
            stage: "MVP",
          }),
        },
        {
          id: "portal-bloom",
          slug: "bloom-care",
          name: "Bloom Care",
          updatedAt: "2026-05-09T12:00:00.000Z",
          portalState: buildPortalState({
            startupName: "Bloom Care",
            founderName: "Bianca Mills",
            oneLiner: "Clinical coordination support for families",
            openTo: ["Investors"],
            supportAreas: ["Fundraising"],
            stage: "MVP",
          }),
        },
        {
          id: "portal-quiet",
          slug: "quiet-clinic",
          name: "Quiet Clinic",
          updatedAt: "2025-12-01T12:00:00.000Z",
          portalState: buildPortalState({
            startupName: "Quiet Clinic",
            founderName: "Quinn Hart",
            oneLiner: "Care reminders for small clinics",
            openTo: [],
            supportAreas: [],
            stage: "Idea",
          }),
        },
      ],
      events: [
        {
          portalId: "portal-anchor",
          eventType: "founder_context_submitted",
          createdAt: "2026-05-11T15:00:00.000Z",
          payload: {
            summary: "Founder shared new partnership context.",
            targetWidgetId: "contact",
          },
        },
      ],
    });

    const anchorDetail = getOperatorWorkspaceFounderDetail({
      snapshot,
      portalId: "portal-anchor",
    });
    expect(anchorDetail?.attentionReasons.map((reason) => reason.kind)).toContain("high_value_match_opportunity");
    expect(anchorDetail?.latestActivity[0]).toMatchObject({
      summary: "Founder shared new partnership context.",
      widgetId: "contact",
    });

    const quietDetail = getOperatorWorkspaceFounderDetail({
      snapshot,
      portalId: "portal-quiet",
    });
    expect(quietDetail?.attentionReasons.map((reason) => reason.kind)).toEqual(expect.arrayContaining([
      "sparse_profile",
      "stale_profile",
      "missing_networking_intent",
    ]));

    const queue = listOperatorAttentionQueue(snapshot);
    expect(queue.find((record) => record.portalId === "portal-quiet")).toMatchObject({
      status: "needs_attention",
    });
  });

  it("prefers persisted stale-profile signals when the background scan is available", () => {
    const index = buildTenantCapabilityFixtureIndex([
      buildTenantCapabilityRecord({
        portalId: "portal-stale",
        portalSlug: "stale-health",
        startupName: "Stale Health",
        founderName: "Sam North",
        founderEmail: "sam@stale.example.com",
        founderLocation: "Toronto",
        stage: "Idea",
        industries: ["Health Tech"],
        openTo: [],
        supportAreas: [],
        updatedAt: "2026-05-10T12:00:00.000Z",
      }),
    ]);

    const snapshot = buildOperatorWorkspaceSnapshot({
      index,
      now: new Date("2026-05-12T12:00:00.000Z"),
      portals: [
        {
          id: "portal-stale",
          slug: "stale-health",
          name: "Stale Health",
          updatedAt: "2026-05-10T12:00:00.000Z",
          portalState: buildPortalState({
            startupName: "Stale Health",
            founderName: "Sam North",
            oneLiner: "Care reminders for small clinics",
            openTo: [],
            supportAreas: [],
            stage: "Idea",
          }),
        },
      ],
      staleSignals: [
        {
          tenantId: "tenant-1",
          portalId: "portal-stale",
          portalSlug: "stale-health",
          founderName: "Sam North",
          founderEmail: "sam@stale.example.com",
          startupName: "Stale Health",
          status: "stale",
          severity: "high",
          targetWidgetId: "open_to",
          summary: "Stale Health has stale networking profile signals (120 days since the last meaningful update).",
          rationale: "Last founder activity was recorded on 2026-01-01. Refresh founder positioning or current asks so search, matching, and operator follow-up stay accurate.",
          lastActivityAt: "2026-01-01T12:00:00.000Z",
          staleSince: "2026-01-01T12:00:00.000Z",
          staleDays: 120,
          generatedAt: "2026-05-12T12:00:00.000Z",
          detectedAt: "2026-05-12T12:00:00.000Z",
          metadata: {},
          lastReason: null,
          lastTriggerEventType: null,
        },
      ],
    });

    const detail = getOperatorWorkspaceFounderDetail({
      snapshot,
      portalId: "portal-stale",
    });

    expect(detail?.attentionReasons).toEqual(expect.arrayContaining([
      expect.objectContaining({
        kind: "stale_profile",
        severity: "high",
        summary: "Stale Health has stale networking profile signals (120 days since the last meaningful update).",
      }),
    ]));
  });

  it("removes founder-matching recommendations when matching suggestions are disabled", () => {
    const index = buildMultiFounderTenantIndexFixture();
    const defaults = buildDefaultAcceleratorAdminSettings(index.tenant.name);
    const snapshot = buildOperatorWorkspaceSnapshot({
      index,
      adminSettings: {
        ...defaults,
        automation: {
          ...defaults.automation,
          matchingSuggestions: false,
        },
      },
      portals: buildWorkspacePortals(index),
    });

    expect(snapshot.matchEdges).toEqual([]);
    expect(snapshot.recommendations.some((recommendation) => recommendation.capability === "founder_matching")).toBe(false);
  });

  it("removes mentor matches and mentor recommendations when mentor matching is disabled", () => {
    const index = buildMultiFounderTenantIndexFixture();
    const snapshot = buildOperatorWorkspaceSnapshot({
      index,
      adminSettings: {
        ...buildDefaultAcceleratorAdminSettings(index.tenant.name),
        matchingEnabled: false,
      },
      mentors: [
        {
          id: "mentor-1",
          tenantId: index.tenant.id,
          name: "Mina Shah",
          headline: "Health-tech operator and investor",
          email: "mina@example.com",
          linkedinUrl: "https://www.linkedin.com/in/mina-shah",
          industries: ["Health Tech"],
          expertise: ["Fundraising", "Health Tech"],
          strengths: ["Go-to-market"],
          topics: ["Fundraising"],
          compatibleStages: ["MVP", "Pre-seed", "Seed"],
          availability: "available",
          capacity: 4,
          notes: null,
          createdBy: null,
          updatedBy: null,
          createdAt: "2026-05-01T12:00:00.000Z",
          updatedAt: "2026-05-01T12:00:00.000Z",
        },
      ],
      portals: buildWorkspacePortals(index),
    });

    expect(snapshot.mentorMatches).toEqual([]);
    expect(snapshot.recommendations.some((recommendation) => recommendation.capability === "mentor_matching")).toBe(false);
  });

  it("projects operator, campaign, and tenant-controller events into the founder activity feed", () => {
    const index = buildTenantCapabilityFixtureIndex([
      buildTenantCapabilityRecord({
        portalId: "portal-atlas",
        portalSlug: "atlas-health",
        startupName: "Atlas Health",
        founderName: "Alicia Stone",
        founderEmail: "alicia@atlashealth.example.com",
        founderLocation: "Toronto",
        stage: "MVP",
        industries: ["Health Tech"],
        openTo: ["Investors"],
        supportAreas: ["Fundraising"],
        expertiseOffered: ["Product Strategy"],
        strengths: ["Community Design"],
        goals: ["Pilot customers"],
      }),
    ]);

    const snapshot = buildOperatorWorkspaceSnapshot({
      index,
      now: new Date("2026-05-12T12:00:00.000Z"),
      portals: [
        {
          id: "portal-atlas",
          slug: "atlas-health",
          name: "Atlas Health",
          updatedAt: "2026-05-10T12:00:00.000Z",
          portalState: buildPortalState({
            startupName: "Atlas Health",
            founderName: "Alicia Stone",
            oneLiner: "Care navigation for newcomer families",
            openTo: ["Investors"],
            supportAreas: ["Fundraising"],
            portfolioState: {
              proposals: [],
              latestActivity: [
                {
                  summary: "Founder refreshed venture summary.",
                  at: "2026-05-09T10:00:00.000Z",
                  source: "founder_portal_update",
                  widgetId: "venture_summary",
                },
              ],
              contextSubmissions: [],
              provenance: {},
            },
          }),
        },
      ],
      events: [
        {
          portalId: "portal-atlas",
          eventType: "operator_proposal_approved",
          createdAt: "2026-05-11T14:00:00.000Z",
          payload: {
            summary: "Operator approved the updated traction proposal.",
          },
        },
        {
          portalId: "portal-atlas",
          eventType: "founder_notification_campaign_scheduled",
          createdAt: "2026-05-11T12:00:00.000Z",
          payload: {
            summary: "Context refresh campaign scheduled.",
          },
        },
        {
          portalId: "portal-atlas",
          eventType: "tenant_controller_matches_recomputed",
          createdAt: "2026-05-11T16:00:00.000Z",
          payload: {
            summary: "Tenant controller refreshed founder matches after the new update.",
          },
        },
      ],
    });

    const detail = getOperatorWorkspaceFounderDetail({
      snapshot,
      portalId: "portal-atlas",
    });

    expect(detail?.latestActivity.slice(0, 3)).toEqual([
      expect.objectContaining({
        source: "tenant_controller",
        summary: "Tenant controller refreshed founder matches after the new update.",
      }),
      expect.objectContaining({
        source: "operator_action",
        summary: "Operator approved the updated traction proposal.",
      }),
      expect.objectContaining({
        source: "engagement_event",
        summary: "Context refresh campaign scheduled.",
      }),
    ]);
  });
});
