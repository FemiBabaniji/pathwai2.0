import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildBfnSamplePortalDataPack } from "@/lib/accelerator/demo/bfn-sample-portal";
import { createSupabaseMock } from "../helpers/supabase";

const {
  resolveAcceleratorPortalAccessBySlugMock,
  loadAcceleratorPortalContextMock,
  loadPersistedPortfolioProposalProjectionsForPortalMock,
} = vi.hoisted(() => ({
  resolveAcceleratorPortalAccessBySlugMock: vi.fn(),
  loadAcceleratorPortalContextMock: vi.fn(),
  loadPersistedPortfolioProposalProjectionsForPortalMock: vi.fn(),
}));

vi.mock("@/lib/portal/accelerator-access", () => ({
  resolveAcceleratorPortalAccessBySlug: resolveAcceleratorPortalAccessBySlugMock,
}));

vi.mock("@/lib/accelerator/update-packet/service", () => ({
  loadAcceleratorPortalContext: loadAcceleratorPortalContextMock,
}));

vi.mock("@/lib/accelerator/background-jobs/proposal-projections", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/background-jobs/proposal-projections")>("@/lib/accelerator/background-jobs/proposal-projections");
  return {
    ...actual,
    loadPersistedPortfolioProposalProjectionsForPortal: loadPersistedPortfolioProposalProjectionsForPortalMock,
  };
});

describe("founder portal session", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-05T12:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("uses the durable proposal projection as a read fallback when stored portal_state lacks the proposal", async () => {
    const dataPack = buildBfnSamplePortalDataPack();
    const founderDataPack = {
      ...dataPack,
      founder: {
        ...dataPack.founder,
        email: "naomi@example.com",
      },
    };

    resolveAcceleratorPortalAccessBySlugMock.mockResolvedValue({
      ok: true,
      engagement: {
        id: "portal-1",
        tenant_id: "tenant-1",
      },
    });
    loadAcceleratorPortalContextMock.mockResolvedValue({
      portal: {
        id: "portal-1",
        tenant_id: "tenant-1",
        name: "Sora Health",
      },
      claimState: {
        founderClaimed: true,
        claimantUserId: "user-1",
      },
      snapshot: {
        acceleratorDataPack: founderDataPack,
        portfolioState: {
          provenance: {},
          latestActivity: [],
          contextSubmissions: [],
          proposals: [],
        },
      },
    });
    loadPersistedPortfolioProposalProjectionsForPortalMock.mockResolvedValue([
      {
        proposalId: "proposal-1",
        tenantId: "tenant-1",
        portalId: "portal-1",
        sourceSubmissionId: "submission-1",
        proposal: {
          id: "proposal-1",
          portalId: "portal-1",
          widgetIds: ["venture_summary"],
          sourceSubmissionId: "submission-1",
          summary: "Venture summary proposal ready for review.",
          inputKind: "update",
          changes: [],
          status: "proposed",
          createdAt: "2026-04-30T12:00:00.000Z",
          confirmedAt: null,
        },
        sourceSubmission: {
          id: "submission-1",
          portalId: "portal-1",
          actorId: "user-1",
          actorType: "founder",
          kind: "update",
          widgetId: "venture_summary",
          text: "We refined pricing and signed two pilots.",
          fileRef: null,
          metadata: {},
          createdAt: "2026-04-30T12:00:00.000Z",
        },
        projectedAt: "2026-04-30T12:01:00.000Z",
        lastReason: "founder_ai_enrichment_proposed",
        lastTriggerEventType: "founder_ai_enrichment_proposed",
      },
    ]);

    const db = createSupabaseMock((state) => {
      if (state.table === "engagement_participants" && state.action === "select") {
        return {
          data: {
            id: "participant-1",
            user_id: "user-1",
            email: "naomi@example.com",
            role: "client_contact",
          },
          error: null,
        };
      }

      return { data: null, error: null };
    });

    const { loadFounderPortalEditingSession } = await import("@/lib/accelerator/founder-portal-session");
    const result = await loadFounderPortalEditingSession({
      db: db as never,
      slug: "sora-health",
      user: {
        id: "user-1",
        email: "naomi@example.com",
      } as never,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) {
      throw new Error("Expected founder session");
    }
    expect(result.session.activeProposal).toMatchObject({
      id: "proposal-1",
      status: "proposed",
    });
    expect(result.session.activeContextSubmission).toMatchObject({
      id: "submission-1",
      kind: "update",
    });
    expect(result.session.connection).toMatchObject({
      currentMatchCount: null,
      refreshPending: false,
    });
  }, 10000);

  it("does not surface private or AI-only submissions as founder review work", async () => {
    const dataPack = buildBfnSamplePortalDataPack();

    resolveAcceleratorPortalAccessBySlugMock.mockResolvedValue({
      ok: true,
      engagement: {
        id: "portal-1",
        tenant_id: "tenant-1",
      },
    });
    loadAcceleratorPortalContextMock.mockResolvedValue({
      portal: {
        id: "portal-1",
        tenant_id: "tenant-1",
        name: "Sora Health",
      },
      claimState: {
        founderClaimed: true,
        claimantUserId: "user-1",
      },
      snapshot: {
        acceleratorDataPack: dataPack,
        portfolioState: {
          provenance: {},
          latestActivity: [],
          contextSubmissions: [],
          proposals: [],
        },
      },
    });
    loadPersistedPortfolioProposalProjectionsForPortalMock.mockResolvedValue([
      {
        proposalId: "proposal-1",
        tenantId: "tenant-1",
        portalId: "portal-1",
        sourceSubmissionId: "submission-1",
        proposal: {
          id: "proposal-1",
          portalId: "portal-1",
          widgetIds: ["venture_summary"],
          sourceSubmissionId: "submission-1",
          summary: "Internal founder context captured.",
          inputKind: "context",
          changes: [],
          status: "proposed",
          provider: "openai",
          model: "gpt-4o-mini",
          metadata: {
            visibilityScope: "ai_only",
          },
          createdAt: "2026-04-30T12:00:00.000Z",
          confirmedAt: null,
        },
        sourceSubmission: {
          id: "submission-1",
          portalId: "portal-1",
          actorId: "user-1",
          actorType: "founder",
          kind: "context",
          widgetId: "venture_summary",
          text: "Use this for matching and operator context only.",
          fileRef: null,
          metadata: {
            visibilityScope: "ai_only",
          },
          createdAt: "2026-04-30T12:00:00.000Z",
        },
        projectedAt: "2026-04-30T12:01:00.000Z",
        lastReason: "founder_ai_enrichment_proposed",
        lastTriggerEventType: "founder_ai_enrichment_proposed",
      },
    ]);

    const db = createSupabaseMock((state) => {
      if (state.table === "engagement_participants" && state.action === "select") {
        return {
          data: {
            id: "participant-1",
            user_id: "user-1",
            email: "naomi@example.com",
            role: "client_contact",
          },
          error: null,
        };
      }

      return { data: null, error: null };
    });

    const { loadFounderPortalEditingSession } = await import("@/lib/accelerator/founder-portal-session");
    const result = await loadFounderPortalEditingSession({
      db: db as never,
      slug: "sora-health",
      user: {
        id: "user-1",
        email: "naomi@example.com",
      } as never,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) {
      throw new Error("Expected founder session");
    }
    expect(result.session.activeProposal).toBeNull();
    expect(result.session.activeContextSubmission).toBeNull();
  });

  it("builds a founder request inbox from request events and proposal lifecycle state", async () => {
    const dataPack = buildBfnSamplePortalDataPack();

    resolveAcceleratorPortalAccessBySlugMock.mockResolvedValue({
      ok: true,
      engagement: {
        id: "portal-1",
        tenant_id: "tenant-1",
      },
    });
    loadAcceleratorPortalContextMock.mockResolvedValue({
      portal: {
        id: "portal-1",
        tenant_id: "tenant-1",
        name: "Sora Health",
      },
      claimState: {
        founderClaimed: true,
        claimantUserId: "user-1",
      },
      snapshot: {
        acceleratorDataPack: dataPack,
        portfolioState: {
          provenance: {},
          latestActivity: [],
          contextSubmissions: [],
          proposals: [],
        },
      },
    });
    loadPersistedPortfolioProposalProjectionsForPortalMock.mockResolvedValue([
      {
        proposalId: "proposal-1",
        tenantId: "tenant-1",
        portalId: "portal-1",
        sourceSubmissionId: "submission-1",
        proposal: {
          id: "proposal-1",
          portalId: "portal-1",
          widgetIds: ["venture_summary"],
          sourceSubmissionId: "submission-1",
          summary: "Updated traction and positioning ready for review.",
          inputKind: "update",
          changes: [],
          status: "proposed",
          metadata: {
            visibilityScope: "publishable_to_portal",
            requestId: "request-1",
            campaignId: "campaign-1",
          },
          createdAt: "2026-04-30T12:00:00.000Z",
          confirmedAt: null,
        },
        sourceSubmission: {
          id: "submission-1",
          portalId: "portal-1",
          actorId: "user-1",
          actorType: "founder",
          kind: "update",
          widgetId: "venture_summary",
          text: "We signed three pilots.",
          fileRef: null,
          metadata: {
            visibilityScope: "publishable_to_portal",
            requestId: "request-1",
            campaignId: "campaign-1",
          },
          createdAt: "2026-04-30T11:59:00.000Z",
        },
        projectedAt: "2026-04-30T12:01:00.000Z",
        lastReason: "founder_ai_enrichment_proposed",
        lastTriggerEventType: "founder_ai_enrichment_proposed",
      },
      {
        proposalId: "proposal-2",
        tenantId: "tenant-1",
        portalId: "portal-1",
        sourceSubmissionId: "submission-2",
        proposal: {
          id: "proposal-2",
          portalId: "portal-1",
          widgetIds: ["open_to"],
          sourceSubmissionId: "submission-2",
          summary: "Updated networking asks were applied.",
          inputKind: "update",
          changes: [],
          status: "confirmed",
          metadata: {
            visibilityScope: "publishable_to_portal",
            requestId: "request-2",
            campaignId: "campaign-2",
          },
          createdAt: "2026-04-22T12:00:00.000Z",
          confirmedAt: "2026-04-22T12:10:00.000Z",
        },
        sourceSubmission: {
          id: "submission-2",
          portalId: "portal-1",
          actorId: "user-1",
          actorType: "founder",
          kind: "update",
          widgetId: "open_to",
          text: "I now want more GTM intros.",
          fileRef: null,
          metadata: {
            visibilityScope: "publishable_to_portal",
            requestId: "request-2",
            campaignId: "campaign-2",
          },
          createdAt: "2026-04-22T11:59:00.000Z",
        },
        projectedAt: "2026-04-22T12:11:00.000Z",
        lastReason: "founder_ai_enrichment_confirmed",
        lastTriggerEventType: "founder_ai_enrichment_confirmed",
      },
    ]);

    const db = createSupabaseMock((state) => {
      if (state.table === "engagement_participants" && state.action === "select") {
        return {
          data: {
            id: "participant-1",
            user_id: "user-1",
            email: "naomi@example.com",
            role: "client_contact",
          },
          error: null,
        };
      }

      if (state.table === "engagement_events" && state.action === "select") {
        return {
          data: [
            {
              id: "request-1",
              event_type: "founder_bulk_update_requested",
              payload: {
                targetWidgetId: "venture_summary",
                campaign: {
                  id: "campaign-1",
                  subject: "Share your latest traction",
                },
              },
              created_at: "2026-04-30T10:00:00.000Z",
            },
            {
              id: "request-2",
              event_type: "founder_bulk_update_requested",
              payload: {
                targetWidgetId: "open_to",
                campaign: {
                  id: "campaign-2",
                  subject: "Refresh your networking asks",
                },
              },
              created_at: "2026-04-22T10:00:00.000Z",
            },
            {
              id: "request-3",
              event_type: "founder_context_refresh_requested",
              payload: {
                dueAt: "2999-01-15T00:00:00.000Z",
                campaign: {
                  id: "campaign-3",
                  subject: "Share fresh founder context",
                },
              },
              created_at: "2026-05-01T10:00:00.000Z",
            },
          ],
          error: null,
        };
      }

      return { data: null, error: null };
    });

    const { loadFounderPortalEditingSession } = await import("@/lib/accelerator/founder-portal-session");
    const result = await loadFounderPortalEditingSession({
      db: db as never,
      slug: "sora-health",
      user: {
        id: "user-1",
        email: "naomi@example.com",
      } as never,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) {
      throw new Error("Expected founder session");
    }

    expect(result.session.requestInbox.map((request) => ({
      id: request.id,
      status: request.status,
      title: request.title,
    }))).toEqual([
      {
        id: "request-1",
        status: "review_needed",
        title: "Share your latest traction",
      },
      {
        id: "request-3",
        status: "requested",
        title: "Share fresh founder context",
      },
      {
        id: "request-2",
        status: "done",
        title: "Refresh your networking asks",
      },
    ]);
  });

  it("surfaces portal-delivered questionnaire requests in the founder inbox and dedupes older request events", async () => {
    const dataPack = {
      ...buildBfnSamplePortalDataPack(),
      questionnaires: {
        drafts: [
          {
            requestId: "delivery-request-1",
            campaignId: "campaign-1",
            questionnaireId: "questionnaire-1",
            updatedAt: "2026-05-01T12:00:00.000Z",
            answers: {
              traction_update: "Draft traction note",
            },
          },
        ],
        responses: [],
      },
    };

    resolveAcceleratorPortalAccessBySlugMock.mockResolvedValue({
      ok: true,
      engagement: {
        id: "portal-1",
        tenant_id: "tenant-1",
      },
    });
    loadAcceleratorPortalContextMock.mockResolvedValue({
      portal: {
        id: "portal-1",
        tenant_id: "tenant-1",
        name: "Sora Health",
      },
      claimState: {
        founderClaimed: true,
        claimantUserId: "user-1",
      },
      snapshot: {
        acceleratorDataPack: dataPack,
        portfolioState: {
          provenance: {},
          latestActivity: [],
          contextSubmissions: [],
          proposals: [],
        },
      },
    });
    loadPersistedPortfolioProposalProjectionsForPortalMock.mockResolvedValue([]);

    const db = createSupabaseMock((state) => {
      if (state.table === "engagement_participants" && state.action === "select") {
        return {
          data: {
            id: "participant-1",
            user_id: "user-1",
            email: "naomi@example.com",
            role: "client_contact",
          },
          error: null,
        };
      }

      if (state.table === "engagement_events" && state.action === "select") {
        return {
          data: [
            {
              id: "legacy-request-1",
              event_type: "founder_bulk_update_requested",
              payload: {
                targetWidgetId: "venture_summary",
                campaign: {
                  id: "campaign-1",
                  subject: "Old requested title",
                },
              },
              created_at: "2026-05-01T09:00:00.000Z",
            },
            {
              id: "delivery-request-1",
              event_type: "founder_notification_delivery_sent",
              payload: {
                campaignId: "campaign-1",
                purpose: "update_request",
                channel: "portal",
                dryRun: false,
                targetWidgetId: "venture_summary",
                campaign: {
                  id: "campaign-1",
                  subject: "Share your latest traction",
                  body: "Please add the latest traction to your portal.",
                  questionnaire: {
                    id: "questionnaire-1",
                    title: "Founder questionnaire",
                    description: "Share the latest traction signal.",
                    questions: [
                      {
                        id: "traction_update",
                        label: "What changed in traction?",
                        helpText: "Short answer",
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
                },
              },
              created_at: "2026-05-01T10:00:00.000Z",
            },
            {
              id: "delivery-portal-ready",
              event_type: "founder_notification_delivery_sent",
              payload: {
                campaignId: "campaign-2",
                purpose: "portal_ready",
                channel: "email",
                dryRun: false,
                campaign: {
                  id: "campaign-2",
                  subject: "Your founder networking portal is ready",
                  body: "Open it and review your live profile.",
                },
              },
              created_at: "2026-05-02T10:00:00.000Z",
            },
            {
              id: "delivery-dry-run",
              event_type: "founder_notification_delivery_sent",
              payload: {
                campaignId: "campaign-3",
                purpose: "context_refresh",
                channel: "email",
                dryRun: true,
                campaign: {
                  id: "campaign-3",
                  subject: "Dry run request",
                },
              },
              created_at: "2026-05-03T10:00:00.000Z",
            },
            {
              id: "delivery-discord",
              event_type: "founder_notification_delivery_sent",
              payload: {
                campaignId: "campaign-4",
                purpose: "update_request",
                channel: "discord",
                dryRun: false,
                campaign: {
                  id: "campaign-4",
                  subject: "Discord request",
                },
              },
              created_at: "2026-05-04T10:00:00.000Z",
            },
          ],
          error: null,
        };
      }

      return { data: null, error: null };
    });

    const { loadFounderPortalEditingSession } = await import("@/lib/accelerator/founder-portal-session");
    const result = await loadFounderPortalEditingSession({
      db: db as never,
      slug: "sora-health",
      user: {
        id: "user-1",
        email: "naomi@example.com",
      } as never,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) {
      throw new Error("Expected founder session");
    }

    expect(result.session.requestInbox.map((request) => ({
      id: request.id,
      purpose: request.purpose,
      status: request.status,
      title: request.title,
    }))).toEqual([
      {
        id: "delivery-request-1",
        purpose: "update_request",
        status: "requested",
        title: "Share your latest traction",
      },
      {
        id: "delivery-portal-ready",
        purpose: "portal_ready",
        status: "done",
        title: "Your founder networking portal is ready",
      },
    ]);
    expect(result.session.requestInbox[0]?.questionnaireId).toBe("questionnaire-1");
    expect(result.session.requestInbox[0]?.latestQuestionnaireDraft).toEqual({
      requestId: "delivery-request-1",
      campaignId: "campaign-1",
      questionnaireId: "questionnaire-1",
      updatedAt: "2026-05-01T12:00:00.000Z",
      answers: {
        traction_update: "Draft traction note",
      },
    });
  });

  it("builds questionnaire submission log entries from founder questionnaire submit events", async () => {
    const dataPack = buildBfnSamplePortalDataPack();

    resolveAcceleratorPortalAccessBySlugMock.mockResolvedValue({
      ok: true,
      engagement: {
        id: "portal-1",
        tenant_id: "tenant-1",
      },
    });
    loadAcceleratorPortalContextMock.mockResolvedValue({
      portal: {
        id: "portal-1",
        tenant_id: "tenant-1",
        name: "Sora Health",
      },
      claimState: {
        founderClaimed: true,
        claimantUserId: "user-1",
      },
      snapshot: {
        acceleratorDataPack: dataPack,
        portfolioState: {
          provenance: {},
          latestActivity: [],
          contextSubmissions: [],
          proposals: [],
        },
      },
    });
    loadPersistedPortfolioProposalProjectionsForPortalMock.mockResolvedValue([]);

    const db = createSupabaseMock((state) => {
      if (state.table === "engagement_participants" && state.action === "select") {
        return {
          data: {
            id: "participant-1",
            user_id: "user-1",
            email: "naomi@example.com",
            role: "client_contact",
          },
          error: null,
        };
      }

      if (state.table === "engagement_events" && state.action === "select") {
        return {
          data: [
            {
              id: "delivery-request-1",
              event_type: "founder_notification_delivery_sent",
              payload: {
                campaignId: "campaign-1",
                purpose: "update_request",
                channel: "portal",
                dryRun: false,
                campaign: {
                  id: "campaign-1",
                  subject: "Share your latest traction",
                  questionnaire: {
                    id: "questionnaire-1",
                    title: "Founder questionnaire",
                    description: "Share the latest traction signal.",
                    questions: [
                      {
                        id: "traction_update",
                        label: "What changed in traction?",
                        helpText: "Short answer",
                        type: "text",
                        required: true,
                        options: [],
                        saveTarget: {
                          kind: "mapped_field",
                          draftKey: "startupOneLiner",
                        },
                      },
                      {
                        id: "asks",
                        label: "Who do you want to meet?",
                        helpText: null,
                        type: "multi_select",
                        required: false,
                        options: [
                          { id: "investors", label: "Investors" },
                          { id: "customers", label: "Customers" },
                        ],
                        saveTarget: {
                          kind: "custom_questionnaire_field",
                          fieldKey: "asks",
                        },
                      },
                    ],
                  },
                },
              },
              created_at: "2026-05-01T10:00:00.000Z",
            },
            {
              id: "questionnaire-submit-1",
              event_type: "founder_questionnaire_submitted",
              payload: {
                responseId: "response-1",
                requestId: "delivery-request-1",
                campaignId: "campaign-1",
                questionnaireId: "questionnaire-1",
                questionnaireTitle: "Founder questionnaire",
                requestTitle: "Share your latest traction",
                answerSnapshots: [
                  {
                    questionId: "traction_update",
                    questionLabel: "Traction snapshot",
                    answerLabel: "Three new pilots.",
                  },
                  {
                    questionId: "asks",
                    questionLabel: "Meeting asks",
                    answerLabel: "Customers",
                  },
                ],
                answers: {
                  traction_update: "We signed three paid pilots.",
                  asks: ["customers"],
                },
              },
              created_at: "2026-05-02T14:22:00.000Z",
            },
          ],
          error: null,
        };
      }

      return { data: null, error: null };
    });

    const { loadFounderPortalEditingSession } = await import("@/lib/accelerator/founder-portal-session");
    const result = await loadFounderPortalEditingSession({
      db: db as never,
      slug: "sora-health",
      user: {
        id: "user-1",
        email: "naomi@example.com",
      } as never,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) {
      throw new Error("Expected founder session");
    }

    expect(result.session.questionnaireSubmissionLog).toEqual([
      {
        id: "response-1",
        eventId: "questionnaire-submit-1",
        requestId: "delivery-request-1",
        campaignId: "campaign-1",
        questionnaireId: "questionnaire-1",
        requestTitle: "Share your latest traction",
        questionnaireTitle: "Founder questionnaire",
        submittedAt: "2026-05-02T14:22:00.000Z",
        submittedByLabel: "Naomi Clarke",
        answers: [
          {
            questionId: "traction_update",
            questionLabel: "Traction snapshot",
            answerLabel: "Three new pilots.",
          },
          {
            questionId: "asks",
            questionLabel: "Meeting asks",
            answerLabel: "Customers",
          },
        ],
        isCurrentQuarter: expect.any(Boolean),
      },
    ]);
  });

  it("builds a founder-visible change timeline with AI proposal and source evidence details", async () => {
    const dataPack = buildBfnSamplePortalDataPack();

    resolveAcceleratorPortalAccessBySlugMock.mockResolvedValue({
      ok: true,
      engagement: {
        id: "portal-1",
        tenant_id: "tenant-1",
      },
    });
    loadAcceleratorPortalContextMock.mockResolvedValue({
      portal: {
        id: "portal-1",
        tenant_id: "tenant-1",
        name: "Sora Health",
      },
      claimState: {
        founderClaimed: true,
        claimantUserId: "user-1",
      },
      snapshot: {
        acceleratorDataPack: dataPack,
        portfolioState: {
          provenance: {},
          latestActivity: [],
          contextSubmissions: [],
          proposals: [],
        },
      },
    });
    loadPersistedPortfolioProposalProjectionsForPortalMock.mockResolvedValue([
      {
        proposalId: "proposal-1",
        tenantId: "tenant-1",
        portalId: "portal-1",
        sourceSubmissionId: "submission-1",
        proposal: {
          id: "proposal-1",
          portalId: "portal-1",
          widgetIds: ["venture_summary"],
          sourceSubmissionId: "submission-1",
          summary: "Venture summary proposal ready for review.",
          inputKind: "document",
          changes: [],
          status: "proposed",
          metadata: {
            visibilityScope: "publishable_to_portal",
            evidence: {
              label: "Document evidence",
              title: "Sora Health Seed Deck",
              excerpt: "Slide 4 reframed the traction story around provider demand.",
              fileRef: "https://example.com/sora-seed-deck.pdf",
              extracted: true,
              documentClassificationLabel: "Pitch deck",
            },
          },
          createdAt: "2026-05-02T12:00:00.000Z",
          confirmedAt: null,
        },
        sourceSubmission: {
          id: "submission-1",
          portalId: "portal-1",
          actorId: "user-1",
          actorType: "founder",
          kind: "document",
          widgetId: "venture_summary",
          text: "Use the new traction story from the deck.",
          fileRef: "https://example.com/sora-seed-deck.pdf",
          metadata: {
            visibilityScope: "publishable_to_portal",
            fileName: "sora-seed-deck.pdf",
            documentClassificationLabel: "Pitch deck",
          },
          createdAt: "2026-05-02T11:58:00.000Z",
        },
        projectedAt: "2026-05-02T12:01:00.000Z",
        lastReason: "founder_ai_enrichment_proposed",
        lastTriggerEventType: "founder_ai_enrichment_proposed",
      },
    ]);

    const db = createSupabaseMock((state) => {
      if (state.table === "engagement_participants" && state.action === "select") {
        return {
          data: {
            id: "participant-1",
            user_id: "user-1",
            email: "naomi@example.com",
            role: "client_contact",
          },
          error: null,
        };
      }

      if (state.table === "engagement_events" && state.action === "select") {
        return {
          data: [
            {
              id: "event-proposed",
              event_type: "founder_ai_enrichment_proposed",
              payload: {
                proposalId: "proposal-1",
                sourceSubmissionId: "submission-1",
              },
              created_at: "2026-05-02T12:00:00.000Z",
            },
            {
              id: "event-submitted",
              event_type: "founder_context_submitted",
              payload: {
                submissionId: "submission-1",
              },
              created_at: "2026-05-02T11:58:00.000Z",
            },
          ],
          error: null,
        };
      }

      return { data: null, error: null };
    });

    const { loadFounderPortalEditingSession } = await import("@/lib/accelerator/founder-portal-session");
    const result = await loadFounderPortalEditingSession({
      db: db as never,
      slug: "sora-health",
      user: {
        id: "user-1",
        email: "naomi@example.com",
      } as never,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) {
      throw new Error("Expected founder session");
    }

    expect(result.session.changeTimeline.map((item) => ({
      status: item.status,
      actorLabel: item.actorLabel,
      title: item.title,
      evidenceTitle: item.evidenceTitle,
      documentClassificationLabel: item.documentClassificationLabel,
    }))).toEqual([
      {
        status: "proposed",
        actorLabel: "Pathwai AI",
        title: "Pathwai AI proposed a change to Venture summary",
        evidenceTitle: "Sora Health Seed Deck",
        documentClassificationLabel: "Pitch deck",
      },
      {
        status: "submitted",
        actorLabel: "You",
        title: "You shared a document",
        evidenceTitle: "sora-seed-deck.pdf",
        documentClassificationLabel: "Pitch deck",
      },
    ]);
  });

  it("labels self-asserted queued updates as founder review items instead of AI proposals", async () => {
    const dataPack = buildBfnSamplePortalDataPack();

    resolveAcceleratorPortalAccessBySlugMock.mockResolvedValue({
      ok: true,
      engagement: {
        id: "portal-1",
        tenant_id: "tenant-1",
      },
    });
    loadAcceleratorPortalContextMock.mockResolvedValue({
      portal: {
        id: "portal-1",
        tenant_id: "tenant-1",
        name: "Sora Health",
      },
      claimState: {
        founderClaimed: true,
        claimantUserId: "user-1",
      },
      snapshot: {
        acceleratorDataPack: {
          ...dataPack,
          founder: {
            ...dataPack.founder,
            email: "naomi@example.com",
          },
        },
        portfolioState: {
          provenance: {},
          latestActivity: [],
          contextSubmissions: [],
          proposals: [],
          matchFeedback: [],
          documentProcessing: {},
        },
      },
    });
    loadPersistedPortfolioProposalProjectionsForPortalMock.mockResolvedValue([
      {
        proposalId: "proposal-1",
        tenantId: "tenant-1",
        portalId: "portal-1",
        sourceSubmissionId: "submission-1",
        proposal: {
          id: "proposal-1",
          portalId: "portal-1",
          widgetIds: ["venture_summary"],
          sourceSubmissionId: "submission-1",
          summary: "Founder update submitted for review.",
          inputKind: "update",
          changes: [{
            draftKey: "startupOneLiner",
            canonicalPath: "venture.oneLiner",
            widgetId: "venture_summary",
            previousValue: "Period care for Black and Brown women.",
            proposedValue: "Better one-liner for review.",
          }],
          status: "proposed",
          metadata: {
            source: "founder_portal_update",
            sourceTrustTier: "self_asserted_unverified",
            sourceLabel: "Founder edit",
          },
          createdAt: "2026-05-03T12:00:00.000Z",
          confirmedAt: null,
        },
        sourceSubmission: {
          id: "submission-1",
          portalId: "portal-1",
          actorId: "user-1",
          actorType: "founder",
          kind: "update",
          widgetId: "venture_summary",
          text: "Please update the one-liner to the version we just drafted.",
          fileRef: null,
          metadata: {},
          createdAt: "2026-05-03T11:58:00.000Z",
        },
        projectedAt: "2026-05-03T12:01:00.000Z",
        lastReason: "founder_ai_enrichment_proposed",
        lastTriggerEventType: "founder_ai_enrichment_proposed",
      },
    ]);

    const db = createSupabaseMock((state) => {
      if (state.table === "engagement_participants" && state.action === "select") {
        return {
          data: {
            id: "participant-1",
            user_id: "user-1",
            email: "naomi@example.com",
            role: "client_contact",
          },
          error: null,
        };
      }

      if (state.table === "engagement_events" && state.action === "select") {
        return {
          data: [
            {
              id: "event-proposed",
              event_type: "founder_ai_enrichment_proposed",
              payload: {
                proposalId: "proposal-1",
              },
              created_at: "2026-05-03T12:00:00.000Z",
            },
          ],
          error: null,
        };
      }

      return { data: null, error: null };
    });

    const { loadFounderPortalEditingSession } = await import("@/lib/accelerator/founder-portal-session");
    const result = await loadFounderPortalEditingSession({
      db: db as never,
      slug: "sora-health",
      user: {
        id: "user-1",
        email: "naomi@example.com",
      } as never,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) {
      throw new Error("Expected founder session");
    }

    expect(result.session.changeTimeline[0]).toMatchObject({
      status: "proposed",
      actorLabel: "You",
      title: "Your update to Venture summary is awaiting review",
    });
  }, 20000);

  it("allows accelerator admins to edit founder profiles across the tenant", async () => {
    const dataPack = buildBfnSamplePortalDataPack();

    resolveAcceleratorPortalAccessBySlugMock.mockResolvedValue({
      ok: true,
      accessMode: "tenant_member",
      tenantRole: "admin",
      participant: null,
      engagement: {
        id: "portal-1",
        tenant_id: "tenant-1",
      },
    });
    loadAcceleratorPortalContextMock.mockResolvedValue({
      portal: {
        id: "portal-1",
        tenant_id: "tenant-1",
        name: "Sora Health",
      },
      claimState: {
        founderClaimed: true,
        claimantUserId: "founder-user-1",
      },
      snapshot: {
        acceleratorDataPack: dataPack,
        portfolioState: {
          provenance: {},
          latestActivity: [],
          contextSubmissions: [],
          proposals: [],
        },
      },
    });
    loadPersistedPortfolioProposalProjectionsForPortalMock.mockResolvedValue([]);

    const db = createSupabaseMock(() => ({ data: null, error: null }));

    const { loadFounderPortalEditingSession } = await import("@/lib/accelerator/founder-portal-session");
    const result = await loadFounderPortalEditingSession({
      db: db as never,
      slug: "sora-health",
      user: {
        id: "admin-user-1",
        email: "ofbabaniji@gmail.com",
      } as never,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) {
      throw new Error("Expected founder session");
    }

    expect(result.session.canEdit).toBe(true);
    expect(result.session.reason).toBeNull();
    expect(result.session.profile).not.toBeNull();
    expect(result.session.savedToAccount).toBe(false);
    expect(result.session.emailMatchesFounder).toBe(false);
  });

  it("keeps edit mode for signed-in tenant admins who open a shared portal link", async () => {
    const dataPack = buildBfnSamplePortalDataPack();

    resolveAcceleratorPortalAccessBySlugMock.mockResolvedValue({
      ok: true,
      accessMode: "token",
      tenantRole: null,
      participant: null,
      engagement: {
        id: "portal-1",
        tenant_id: "tenant-1",
      },
    });
    loadAcceleratorPortalContextMock.mockResolvedValue({
      portal: {
        id: "portal-1",
        tenant_id: "tenant-1",
        name: "Sora Health",
      },
      claimState: {
        founderClaimed: true,
        claimantUserId: "founder-user-1",
      },
      snapshot: {
        acceleratorDataPack: dataPack,
        portfolioState: {
          provenance: {},
          latestActivity: [],
          contextSubmissions: [],
          proposals: [],
        },
      },
    });
    loadPersistedPortfolioProposalProjectionsForPortalMock.mockResolvedValue([]);

    const db = createSupabaseMock((state) => {
      if (state.table === "tenants" && state.action === "select") {
        return {
          data: {
            owner_user_id: "owner-user-1",
            status: "active",
          },
          error: null,
        };
      }

      if (state.table === "tenant_members" && state.action === "select") {
        return {
          data: {
            role: "admin",
          },
          error: null,
        };
      }

      return { data: null, error: null };
    });

    const { loadFounderPortalEditingSession } = await import("@/lib/accelerator/founder-portal-session");
    const result = await loadFounderPortalEditingSession({
      db: db as never,
      slug: "sora-health",
      user: {
        id: "admin-user-1",
        email: "admin@example.com",
      } as never,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) {
      throw new Error("Expected founder session");
    }

    expect(result.session.canEdit).toBe(true);
    expect(result.session.reason).toBeNull();
    expect(result.session.profile).not.toBeNull();
    expect(result.session.savedToAccount).toBe(false);
    expect(result.session.emailMatchesFounder).toBe(false);
  });

  it("keeps edit mode for signed-in platform admins who open a shared portal link", async () => {
    const dataPack = buildBfnSamplePortalDataPack();

    resolveAcceleratorPortalAccessBySlugMock.mockResolvedValue({
      ok: true,
      accessMode: "token",
      tenantRole: null,
      participant: null,
      engagement: {
        id: "portal-1",
        tenant_id: "tenant-1",
      },
    });
    loadAcceleratorPortalContextMock.mockResolvedValue({
      portal: {
        id: "portal-1",
        tenant_id: "tenant-1",
        name: "Sora Health",
      },
      claimState: {
        founderClaimed: true,
        claimantUserId: "founder-user-1",
      },
      snapshot: {
        acceleratorDataPack: dataPack,
        portfolioState: {
          provenance: {},
          latestActivity: [],
          contextSubmissions: [],
          proposals: [],
        },
      },
    });
    loadPersistedPortfolioProposalProjectionsForPortalMock.mockResolvedValue([]);

    const db = createSupabaseMock((state) => {
      if (state.table === "tenants" && state.action === "select") {
        return {
          data: {
            owner_user_id: "owner-user-1",
            status: "active",
          },
          error: null,
        };
      }

      if (state.table === "platform_admins" && state.action === "select") {
        return {
          data: {
            user_id: "platform-admin-1",
          },
          error: null,
        };
      }

      return { data: null, error: null };
    });

    const { loadFounderPortalEditingSession } = await import("@/lib/accelerator/founder-portal-session");
    const result = await loadFounderPortalEditingSession({
      db: db as never,
      slug: "sora-health",
      user: {
        id: "platform-admin-1",
        email: "ops@coarray.com",
      } as never,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) {
      throw new Error("Expected founder session");
    }

    expect(result.session.canEdit).toBe(true);
    expect(result.session.reason).toBeNull();
    expect(result.session.profile).not.toBeNull();
    expect(result.session.savedToAccount).toBe(false);
    expect(result.session.emailMatchesFounder).toBe(false);
  });

  it("keeps authenticated cross-portal founder viewing locked in read-only mode", async () => {
    const dataPack = buildBfnSamplePortalDataPack();

    resolveAcceleratorPortalAccessBySlugMock.mockResolvedValue({
      ok: true,
      accessMode: "cross_portal_founder_readonly",
      tenantRole: null,
      participant: null,
      engagement: {
        id: "portal-1",
        tenant_id: "tenant-1",
      },
    });
    loadAcceleratorPortalContextMock.mockResolvedValue({
      portal: {
        id: "portal-1",
        tenant_id: "tenant-1",
        name: "Atlas Health",
      },
      claimState: {
        founderClaimed: true,
        claimantUserId: "other-founder-user",
      },
      snapshot: {
        acceleratorDataPack: {
          ...dataPack,
          founder: {
            ...dataPack.founder,
            email: "atlas@example.com",
          },
        },
        portfolioState: {
          provenance: {},
          latestActivity: [],
          contextSubmissions: [],
          proposals: [],
        },
      },
    });
    loadPersistedPortfolioProposalProjectionsForPortalMock.mockResolvedValue([]);

    const db = createSupabaseMock(() => ({ data: null, error: null }));

    const { loadFounderPortalEditingSession } = await import("@/lib/accelerator/founder-portal-session");
    const result = await loadFounderPortalEditingSession({
      db: db as never,
      slug: "atlas-health",
      user: {
        id: "founder-user-1",
        email: "naomi@example.com",
      } as never,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) {
      throw new Error("Expected founder session");
    }

    expect(result.session.canEdit).toBe(false);
    expect(result.session.profile).toBeNull();
  }, 10000);

  it("passes wrong-family access failures through to founder-facing mutations", async () => {
    resolveAcceleratorPortalAccessBySlugMock.mockResolvedValue({
      ok: false,
      status: 409,
      error: "This endpoint only serves accelerator portals.",
      code: "wrong_runtime_family",
      runtimeFamily: "immigration",
      canonicalPagePath: "/i/portal/maple",
      canonicalApiPath: "/api/i/portal/maple",
    });

    const { loadFounderPortalEditingSession } = await import("@/lib/accelerator/founder-portal-session");
    const result = await loadFounderPortalEditingSession({
      db: createSupabaseMock(() => ({ data: null, error: null })) as never,
      slug: "maple",
      user: null,
    });

    expect(result).toEqual({
      ok: false,
      status: 409,
      error: "This endpoint only serves accelerator portals.",
      code: "wrong_runtime_family",
      runtimeFamily: "immigration",
      canonicalPagePath: "/i/portal/maple",
      canonicalApiPath: "/api/i/portal/maple",
    });
  });
});
