import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const {
  getDemoAdminClientMock,
  createClientMock,
  loadFounderPortalEditingSessionMock,
  dispatchFounderContextSubmissionMock,
  generateFounderContextualizationProposalMock,
  buildFounderContextualizationProposalMetadataMock,
  buildPortfolioEnrichmentProposalMock,
  loadTenantRolloutEvaluationMock,
  resolveStoredAcceleratorDocumentContextSourceMock,
  resolvePortfolioContextSourceMock,
} = vi.hoisted(() => ({
  getDemoAdminClientMock: vi.fn(),
  createClientMock: vi.fn(),
  loadFounderPortalEditingSessionMock: vi.fn(),
  dispatchFounderContextSubmissionMock: vi.fn(),
  generateFounderContextualizationProposalMock: vi.fn(),
  buildFounderContextualizationProposalMetadataMock: vi.fn((args) => ({
    widgetId: args.widgetId ?? null,
    submissionKind: args.submission.kind,
    visibilityScope: args.submission.metadata?.visibilityScope ?? "publishable_to_portal",
    evidence: null,
  })),
  buildPortfolioEnrichmentProposalMock: vi.fn((args) => ({
    id: "proposal-private-1",
    portalId: args.portalId,
    widgetIds: args.submission.widgetId ? [args.submission.widgetId] : [],
    sourceSubmissionId: args.submission.id,
    summary: "Context saved for Pathwai.",
    inputKind: args.submission.kind,
    activitySummary: null,
    changes: [],
    status: "proposed",
    provider: null,
    model: null,
    metadata: args.metadata ?? {},
    createdAt: "2026-04-30T12:00:00.000Z",
    confirmedAt: null,
  })),
  loadTenantRolloutEvaluationMock: vi.fn(),
  resolveStoredAcceleratorDocumentContextSourceMock: vi.fn(),
  resolvePortfolioContextSourceMock: vi.fn(),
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
  buildPortfolioContextSubmission: vi.fn((args) => ({
    id: "submission-1",
    portalId: args.portalId,
    actorId: args.actorId,
    actorType: args.actorType,
    kind: args.kind,
    widgetId: args.widgetId ?? null,
    text: args.text ?? null,
    fileRef: args.fileRef ?? null,
    metadata: args.metadata ?? {},
    createdAt: "2026-04-30T12:00:00.000Z",
  })),
  buildPortfolioEnrichmentProposal: buildPortfolioEnrichmentProposalMock,
  dispatchFounderContextSubmission: dispatchFounderContextSubmissionMock,
  isAiEnrichmentWidgetId: (value: unknown) => value === "founder_snapshot" || value === "venture_summary" || value === "open_to",
  readPortfolioContextVisibilityScope: (value: unknown) => (
    value === "private_to_pathwai" || value === "ai_only" || value === "publishable_to_portal"
      ? value
      : "publishable_to_portal"
  ),
}));

vi.mock("@/lib/accelerator/portfolio/contextualization", () => ({
  buildPortfolioContextSubmission: vi.fn((args) => ({
    id: "submission-1",
    portalId: args.portalId,
    actorId: args.actorId,
    actorType: args.actorType,
    kind: args.kind,
    widgetId: args.widgetId ?? null,
    text: args.text ?? null,
    fileRef: args.fileRef ?? null,
    metadata: args.metadata ?? {},
    createdAt: "2026-04-30T12:00:00.000Z",
  })),
  buildPortfolioEnrichmentProposal: buildPortfolioEnrichmentProposalMock,
  isAiEnrichmentWidgetId: (value: unknown) => value === "founder_snapshot" || value === "venture_summary" || value === "open_to",
}));

vi.mock("@/lib/accelerator/portfolio/dispatch-founder-context-submission", () => ({
  dispatchFounderContextSubmission: dispatchFounderContextSubmissionMock,
}));

vi.mock("@/lib/accelerator/founder-ai-note", () => ({
  buildFounderContextualizationProposalMetadata: buildFounderContextualizationProposalMetadataMock,
  generateFounderContextualizationProposal: generateFounderContextualizationProposalMock,
}));

vi.mock("@/lib/accelerator/rollout-experiments", () => ({
  loadTenantRolloutEvaluation: loadTenantRolloutEvaluationMock,
}));

vi.mock("@/lib/accelerator/portfolio/resolve-context-source", () => ({
  resolvePortfolioContextSource: resolvePortfolioContextSourceMock,
}));

vi.mock("@/lib/accelerator/document-context", () => ({
  resolveStoredAcceleratorDocumentContextSource: resolveStoredAcceleratorDocumentContextSourceMock,
}));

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

describe("founder AI note route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    delete process.env.ACCELERATOR_ENABLE_STORED_GATED_PROVENANCE;
    resolveStoredAcceleratorDocumentContextSourceMock.mockResolvedValue(null);
    resolvePortfolioContextSourceMock.mockResolvedValue(null);
    loadTenantRolloutEvaluationMock.mockResolvedValue({
      tenantId: "tenant-1",
      rolloutState: "enabled",
      features: {
        founder_context_agent: {
          enabled: true,
          source: "default",
          reason: "Enabled for founder contextualization tests.",
        },
      },
      experimentControls: [],
      updatedAt: null,
    });
  });

  afterEach(() => {
    delete process.env.ACCELERATOR_ENABLE_STORED_GATED_PROVENANCE;
  });

  it("creates a reviewable AI proposal instead of mutating founder-visible truth directly", async () => {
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
    generateFounderContextualizationProposalMock.mockResolvedValue({
      completion: {
        provider: "openai",
        model: "gpt-4o-mini",
      },
      proposal: {
        id: "proposal-1",
        portalId: "portal-1",
        widgetIds: ["founder_snapshot", "venture_summary"],
        sourceSubmissionId: "submission-1",
        summary: "2 widget updates are ready for review.",
        inputKind: "text",
        activitySummary: null,
        changes: [
          {
            draftKey: "strengths",
            canonicalPath: "snapshot.strengths",
            widgetId: "founder_snapshot",
            previousValue: "Community building",
            proposedValue: "Community building\nNarrative design",
          },
          {
            draftKey: "startupBusinessModel",
            canonicalPath: "venture.businessModel",
            widgetId: "venture_summary",
            previousValue: "Subscription",
            proposedValue: "Subscription plus community retention",
          },
        ],
        status: "proposed",
        provider: "openai",
        model: "gpt-4o-mini",
        metadata: {
          widgetId: "founder_snapshot",
          submissionKind: "text",
        },
        createdAt: "2026-04-30T12:00:00.000Z",
        confirmedAt: null,
      },
      updates: {
        strengths: "Community building\nNarrative design",
        startupBusinessModel: "Subscription plus community retention",
      },
    });
    dispatchFounderContextSubmissionMock.mockResolvedValue({
      submission: {
        id: "submission-1",
        portalId: "portal-1",
        actorId: "user-1",
        actorType: "founder",
        kind: "text",
        widgetId: "founder_snapshot",
        text: "We refined the investor narrative and have stronger brand storytelling proof points now.",
        fileRef: null,
        metadata: {},
        createdAt: "2026-04-30T12:00:00.000Z",
      },
      proposal: {
        id: "proposal-1",
        portalId: "portal-1",
        widgetIds: ["founder_snapshot", "venture_summary"],
        sourceSubmissionId: "submission-1",
        summary: "2 widget updates are ready for review.",
        inputKind: "text",
        activitySummary: null,
        changes: [
          {
            draftKey: "strengths",
            canonicalPath: "snapshot.strengths",
            widgetId: "founder_snapshot",
            previousValue: "Community building",
            proposedValue: "Community building\nNarrative design",
          },
        ],
        status: "proposed",
        provider: "openai",
        model: "gpt-4o-mini",
        metadata: {},
        createdAt: "2026-04-30T12:00:00.000Z",
        confirmedAt: null,
      },
      portalState: {
        vertical: "accelerator",
      },
      updatedAt: "2026-04-30T12:00:00.000Z",
      submissionEventId: "evt-context-1",
      proposalEventId: "evt-proposal-1",
    });

    const { POST } = await import("@/app/api/t/portal/[slug]/founder-profile/ai-note/route");
    const response = await POST(new NextRequest("http://localhost/api/t/portal/sora-health/founder-profile/ai-note", {
      method: "POST",
      body: JSON.stringify({
        token: "share-1",
        widgetId: "founder_snapshot",
        note: "We refined the investor narrative and have stronger brand storytelling proof points now.",
      }),
    }), { params: Promise.resolve({ slug: "sora-health" }) });
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(generateFounderContextualizationProposalMock).toHaveBeenCalledWith(expect.objectContaining({
      widgetId: "founder_snapshot",
      founderName: "Naomi Clarke",
      startupName: "Sora Health",
      submission: expect.objectContaining({
        kind: "text",
        text: "We refined the investor narrative and have stronger brand storytelling proof points now.",
      }),
    }));
    expect(dispatchFounderContextSubmissionMock).toHaveBeenCalledWith(expect.objectContaining({
      actorId: "user-1",
    }));
    expect(json.submission).toMatchObject({
      id: "submission-1",
      kind: "text",
    });
    expect(json.proposal).toMatchObject({
      id: "proposal-1",
      status: "proposed",
    });
    expect(json.proposedFields).toEqual(["strengths"]);
  }, 15000);

  it("classifies document submissions before they reach the founder contextualization model", async () => {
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
    resolvePortfolioContextSourceMock.mockResolvedValue({
      fileRef: "https://example.com/may-traction-report.pdf",
      kind: "pdf",
      contentType: "application/pdf",
      title: "May traction report",
      extractedText: "Monthly growth report\nMRR grew to $18,000\nUser retention improved to 68%\nPipeline reached 24 clinics",
    });
    generateFounderContextualizationProposalMock.mockResolvedValue({
      completion: {
        provider: "openai",
        model: "gpt-4o-mini",
      },
      proposal: {
        id: "proposal-2",
        portalId: "portal-1",
        widgetIds: ["venture_summary"],
        sourceSubmissionId: "submission-1",
        summary: "Venture summary proposal ready for review.",
        inputKind: "document",
        activitySummary: null,
        changes: [],
        status: "proposed",
        provider: "openai",
        model: "gpt-4o-mini",
        metadata: {
          widgetId: "venture_summary",
          submissionKind: "document",
        },
        createdAt: "2026-04-30T12:00:00.000Z",
        confirmedAt: null,
      },
      updates: {},
    });
    dispatchFounderContextSubmissionMock.mockResolvedValue({
      submission: {
        id: "submission-1",
        portalId: "portal-1",
        actorId: "user-1",
        actorType: "founder",
        kind: "document",
        widgetId: "venture_summary",
        text: "Use the latest traction signal in the live venture summary.",
        fileRef: "https://example.com/may-traction-report.pdf",
        metadata: {},
        createdAt: "2026-04-30T12:00:00.000Z",
      },
      proposal: {
        id: "proposal-2",
        changes: [],
      },
    });

    const { POST } = await import("@/app/api/t/portal/[slug]/founder-profile/ai-note/route");
    const response = await POST(new NextRequest("http://localhost/api/t/portal/sora-health/founder-profile/ai-note", {
      method: "POST",
      body: JSON.stringify({
        kind: "document",
        widgetId: "venture_summary",
        text: "Use the latest traction signal in the live venture summary.",
        fileRef: "https://example.com/may-traction-report.pdf",
        metadata: {
          fileName: "may-traction-report.pdf",
          contentType: "application/pdf",
        },
      }),
      headers: {
        "content-type": "application/json",
      },
    }), {
      params: Promise.resolve({ slug: "sora-health" }),
    });

    expect(response.status).toBe(200);
    expect(generateFounderContextualizationProposalMock).toHaveBeenCalledWith(expect.objectContaining({
      submission: expect.objectContaining({
        kind: "document",
        metadata: expect.objectContaining({
          documentClassification: "traction_report",
          documentClassificationLabel: "Traction report",
          resolvedContext: expect.objectContaining({
            kind: "pdf",
            extracted: true,
          }),
        }),
      }),
      resolvedContext: expect.objectContaining({
        title: "May traction report",
      }),
    }));
  });

  it("prefers stored document context before attempting a live document refetch", async () => {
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
    resolveStoredAcceleratorDocumentContextSourceMock.mockResolvedValue({
      fileRef: "https://example.com/may-traction-report.pdf",
      kind: "pdf",
      contentType: "application/pdf",
      title: "Stored traction report",
      extractedText: "Stored traction context\nARR reached $220k\nRetention held at 68%",
    });
    generateFounderContextualizationProposalMock.mockResolvedValue({
      completion: {
        provider: "openai",
        model: "gpt-4o-mini",
      },
      proposal: {
        id: "proposal-stored-1",
        portalId: "portal-1",
        widgetIds: ["venture_summary"],
        sourceSubmissionId: "submission-1",
        summary: "Venture summary proposal ready for review.",
        inputKind: "document",
        activitySummary: null,
        changes: [],
        status: "proposed",
        provider: "openai",
        model: "gpt-4o-mini",
        metadata: {
          widgetId: "venture_summary",
          submissionKind: "document",
        },
        createdAt: "2026-04-30T12:00:00.000Z",
        confirmedAt: null,
      },
      updates: {},
    });
    dispatchFounderContextSubmissionMock.mockResolvedValue({
      submission: {
        id: "submission-1",
        portalId: "portal-1",
        actorId: "user-1",
        actorType: "founder",
        kind: "document",
        widgetId: "venture_summary",
        text: "Use the saved traction file for the venture summary.",
        fileRef: "https://example.com/may-traction-report.pdf",
        metadata: {},
        createdAt: "2026-04-30T12:00:00.000Z",
      },
      proposal: {
        id: "proposal-stored-1",
        changes: [],
      },
    });

    const { POST } = await import("@/app/api/t/portal/[slug]/founder-profile/ai-note/route");
    const response = await POST(new NextRequest("http://localhost/api/t/portal/sora-health/founder-profile/ai-note", {
      method: "POST",
      body: JSON.stringify({
        kind: "document",
        widgetId: "venture_summary",
        text: "Use the saved traction file for the venture summary.",
        fileRef: "https://example.com/may-traction-report.pdf",
        metadata: {
          fileName: "may-traction-report.pdf",
          contentType: "application/pdf",
        },
      }),
      headers: {
        "content-type": "application/json",
      },
    }), {
      params: Promise.resolve({ slug: "sora-health" }),
    });

    expect(response.status).toBe(200);
    expect(resolveStoredAcceleratorDocumentContextSourceMock).toHaveBeenCalledWith({
      db,
      portalId: "portal-1",
      fileRef: "https://example.com/may-traction-report.pdf",
    });
    expect(resolvePortfolioContextSourceMock).not.toHaveBeenCalled();
    expect(generateFounderContextualizationProposalMock).toHaveBeenCalledWith(expect.objectContaining({
      resolvedContext: expect.objectContaining({
        title: "Stored traction report",
        extractedText: expect.stringContaining("Stored traction context"),
      }),
    }));
  });

  it("supports update submissions without forcing them through the legacy note field name", async () => {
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
    generateFounderContextualizationProposalMock.mockResolvedValue({
      completion: {
        provider: "openai",
        model: "gpt-4o-mini",
      },
      proposal: {
        id: "proposal-update-1",
        portalId: "portal-1",
        widgetIds: ["venture_summary"],
        sourceSubmissionId: "submission-1",
        summary: "Venture summary proposal ready for review.",
        inputKind: "update",
        activitySummary: "Founder shared update: Closed two pilot customers.",
        changes: [],
        status: "proposed",
        provider: "openai",
        model: "gpt-4o-mini",
        metadata: {},
        createdAt: "2026-04-30T12:00:00.000Z",
        confirmedAt: null,
      },
      updates: {},
    });
    dispatchFounderContextSubmissionMock.mockResolvedValue({
      submission: {
        id: "submission-1",
        portalId: "portal-1",
        actorId: "user-1",
        actorType: "founder",
        kind: "update",
        widgetId: "venture_summary",
        text: "Closed two pilot customers and refined pricing.",
        fileRef: null,
        metadata: {},
        createdAt: "2026-04-30T12:00:00.000Z",
      },
      proposal: {
        id: "proposal-update-1",
        portalId: "portal-1",
        widgetIds: ["venture_summary"],
        sourceSubmissionId: "submission-1",
        summary: "Venture summary proposal ready for review.",
        inputKind: "update",
        activitySummary: "Founder shared update: Closed two pilot customers.",
        changes: [],
        status: "proposed",
        provider: "openai",
        model: "gpt-4o-mini",
        metadata: {},
        createdAt: "2026-04-30T12:00:00.000Z",
        confirmedAt: null,
      },
      portalState: { vertical: "accelerator" },
      updatedAt: "2026-04-30T12:00:00.000Z",
      submissionEventId: "evt-context-2",
      proposalEventId: "evt-proposal-2",
    });

    const { POST } = await import("@/app/api/t/portal/[slug]/founder-profile/ai-note/route");
    const response = await POST(new NextRequest("http://localhost/api/t/portal/sora-health/founder-profile/ai-note", {
      method: "POST",
      body: JSON.stringify({
        token: "share-1",
        widgetId: "venture_summary",
        kind: "update",
        text: "Closed two pilot customers and refined pricing.",
      }),
    }), { params: Promise.resolve({ slug: "sora-health" }) });

    expect(response.status).toBe(200);
    expect(generateFounderContextualizationProposalMock).toHaveBeenCalledWith(expect.objectContaining({
      submission: expect.objectContaining({
        kind: "update",
        text: "Closed two pilot customers and refined pricing.",
      }),
    }));
  });

  it("lets founders save context for AI-only use without surfacing a publishable proposal", async () => {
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
    generateFounderContextualizationProposalMock.mockResolvedValue({
      completion: {
        provider: "openai",
        model: "gpt-4o-mini",
      },
      proposal: {
        id: "proposal-ai-only-1",
        portalId: "portal-1",
        widgetIds: [],
        sourceSubmissionId: "submission-1",
        summary: "Saved for AI context only.",
        inputKind: "context",
        activitySummary: null,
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
      updates: {},
    });
    dispatchFounderContextSubmissionMock.mockImplementation(async (args) => ({
      submission: args.submission,
      proposal: args.proposal,
      portalState: {
        vertical: "accelerator",
      },
      updatedAt: "2026-04-30T12:00:00.000Z",
      submissionEventId: "evt-context-3",
      proposalEventId: "evt-proposal-3",
    }));

    const { POST } = await import("@/app/api/t/portal/[slug]/founder-profile/ai-note/route");
    const response = await POST(new NextRequest("http://localhost/api/t/portal/sora-health/founder-profile/ai-note", {
      method: "POST",
      body: JSON.stringify({
        token: "share-1",
        kind: "context",
        visibilityScope: "ai_only",
        text: "Use this background detail for matching, not for my published profile.",
      }),
    }), { params: Promise.resolve({ slug: "sora-health" }) });
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(generateFounderContextualizationProposalMock).toHaveBeenCalledWith(expect.objectContaining({
      submission: expect.objectContaining({
        kind: "context",
        text: "Use this background detail for matching, not for my published profile.",
        metadata: expect.objectContaining({
          visibilityScope: "ai_only",
        }),
      }),
    }));
    expect(json.proposal).toMatchObject({
      id: "proposal-ai-only-1",
      metadata: {
        visibilityScope: "ai_only",
      },
    });
  });

  it("stores private Pathwai context without invoking AI generation", async () => {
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
    dispatchFounderContextSubmissionMock.mockImplementation(async (args) => ({
      submission: args.submission,
      proposal: args.proposal,
      portalState: {
        vertical: "accelerator",
      },
      updatedAt: "2026-04-30T12:00:00.000Z",
      submissionEventId: "evt-context-4",
      proposalEventId: "evt-proposal-4",
    }));

    const { POST } = await import("@/app/api/t/portal/[slug]/founder-profile/ai-note/route");
    const response = await POST(new NextRequest("http://localhost/api/t/portal/sora-health/founder-profile/ai-note", {
      method: "POST",
      body: JSON.stringify({
        token: "share-1",
        kind: "update",
        visibilityScope: "private_to_pathwai",
        text: "This note is just for Faizah and should not touch my public founder profile.",
      }),
    }), { params: Promise.resolve({ slug: "sora-health" }) });
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(generateFounderContextualizationProposalMock).not.toHaveBeenCalled();
    expect(buildPortfolioEnrichmentProposalMock).toHaveBeenCalledWith(expect.objectContaining({
      submission: expect.objectContaining({
        kind: "update",
        metadata: expect.objectContaining({
          visibilityScope: "private_to_pathwai",
        }),
      }),
      updates: {},
      metadata: expect.objectContaining({
        visibilityScope: "private_to_pathwai",
      }),
    }));
    expect(json.submission).toMatchObject({
      metadata: {
        visibilityScope: "private_to_pathwai",
      },
    });
    expect(json.proposal).toMatchObject({
      changes: [],
      metadata: {
        visibilityScope: "private_to_pathwai",
      },
    });
  });

  it("persists private Pathwai context as stored-gated when the feature flag is enabled", async () => {
    process.env.ACCELERATOR_ENABLE_STORED_GATED_PROVENANCE = "1";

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
    generateFounderContextualizationProposalMock.mockResolvedValue({
      completion: {
        provider: "openai",
        model: "gpt-4o-mini",
      },
      proposal: {
        id: "proposal-private-gated-1",
        portalId: "portal-1",
        widgetIds: ["open_to"],
        sourceSubmissionId: "submission-1",
        summary: "Internal Pathwai recommendation update.",
        inputKind: "update",
        activitySummary: null,
        changes: [
          {
            draftKey: "openToSelections",
            canonicalPath: "networkIntent.openTo",
            widgetId: "open_to",
            previousValue: "Investors\nMentorship",
            proposedValue: "Clinic operators\nWomen’s health advisors",
          },
        ],
        status: "proposed",
        provider: "openai",
        model: "gpt-4o-mini",
        metadata: {
          visibilityScope: "private_to_pathwai",
          sourceTrustTier: "stored_gated",
          requiredScopes: ["operator:internal_notes"],
        },
        createdAt: "2026-04-30T12:00:00.000Z",
        confirmedAt: null,
      },
      updates: {
        openToSelections: "Clinic operators\nWomen’s health advisors",
      },
      preview: {
        digestSummary: "Internal Pathwai note.",
        extractedFacts: [],
        targetWidgetRationale: "Open to widget needs the private context.",
        confidence: 0.82,
      },
    });
    dispatchFounderContextSubmissionMock.mockImplementation(async (args) => ({
      submission: args.submission,
      proposal: args.proposal,
      portalState: {
        vertical: "accelerator",
      },
      updatedAt: "2026-04-30T12:00:00.000Z",
      submissionEventId: "evt-context-5",
      proposalEventId: "evt-proposal-5",
    }));

    const { POST } = await import("@/app/api/t/portal/[slug]/founder-profile/ai-note/route");
    const response = await POST(new NextRequest("http://localhost/api/t/portal/sora-health/founder-profile/ai-note", {
      method: "POST",
      body: JSON.stringify({
        token: "share-1",
        kind: "update",
        visibilityScope: "private_to_pathwai",
        text: "Keep this Pathwai-only until an admin reviews the outreach angle.",
      }),
    }), { params: Promise.resolve({ slug: "sora-health" }) });
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(generateFounderContextualizationProposalMock).toHaveBeenCalledWith(expect.objectContaining({
      submission: expect.objectContaining({
        kind: "update",
        metadata: expect.objectContaining({
          visibilityScope: "private_to_pathwai",
          sourceTrustTier: "stored_gated",
          requiredScopes: expect.arrayContaining(["operator:internal_notes"]),
        }),
      }),
    }));
    expect(dispatchFounderContextSubmissionMock).toHaveBeenCalledWith(expect.objectContaining({
      proposal: expect.objectContaining({
        changes: [
          expect.objectContaining({
            canonicalPath: "networkIntent.openTo",
          }),
        ],
        metadata: expect.objectContaining({
          visibilityScope: "private_to_pathwai",
          sourceTrustTier: "stored_gated",
          requiredScopes: expect.arrayContaining(["operator:internal_notes"]),
        }),
      }),
    }));
    expect(json.proposal).toMatchObject({
      changes: [
        expect.objectContaining({
          canonicalPath: "networkIntent.openTo",
        }),
      ],
      metadata: {
        visibilityScope: "private_to_pathwai",
        sourceTrustTier: "stored_gated",
        requiredScopes: ["operator:internal_notes"],
      },
    });
  });

  it("rejects unknown widget ids instead of silently widening contextualization scope", async () => {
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

    const { POST } = await import("@/app/api/t/portal/[slug]/founder-profile/ai-note/route");
    const response = await POST(new NextRequest("http://localhost/api/t/portal/sora-health/founder-profile/ai-note", {
      method: "POST",
      body: JSON.stringify({
        token: "share-1",
        widgetId: "totally_unknown_widget",
        note: "Fresh founder context",
      }),
    }), { params: Promise.resolve({ slug: "sora-health" }) });
    const json = await response.json();

    expect(response.status).toBe(400);
    expect(json).toMatchObject({
      error: "Unknown widgetId for AI contextualization",
    });
    expect(loadFounderPortalEditingSessionMock).not.toHaveBeenCalled();
    expect(generateFounderContextualizationProposalMock).not.toHaveBeenCalled();
    expect(dispatchFounderContextSubmissionMock).not.toHaveBeenCalled();
  });

  it("returns a stable forbidden response when the founder context agent rollout is disabled", async () => {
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
    loadTenantRolloutEvaluationMock.mockResolvedValue({
      tenantId: "tenant-1",
      rolloutState: "enabled",
      features: {
        founder_context_agent: {
          enabled: false,
          source: "tenant_control",
          reason: "Paused in this test fixture.",
        },
      },
      experimentControls: [],
      updatedAt: null,
    });

    const { POST } = await import("@/app/api/t/portal/[slug]/founder-profile/ai-note/route");
    const response = await POST(new NextRequest("http://localhost/api/t/portal/sora-health/founder-profile/ai-note", {
      method: "POST",
      body: JSON.stringify({
        token: "share-1",
        widgetId: "founder_snapshot",
        note: "Fresh founder context",
      }),
    }), { params: Promise.resolve({ slug: "sora-health" }) });
    const json = await response.json();

    expect(response.status).toBe(403);
    expect(json).toMatchObject({
      error: "The founder context agent is not enabled for this tenant.",
    });
    expect(generateFounderContextualizationProposalMock).not.toHaveBeenCalled();
    expect(dispatchFounderContextSubmissionMock).not.toHaveBeenCalled();
  });

  it("returns a stable service-unavailable response when all AI providers fail", async () => {
    const db = createDb();
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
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
    generateFounderContextualizationProposalMock.mockRejectedValue(new Error("All configured AI providers failed."));

    try {
      const { POST } = await import("@/app/api/t/portal/[slug]/founder-profile/ai-note/route");
      const response = await POST(new NextRequest("http://localhost/api/t/portal/sora-health/founder-profile/ai-note", {
        method: "POST",
        body: JSON.stringify({
          token: "share-1",
          widgetId: "founder_snapshot",
          note: "Fresh founder context",
        }),
      }), { params: Promise.resolve({ slug: "sora-health" }) });
      const json = await response.json();

      expect(response.status).toBe(503);
      expect(json).toMatchObject({
        error: "AI contextualization is temporarily unavailable. Please try again shortly.",
      });
      expect(dispatchFounderContextSubmissionMock).not.toHaveBeenCalled();
    } finally {
      consoleErrorSpy.mockRestore();
    }
  });
});
