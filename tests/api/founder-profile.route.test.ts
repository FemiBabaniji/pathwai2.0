import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getDemoAdminClientMock,
  createClientMock,
  loadFounderPortalEditingSessionMock,
  dispatchFounderProfileMutationMock,
} = vi.hoisted(() => ({
  getDemoAdminClientMock: vi.fn(),
  createClientMock: vi.fn(),
  loadFounderPortalEditingSessionMock: vi.fn(),
  dispatchFounderProfileMutationMock: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: createClientMock,
}));

vi.mock("@/lib/accelerator/founder-portal-session", () => ({
  loadFounderPortalEditingSession: loadFounderPortalEditingSessionMock,
}));

vi.mock("@/lib/accelerator/portfolio", () => ({
  dispatchFounderProfileMutation: dispatchFounderProfileMutationMock,
}));

function buildProfile() {
  return {
    founderName: "Naomi Clarke",
    founderRole: "Founder & CEO",
    founderLocation: "Toronto, Ontario",
    founderImageUrl: "",
    founderPhone: "+1 416 555 0188",
    founderLink: "https://linkedin.com/in/naomiclarke",
    founderEmail: "naomi@example.com",
    founderBio: "Founder bio",
    startupName: "Sora Health",
    startupStage: "MVP",
    revenueStatus: "Pre-revenue",
    startupOneLiner: "Period care for Black and Brown women.",
    startupWebsite: "https://sora.health",
    startupBusinessModel: "Subscription",
    startupIndustries: "FemTech\nHealth & Wellness",
    startupLinkedin: "https://linkedin.com/company/sora-health",
    startupInstagram: "",
    startupTwitter: "",
    pitchSummary: "Building culturally competent period care.",
    strengths: "Community building",
    growthAreas: "Fundraising",
    openToSelections: "Investors\nMentorship",
    supportAreas: "",
    supportQuestions: "",
    mentorExpertise: "",
    qualitiesSought: "",
    qualitiesContext: "",
    personalDevelopmentGoals: "",
    programGoals: "Launch waitlist",
    programMilestones: "Jun 2025",
    scheduleUrl: "https://calendly.com/naomi",
  };
}

function createDb() {
  return {
    from(table: string) {
      void table;
      const builder = {
        update() {
          return builder;
        },
        eq() {
          return builder;
        },
        then(onFulfilled: (value: { data: null; error: null }) => unknown, onRejected?: (reason: unknown) => unknown) {
          return Promise.resolve({ data: null, error: null }).then(onFulfilled, onRejected);
        },
      };

      return builder;
    },
  };
}

describe("founder profile route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("returns the founder editing session on GET", async () => {
    const db = createDb();
    getDemoAdminClientMock.mockReturnValue(db);
    createClientMock.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: "user-1",
              email: "naomi@example.com",
            },
          },
        }),
      },
    });
    loadFounderPortalEditingSessionMock.mockResolvedValue({
      ok: true,
      session: {
        available: true,
        canEdit: true,
        reason: null,
        founderClaimed: true,
        savedToAccount: true,
        emailMatchesFounder: true,
        founderEmail: "naomi@example.com",
        currentUserEmail: "naomi@example.com",
        profile: buildProfile(),
        activeProposal: {
          id: "proposal-1",
          status: "proposed",
        },
        activeContextSubmission: {
          id: "submission-1",
          kind: "text",
        },
        requestInbox: [
          {
            id: "request-1",
            campaignId: "campaign-1",
            purpose: "update_request",
            title: "Pathwai requested a founder update",
            description: "Share the latest milestone for your profile.",
            status: "review_needed",
            createdAt: "2026-05-01T10:00:00.000Z",
            dueAt: "2026-05-08T10:00:00.000Z",
            targetWidgetId: "venture_summary",
            suggestedKind: "update",
            suggestedVisibilityScope: "publishable_to_portal",
            requestEventType: "founder_bulk_update_requested",
            rationale: null,
            submissionId: "submission-1",
            proposalId: "proposal-1",
          },
        ],
        changeTimeline: [
          {
            id: "timeline-1",
            at: "2026-05-01T11:00:00.000Z",
            actorType: "pathwai_ai",
            actorLabel: "Pathwai AI",
            status: "proposed",
            title: "Pathwai AI proposed a change to Venture summary",
            description: "Latest traction update ready for review.",
            widgetLabels: ["Venture summary"],
            proposalId: "proposal-1",
            submissionId: "submission-1",
            evidenceLabel: "Founder update",
            evidenceTitle: null,
            evidenceExcerpt: "Signed three pilots.",
            fileRef: null,
            documentClassificationLabel: null,
          },
        ],
        connection: {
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
          currentMatchCount: 2,
          zeroMatchState: false,
          refreshPending: false,
          highlightedWidgetId: null,
        },
        rollout: {
          tenantRolloutState: "enabled",
          featureFlags: {
            founder_context_agent: true,
          },
          experimentAssignments: {
            portal_ready_email: "default",
          },
        },
      },
    });

    const { GET } = await import("@/app/api/t/portal/[slug]/founder-profile/route");
    const response = await GET(
      new NextRequest("http://localhost/api/t/portal/sora-health/founder-profile?token=share-1"),
      { params: Promise.resolve({ slug: "sora-health" }) },
    );
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(loadFounderPortalEditingSessionMock).toHaveBeenCalled();
    expect(json.session).toMatchObject({
      canEdit: true,
      savedToAccount: true,
      founderEmail: "naomi@example.com",
      activeProposal: {
        id: "proposal-1",
      },
      requestInbox: [
        {
          id: "request-1",
          status: "review_needed",
        },
      ],
      changeTimeline: [
        {
          id: "timeline-1",
          status: "proposed",
        },
      ],
      rollout: {
        tenantRolloutState: "enabled",
      },
      connection: {
        currentMatchCount: 2,
      },
    });
  });

  it("persists widget-backed founder profile updates and records contextual events", async () => {
    const db = createDb();
    getDemoAdminClientMock.mockReturnValue(db);
    createClientMock.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: "user-1",
              email: "naomi@example.com",
            },
          },
          error: null,
        }),
      },
    });
    loadFounderPortalEditingSessionMock.mockResolvedValue({
      ok: true,
      session: {
        canEdit: true,
        reason: null,
        founderClaimed: true,
        savedToAccount: true,
        emailMatchesFounder: true,
        founderEmail: "naomi@example.com",
        currentUserEmail: "naomi@example.com",
        profile: buildProfile(),
        activeProposal: null,
        activeContextSubmission: null,
        requestInbox: [],
        changeTimeline: [],
        context: {
          portal: {
            id: "portal-1",
            tenant_id: "tenant-1",
            name: "Sora Health",
          },
        },
      },
    });
    dispatchFounderProfileMutationMock.mockResolvedValue({
      nextProfile: {
        ...buildProfile(),
        openToSelections: "Investors\nMentorship\nBrand Partners",
      },
      portalState: {
        vertical: "accelerator",
      },
      startupName: "Sora Health",
      changedCanonicalPaths: ["networkIntent.openTo"],
      updatedAt: "2026-04-30T12:00:00.000Z",
      eventId: "evt-1",
    });

    const { POST } = await import("@/app/api/t/portal/[slug]/founder-profile/route");
    const response = await POST(new NextRequest("http://localhost/api/t/portal/sora-health/founder-profile", {
      method: "POST",
      body: JSON.stringify({
        token: "share-1",
        widgetId: "open_to",
        updates: {
          openToSelections: "Investors\nMentorship\nBrand Partners",
        },
      }),
    }), { params: Promise.resolve({ slug: "sora-health" }) });
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(dispatchFounderProfileMutationMock).toHaveBeenCalledWith(expect.objectContaining({
      source: "founder_portal_update",
      eventType: "founder_portal_updated",
      widgetId: "open_to",
      actorId: "user-1",
      summary: "Founder updated Open To.",
      updates: {
        openToSelections: "Investors\nMentorship\nBrand Partners",
      },
      context: expect.objectContaining({
        portal: expect.objectContaining({
          id: "portal-1",
        }),
      }),
    }));
    expect(json.profile.openToSelections).toContain("Brand Partners");
  });
});
