import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getDemoAdminClientMock,
  createClientMock,
  loadFounderPortalEditingSessionMock,
  dispatchFounderProposalReviewMock,
} = vi.hoisted(() => ({
  getDemoAdminClientMock: vi.fn(),
  createClientMock: vi.fn(),
  loadFounderPortalEditingSessionMock: vi.fn(),
  dispatchFounderProposalReviewMock: vi.fn(),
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

vi.mock("@/lib/accelerator/portfolio/dispatch-founder-proposal-review", () => ({
  dispatchFounderProposalReview: dispatchFounderProposalReviewMock,
}));

function createDb() {
  return {};
}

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
    startupIndustries: "FemTech",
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

describe("founder profile proposals route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("confirms a proposal through the shared controller-backed review helper", async () => {
    getDemoAdminClientMock.mockReturnValue(createDb());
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
        profile: buildProfile(),
        context: {
          portal: {
            id: "portal-1",
            tenant_id: "tenant-1",
            name: "Sora Health",
          },
        },
      },
    });
    dispatchFounderProposalReviewMock.mockResolvedValue({
      action: "confirm",
      proposal: {
        id: "proposal-1",
        status: "confirmed",
      },
      portalState: {
        vertical: "accelerator",
      },
      profile: {
        ...buildProfile(),
        startupBusinessModel: "Subscription plus enterprise clinics",
      },
      updatedAt: "2026-04-30T12:00:00.000Z",
      eventId: "evt-1",
    });

    const { POST } = await import("@/app/api/t/portal/[slug]/founder-profile/proposals/route");
    const response = await POST(new NextRequest("http://localhost/api/t/portal/sora-health/founder-profile/proposals", {
      method: "POST",
      body: JSON.stringify({
        token: "share-1",
        proposalId: "proposal-1",
        action: "confirm",
        selectedWidgetIds: ["venture_summary"],
        changes: [
          {
            draftKey: "startupBusinessModel",
            canonicalPath: "venture.businessModel",
            proposedValue: "Subscription plus enterprise clinics",
          },
        ],
      }),
    }), { params: Promise.resolve({ slug: "sora-health" }) });
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(dispatchFounderProposalReviewMock).toHaveBeenCalledWith(expect.objectContaining({
      proposalId: "proposal-1",
      action: "confirm",
      actorId: "user-1",
      selectedWidgetIds: ["venture_summary"],
      changes: [
        {
          draftKey: "startupBusinessModel",
          canonicalPath: "venture.businessModel",
          proposedValue: "Subscription plus enterprise clinics",
        },
      ],
    }));
    expect(json.proposal).toMatchObject({
      id: "proposal-1",
      status: "confirmed",
    });
    expect(json.profile.startupBusinessModel).toBe("Subscription plus enterprise clinics");
  });

  it("rejects a proposal without mutating founder-visible truth", async () => {
    getDemoAdminClientMock.mockReturnValue(createDb());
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
        profile: buildProfile(),
        context: {
          portal: {
            id: "portal-1",
            tenant_id: "tenant-1",
            name: "Sora Health",
          },
        },
      },
    });
    dispatchFounderProposalReviewMock.mockResolvedValue({
      action: "reject",
      proposal: {
        id: "proposal-1",
        status: "rejected",
      },
      portalState: {
        vertical: "accelerator",
      },
      profile: buildProfile(),
      updatedAt: "2026-04-30T12:00:00.000Z",
      eventId: "evt-2",
    });

    const { POST } = await import("@/app/api/t/portal/[slug]/founder-profile/proposals/route");
    const response = await POST(new NextRequest("http://localhost/api/t/portal/sora-health/founder-profile/proposals", {
      method: "POST",
      body: JSON.stringify({
        token: "share-1",
        proposalId: "proposal-1",
        action: "reject",
      }),
    }), { params: Promise.resolve({ slug: "sora-health" }) });
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(dispatchFounderProposalReviewMock).toHaveBeenCalledWith(expect.objectContaining({
      proposalId: "proposal-1",
      action: "reject",
    }));
    expect(json.proposal).toMatchObject({
      id: "proposal-1",
      status: "rejected",
    });
    expect(json.profile.startupBusinessModel).toBe("Subscription");
  });
});
