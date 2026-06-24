import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getDemoAdminClientMock,
  createClientMock,
  loadFounderPortalEditingSessionMock,
  dispatchFounderRequestOpenedMock,
  dispatchFounderQuestionnaireDraftMock,
  dispatchFounderQuestionnaireSubmissionMock,
} = vi.hoisted(() => ({
  getDemoAdminClientMock: vi.fn(),
  createClientMock: vi.fn(),
  loadFounderPortalEditingSessionMock: vi.fn(),
  dispatchFounderRequestOpenedMock: vi.fn(),
  dispatchFounderQuestionnaireDraftMock: vi.fn(),
  dispatchFounderQuestionnaireSubmissionMock: vi.fn(),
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
  dispatchFounderRequestOpened: dispatchFounderRequestOpenedMock,
  dispatchFounderQuestionnaireDraft: dispatchFounderQuestionnaireDraftMock,
  dispatchFounderQuestionnaireSubmission: dispatchFounderQuestionnaireSubmissionMock,
}));

function buildQuestionnaireRequest() {
  return {
    id: "request-1",
    campaignId: "campaign-1",
    questionnaireId: "questionnaire-1",
    purpose: "update_request",
    title: "Quarterly founder check-in",
    description: "Share your latest traction.",
    status: "requested",
    createdAt: "2026-05-06T12:00:00.000Z",
    dueAt: "2026-05-12T12:00:00.000Z",
    targetWidgetId: "venture_summary",
    suggestedKind: "update",
    suggestedVisibilityScope: "publishable_to_portal",
    requestEventType: "founder_bulk_update_requested",
    rationale: null,
    submissionId: null,
    proposalId: null,
    questionnaire: {
      id: "questionnaire-1",
      title: "Quarterly founder check-in",
      description: "Share the latest traction signal.",
      questions: [
        {
          id: "traction_update",
          label: "What changed in traction?",
          helpText: null,
          type: "text",
          required: true,
          options: [],
          saveTarget: {
            kind: "mapped_field",
            draftKey: "startupOneLiner",
          },
        },
      ],
    },
    latestQuestionnaireDraft: null,
    latestQuestionnaireResponse: null,
  };
}

describe("founder profile questionnaire route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    getDemoAdminClientMock.mockReturnValue({} as never);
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
        requestInbox: [buildQuestionnaireRequest()],
        context: {
          portal: {
            id: "portal-1",
            tenant_id: "tenant-1",
            name: "Sora Health",
          },
        },
      },
    });
  });

  it("persists draft mode without submitting a questionnaire response", async () => {
    dispatchFounderQuestionnaireDraftMock.mockResolvedValue({
      draft: {
        requestId: "request-1",
        campaignId: "campaign-1",
        questionnaireId: "questionnaire-1",
        updatedAt: "2026-05-06T12:05:00.000Z",
        answers: {
          traction_update: "Signed three paid pilots.",
        },
      },
      portalState: {
        vertical: "accelerator",
      },
    });

    const { POST } = await import("@/app/api/t/portal/[slug]/founder-profile/questionnaire/route");
    const response = await POST(new NextRequest("http://localhost/api/t/portal/sora-health/founder-profile/questionnaire", {
      method: "POST",
      body: JSON.stringify({
        token: "share-1",
        mode: "draft",
        requestId: "request-1",
        answers: {
          traction_update: "Signed three paid pilots.",
        },
      }),
    }), { params: Promise.resolve({ slug: "sora-health" }) });
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(dispatchFounderQuestionnaireDraftMock).toHaveBeenCalledWith(expect.objectContaining({
      request: expect.objectContaining({
        id: "request-1",
      }),
      questionnaire: expect.objectContaining({
        id: "questionnaire-1",
      }),
      answers: {
        traction_update: "Signed three paid pilots.",
      },
    }));
    expect(dispatchFounderQuestionnaireSubmissionMock).not.toHaveBeenCalled();
    expect(dispatchFounderRequestOpenedMock).not.toHaveBeenCalled();
    expect(json).toEqual({
      draft: {
        requestId: "request-1",
        campaignId: "campaign-1",
        questionnaireId: "questionnaire-1",
        updatedAt: "2026-05-06T12:05:00.000Z",
        answers: {
          traction_update: "Signed three paid pilots.",
        },
      },
      portal: {
        id: "portal-1",
        portalState: {
          vertical: "accelerator",
        },
      },
    });
  });

  it("defaults to submit mode and returns the saved questionnaire response", async () => {
    dispatchFounderQuestionnaireSubmissionMock.mockResolvedValue({
      response: {
        id: "response-1",
        requestId: "request-1",
        campaignId: "campaign-1",
        questionnaireId: "questionnaire-1",
        submissionChannel: "portal",
        submittedAt: "2026-05-06T12:10:00.000Z",
        answers: {
          traction_update: "Signed three paid pilots.",
        },
        customFieldAnswers: {},
        submittedByActorId: "user-1",
        submittedByActorType: "founder",
      },
      profile: {
        startupOneLiner: "Signed three paid pilots.",
      },
      portalState: {
        vertical: "accelerator",
      },
    });

    const { POST } = await import("@/app/api/t/portal/[slug]/founder-profile/questionnaire/route");
    const response = await POST(new NextRequest("http://localhost/api/t/portal/sora-health/founder-profile/questionnaire", {
      method: "POST",
      body: JSON.stringify({
        token: "share-1",
        requestId: "request-1",
        answers: {
          traction_update: "Signed three paid pilots.",
        },
      }),
    }), { params: Promise.resolve({ slug: "sora-health" }) });
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(dispatchFounderQuestionnaireSubmissionMock).toHaveBeenCalledWith(expect.objectContaining({
      request: expect.objectContaining({
        id: "request-1",
      }),
      questionnaire: expect.objectContaining({
        id: "questionnaire-1",
      }),
      answers: {
        traction_update: "Signed three paid pilots.",
      },
      actorId: "user-1",
      submissionChannel: "portal",
    }));
    expect(dispatchFounderQuestionnaireDraftMock).not.toHaveBeenCalled();
    expect(dispatchFounderRequestOpenedMock).not.toHaveBeenCalled();
    expect(json).toEqual({
      response: {
        id: "response-1",
        requestId: "request-1",
        campaignId: "campaign-1",
        questionnaireId: "questionnaire-1",
        submissionChannel: "portal",
        submittedAt: "2026-05-06T12:10:00.000Z",
        answers: {
          traction_update: "Signed three paid pilots.",
        },
        customFieldAnswers: {},
        submittedByActorId: "user-1",
        submittedByActorType: "founder",
      },
      profile: {
        startupOneLiner: "Signed three paid pilots.",
      },
      portal: {
        id: "portal-1",
        portalState: {
          vertical: "accelerator",
        },
      },
    });
  });

  it("records request-open telemetry without saving a draft or submission", async () => {
    dispatchFounderRequestOpenedMock.mockResolvedValue({
      openedAt: "2026-05-06T12:02:00.000Z",
    });

    const { POST } = await import("@/app/api/t/portal/[slug]/founder-profile/questionnaire/route");
    const response = await POST(new NextRequest("http://localhost/api/t/portal/sora-health/founder-profile/questionnaire", {
      method: "POST",
      body: JSON.stringify({
        token: "share-1",
        mode: "opened",
        requestId: "request-1",
      }),
    }), { params: Promise.resolve({ slug: "sora-health" }) });
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(dispatchFounderRequestOpenedMock).toHaveBeenCalledWith(expect.objectContaining({
      request: expect.objectContaining({
        id: "request-1",
      }),
      questionnaire: expect.objectContaining({
        id: "questionnaire-1",
      }),
      actorId: "user-1",
      actorType: "user",
    }));
    expect(dispatchFounderQuestionnaireDraftMock).not.toHaveBeenCalled();
    expect(dispatchFounderQuestionnaireSubmissionMock).not.toHaveBeenCalled();
    expect(json).toEqual({
      tracked: true,
      openedAt: "2026-05-06T12:02:00.000Z",
    });
  });

  it("rejects invalid mode values instead of silently falling back to submit", async () => {
    const { POST } = await import("@/app/api/t/portal/[slug]/founder-profile/questionnaire/route");
    const response = await POST(new NextRequest("http://localhost/api/t/portal/sora-health/founder-profile/questionnaire", {
      method: "POST",
      body: JSON.stringify({
        token: "share-1",
        mode: "save_for_later",
        requestId: "request-1",
      }),
    }), { params: Promise.resolve({ slug: "sora-health" }) });

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "mode must be one of draft, submit, or opened",
    });
    expect(dispatchFounderQuestionnaireDraftMock).not.toHaveBeenCalled();
    expect(dispatchFounderQuestionnaireSubmissionMock).not.toHaveBeenCalled();
    expect(dispatchFounderRequestOpenedMock).not.toHaveBeenCalled();
  });

  it("rejects non-object answers for draft and submit writes", async () => {
    const { POST } = await import("@/app/api/t/portal/[slug]/founder-profile/questionnaire/route");
    const response = await POST(new NextRequest("http://localhost/api/t/portal/sora-health/founder-profile/questionnaire", {
      method: "POST",
      body: JSON.stringify({
        token: "share-1",
        mode: "draft",
        requestId: "request-1",
        answers: ["wrong"],
      }),
    }), { params: Promise.resolve({ slug: "sora-health" }) });

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "answers must be an object",
    });
    expect(dispatchFounderQuestionnaireDraftMock).not.toHaveBeenCalled();
    expect(dispatchFounderQuestionnaireSubmissionMock).not.toHaveBeenCalled();
  });

  it("rejects non-object JSON payloads before reading request fields", async () => {
    const { POST } = await import("@/app/api/t/portal/[slug]/founder-profile/questionnaire/route");
    const response = await POST(new NextRequest("http://localhost/api/t/portal/sora-health/founder-profile/questionnaire", {
      method: "POST",
      body: JSON.stringify(["wrong"]),
    }), { params: Promise.resolve({ slug: "sora-health" }) });

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "JSON body must be an object",
    });
    expect(dispatchFounderQuestionnaireDraftMock).not.toHaveBeenCalled();
    expect(dispatchFounderQuestionnaireSubmissionMock).not.toHaveBeenCalled();
    expect(dispatchFounderRequestOpenedMock).not.toHaveBeenCalled();
  });
});
