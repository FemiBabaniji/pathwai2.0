import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildBfnSamplePortalDataPack } from "@/lib/accelerator/demo/bfn-sample-portal";
import type { AcceleratorRecordAggregateSnapshot } from "@/lib/accelerator/records/types";

const {
  generateTextCompletionMock,
  loadAcceleratorRecordSnapshotForPortalMock,
  resolveLiveFounderMemberSuggestionsMock,
  searchAcceleratorDocumentContextChunksMock,
  resolvePortfolioContextSourceMock,
} = vi.hoisted(() => ({
  generateTextCompletionMock: vi.fn(),
  loadAcceleratorRecordSnapshotForPortalMock: vi.fn(),
  resolveLiveFounderMemberSuggestionsMock: vi.fn(),
  searchAcceleratorDocumentContextChunksMock: vi.fn(),
  resolvePortfolioContextSourceMock: vi.fn(),
}));

vi.mock("@/lib/ai/client", () => ({
  generateTextCompletion: generateTextCompletionMock,
}));

vi.mock("@/lib/accelerator/document-context", () => ({
  searchAcceleratorDocumentContextChunks: searchAcceleratorDocumentContextChunksMock,
}));

vi.mock("@/lib/accelerator/assistant/live-member-suggestions", () => ({
  resolveLiveFounderMemberSuggestions: resolveLiveFounderMemberSuggestionsMock,
}));

vi.mock("@/lib/accelerator/portfolio/resolve-context-source", () => ({
  resolvePortfolioContextSource: resolvePortfolioContextSourceMock,
}));

vi.mock("@/lib/accelerator/records/service", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/records/service")>("@/lib/accelerator/records/service");
  return {
    ...actual,
    loadAcceleratorRecordSnapshotForPortal: loadAcceleratorRecordSnapshotForPortalMock,
  };
});

describe("accelerator portfolio assistant", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    generateTextCompletionMock.mockResolvedValue({
      text: "Use the latest traction report and keep the venture summary metrics-forward.",
      provider: "openai",
      model: "gpt-4o-mini",
    });
    searchAcceleratorDocumentContextChunksMock.mockResolvedValue([{
      contextId: "context-1",
      chunkId: "chunk-1",
      label: "May traction report",
      fileRef: "https://example.com/may-traction-report.pdf",
      sourceKind: "pdf",
      portalGroup: "pilot_results",
      documentClassification: "traction_report",
      contentOrigin: "upload",
      uploadedAt: "2026-04-12T09:15:00.000Z",
      actorType: "user",
      chunkIndex: 0,
      content: "ARR reached $220k and retention held at 68% after the latest pilot cohort.",
      similarity: 0.92,
    }]);
    resolvePortfolioContextSourceMock.mockRejectedValue(new Error("Should not refetch live source"));
    loadAcceleratorRecordSnapshotForPortalMock.mockResolvedValue(null);
    resolveLiveFounderMemberSuggestionsMock.mockResolvedValue({
      status: "not_requested",
      source: "none",
      message: null,
      suggestions: [],
    });
  });

  it("prefers indexed document chunks over live source fetching when portal context is available", async () => {
    const { runAcceleratorPortfolioAssistant } = await import("@/lib/accelerator/assistant/portfolio-assistant");
    const db = {} as never;

    const result = await runAcceleratorPortfolioAssistant({
      request: new Request("http://localhost"),
      db,
      portalId: "portal-1",
      tenantId: "tenant-1",
      tenantSlug: "bfn-uoft",
      fromSlug: "sora-health",
      accessPortalSlug: "sora-health",
      viewer: {
        scopes: ["operator:internal_notes"],
        accessGates: ["operator_internal"],
      },
      dataPack: {
        founder: {
          name: "Naomi Clarke",
          role: "Founder & CEO",
          email: "naomi@example.com",
          phone: null,
          bio: "Healthcare founder building a support platform for underrepresented patients.",
          location: "Toronto",
          link: null,
          imageUrl: null,
          identityGradientKey: null,
        },
        startup: {
          name: "Sora Health",
          companyName: null,
          oneLiner: "Care navigation for underserved patients.",
          overview: null,
          problem: null,
          solution: null,
          market: null,
          stage: "Pilot",
          location: null,
          founded: null,
          teamSize: null,
          website: null,
          demoUrl: null,
          logoUrl: null,
          vision: null,
          businessModel: null,
          industries: ["Healthtech"],
          socialHandles: [],
          incorporated: null,
          externalFunding: null,
        },
        pitch: {
          summary: null,
          ask: null,
          deckSummary: null,
        },
        traction: {
          summary: null,
          revenueStatus: null,
          metrics: [],
        },
        program: {
          cohort: null,
          goals: [],
          milestones: [],
          challenges: null,
          successDefinition: null,
          expectations: null,
        },
        networking: {
          openTo: [],
          supportAreas: [],
          supportQuestions: [],
          biggestHurdle: null,
          mentorExpertise: [],
          learningPreference: null,
          resourceGaps: null,
          strengths: [],
          growthAreas: [],
          expertiseOffered: [],
          peerTopics: [],
          giveHelpStyle: null,
          qualitiesSought: [],
          qualitiesContext: null,
          workingStyle: null,
          personalDevelopmentGoals: [],
          feedbackApproach: null,
          currentTools: [],
        },
        team: {
          founders: [],
          members: [],
          advisors: [],
        },
        documents: {
          deck: null,
          resources: [],
        },
        fleet: {
          id: null,
          slug: null,
          name: null,
          cohort: null,
          program: null,
        },
        branding: {
          tenantName: "BFN",
          accentColor: null,
          logoUrl: null,
        },
      },
      messages: [{
        role: "user",
        content: "What proof should I use in the venture summary?",
      }],
      purpose: "portal_live_assistant",
    });

    expect(searchAcceleratorDocumentContextChunksMock).toHaveBeenCalledWith(expect.objectContaining({
      db,
      portalId: "portal-1",
      query: "What proof should I use in the venture summary?",
      matchCount: 5,
    }));
    expect(resolvePortfolioContextSourceMock).not.toHaveBeenCalled();
    expect(generateTextCompletionMock).toHaveBeenCalledWith(expect.objectContaining({
      systemPrompt: expect.stringContaining("TENANT RECORDS"),
    }));
    expect(generateTextCompletionMock).toHaveBeenCalledWith(expect.objectContaining({
      systemPrompt: expect.stringContaining("CURRENT PORTAL DATA PACK"),
    }));
    expect(generateTextCompletionMock).toHaveBeenCalledWith(expect.objectContaining({
      systemPrompt: expect.stringContaining("TYPED MEMORY PACKET"),
    }));
    expect(generateTextCompletionMock).toHaveBeenCalledWith(expect.objectContaining({
      systemPrompt: expect.stringContaining("[Memory: Indexed document context]"),
    }));
    expect(generateTextCompletionMock).toHaveBeenCalledWith(expect.objectContaining({
      systemPrompt: expect.stringContaining("PORTAL LEDGER"),
    }));
    expect(generateTextCompletionMock).toHaveBeenCalledWith(expect.objectContaining({
      systemPrompt: expect.stringContaining("ARR reached $220k and retention held at 68%"),
    }));
    expect(generateTextCompletionMock).toHaveBeenCalledWith(expect.objectContaining({
      systemPrompt: expect.stringContaining("Context: [classification=traction_report · source_kind=pdf · content_origin=upload · uploaded_at=2026-04-12 · actor_type=user]"),
    }));
    expect(result).toMatchObject({
      answer: "Use the latest traction report and keep the venture summary metrics-forward.",
      memberSuggestionStatus: "not_requested",
      memberSuggestions: [],
      sourceContextIncluded: true,
      sourcesUsed: [{
        title: "May traction report",
        kind: "pdf",
        href: "https://example.com/may-traction-report.pdf",
      }],
    });
  }, 12_000);

  it("uses indexed document chunks when portal access explicitly allows document context", async () => {
    const { runAcceleratorPortfolioAssistant } = await import("@/lib/accelerator/assistant/portfolio-assistant");
    const db = {} as never;

    const result = await runAcceleratorPortfolioAssistant({
      request: new Request("http://localhost"),
      db,
      portalId: "portal-1",
      tenantId: "tenant-1",
      tenantSlug: "bfn-uoft",
      fromSlug: "sora-health",
      accessPortalSlug: "sora-health",
      includeIndexedDocuments: true,
      dataPack: buildBfnSamplePortalDataPack(),
      messages: [{
        role: "user",
        content: "whats in pathwai spec",
      }],
      purpose: "portal_live_assistant",
    });

    expect(searchAcceleratorDocumentContextChunksMock).toHaveBeenCalledWith(expect.objectContaining({
      db,
      portalId: "portal-1",
      query: "whats in pathwai spec",
      matchCount: 5,
    }));
    expect(resolvePortfolioContextSourceMock).not.toHaveBeenCalled();
    expect(generateTextCompletionMock).toHaveBeenCalledWith(expect.objectContaining({
      systemPrompt: expect.stringContaining("ARR reached $220k and retention held at 68%"),
    }));
    expect(result.sourceContextIncluded).toBe(true);
  }, 12_000);

  it("includes recent questionnaire answers in the assistant packet context", async () => {
    const { runAcceleratorPortfolioAssistant } = await import("@/lib/accelerator/assistant/portfolio-assistant");
    const dataPack = buildBfnSamplePortalDataPack();
    dataPack.questionnaires = {
      drafts: [],
      responses: [{
        id: "response-weekly-1",
        campaignId: "campaign-weekly-1",
        requestId: "request-weekly-1",
        questionnaireId: "weekly-pulse-all-cohorts",
        submissionChannel: "portal",
        submittedAt: "2026-05-14T15:00:00.000Z",
        answers: {},
        customFieldAnswers: {
          weekly_momentum: "Closed two clinic pilots and shipped the onboarding redesign.",
          weekly_blocker: "Legal review is slowing down the next health-system partnership.",
          weekly_need: "Warm intro to a hospital innovation lead.",
        },
        submittedByActorId: "founder-1",
        submittedByActorType: "founder",
        metadata: {
          requestTitle: "Weekly update",
          questionnaireTitle: "Weekly pulse",
        },
      }],
    };

    await runAcceleratorPortfolioAssistant({
      request: new Request("http://localhost"),
      db: null,
      portalId: "portal-1",
      tenantId: "tenant-1",
      tenantSlug: "bfn-uoft",
      fromSlug: "sora-health",
      accessPortalSlug: "sora-health",
      dataPack,
      messages: [{
        role: "user",
        content: "What is Naomi up to this week?",
      }],
      purpose: "portal_live_assistant",
    });

    expect(generateTextCompletionMock).toHaveBeenCalledWith(expect.objectContaining({
      systemPrompt: expect.stringContaining("[Questionnaire Answers]"),
    }));
    expect(generateTextCompletionMock).toHaveBeenCalledWith(expect.objectContaining({
      systemPrompt: expect.stringContaining("[Memory: Questionnaire answer memory]"),
    }));
    expect(generateTextCompletionMock).toHaveBeenCalledWith(expect.objectContaining({
      systemPrompt: expect.stringContaining("[Memory: Request and response status]"),
    }));
    expect(generateTextCompletionMock).toHaveBeenCalledWith(expect.objectContaining({
      systemPrompt: expect.stringContaining("Scope: Founder-scoped current portal"),
    }));
    expect(generateTextCompletionMock).toHaveBeenCalledWith(expect.objectContaining({
      systemPrompt: expect.stringContaining("Weekly update"),
    }));
    expect(generateTextCompletionMock).toHaveBeenCalledWith(expect.objectContaining({
      systemPrompt: expect.stringContaining("Weekly Momentum: Closed two clinic pilots"),
    }));
    expect(generateTextCompletionMock).toHaveBeenCalledWith(expect.objectContaining({
      systemPrompt: expect.stringContaining("Weekly Need: Warm intro to a hospital innovation lead."),
    }));
  });

  it("returns live member suggestions for founder intro questions and includes them in the prompt context", async () => {
    resolveLiveFounderMemberSuggestionsMock.mockResolvedValue({
      status: "grounded",
      source: "ask_retrieval",
      message: null,
      suggestions: [{
        founderName: "Bianca Reed",
        startupName: "Beacon Care",
        headline: "Operational tooling for care teams.",
        portalSlug: "beacon-care",
        href: "/portal/beacon-care",
        score: 88,
        confidenceLabel: "high",
        reasons: ["Shared healthtech buyer motion", "Complementary operator strengths"],
        evidenceCount: 3,
        warningLabel: null,
      }],
    });

    const { runAcceleratorPortfolioAssistant } = await import("@/lib/accelerator/assistant/portfolio-assistant");

    const result = await runAcceleratorPortfolioAssistant({
      request: new Request("http://localhost"),
      db: {} as never,
      portalId: "portal-1",
      tenantId: "tenant-1",
      tenantSlug: "bfn-uoft",
      fromSlug: "sora-health",
      accessPortalSlug: "sora-health",
      dataPack: {
        founder: {
          name: "Naomi Clarke",
          role: "Founder & CEO",
          email: "naomi@example.com",
          phone: null,
          bio: "Healthcare founder building a support platform for underrepresented patients.",
          location: "Toronto",
          link: null,
          imageUrl: null,
          identityGradientKey: null,
        },
        startup: {
          name: "Sora Health",
          companyName: null,
          oneLiner: "Care navigation for underserved patients.",
          overview: null,
          problem: null,
          solution: null,
          market: null,
          stage: "Pilot",
          location: null,
          founded: null,
          teamSize: null,
          website: null,
          demoUrl: null,
          logoUrl: null,
          vision: null,
          businessModel: null,
          industries: ["Healthtech"],
          socialHandles: [],
          incorporated: null,
          externalFunding: null,
        },
        pitch: {
          summary: null,
          ask: null,
          deckSummary: null,
        },
        traction: {
          summary: null,
          revenueStatus: null,
          metrics: [],
        },
        program: {
          cohort: null,
          goals: [],
          milestones: [],
          challenges: null,
          successDefinition: null,
          expectations: null,
        },
        networking: {
          openTo: [],
          supportAreas: [],
          supportQuestions: [],
          biggestHurdle: null,
          mentorExpertise: [],
          learningPreference: null,
          resourceGaps: null,
          strengths: [],
          growthAreas: [],
          expertiseOffered: [],
          peerTopics: [],
          giveHelpStyle: null,
          qualitiesSought: [],
          qualitiesContext: null,
          workingStyle: null,
          personalDevelopmentGoals: [],
          feedbackApproach: null,
          currentTools: [],
        },
        team: {
          founders: [],
          members: [],
          advisors: [],
        },
        documents: {
          deck: null,
          resources: [],
        },
        fleet: {
          id: null,
          slug: null,
          name: null,
          cohort: null,
          program: null,
        },
        branding: {
          tenantName: "BFN",
          accentColor: null,
          logoUrl: null,
        },
      },
      messages: [{
        role: "user",
        content: "Who should Naomi meet next for health system distribution?",
      }],
      purpose: "portal_live_assistant",
    });

    expect(resolveLiveFounderMemberSuggestionsMock).toHaveBeenCalledWith(expect.objectContaining({
      founderPortalSlug: "sora-health",
      portalId: "portal-1",
      tenantId: "tenant-1",
    }));
    expect(generateTextCompletionMock).toHaveBeenCalledWith(expect.objectContaining({
      systemPrompt: expect.stringContaining("Bianca Reed — Beacon Care"),
    }));
    expect(result).toMatchObject({
      memberSuggestionStatus: "grounded",
      memberSuggestions: [{
        founderName: "Bianca Reed",
        startupName: "Beacon Care",
        href: "/portal/beacon-care",
      }],
    });
  });

  it("includes canon and portal freshness timestamps in the tenant records prompt context", async () => {
    const { runAcceleratorPortfolioAssistant } = await import("@/lib/accelerator/assistant/portfolio-assistant");
    loadAcceleratorRecordSnapshotForPortalMock.mockResolvedValue({
      tenantId: "tenant-1",
      portalId: "portal-1",
      portalSlug: "sora-health",
      portalName: "Sora Health",
      link: null,
      founder: {
        id: "founder-1",
        displayName: "Naomi Clarke",
        email: "naomi@example.com",
        lastActivityAt: "2026-04-12T09:45:00.000Z",
        current: {
          schemaVersion: 1,
          currentJson: {
            identity: {
              name: "Naomi Clarke",
              role: "Founder & CEO",
            },
          },
          updatedAt: "2026-04-12T09:44:00.000Z",
        },
      },
      venture: {
        id: "venture-1",
        displayName: "Sora Health",
        website: "https://sora.example",
        lastActivityAt: "2026-04-12T09:45:00.000Z",
        current: {
          schemaVersion: 1,
          currentJson: {
            venture: {
              startupName: "Sora Health",
              stage: "Pilot",
            },
          },
          updatedAt: "2026-04-12T09:44:00.000Z",
        },
      },
      program: null,
      relationship: null,
      evidence: [],
      acceptedMutations: [],
      latestAppliedFieldSources: {
        "venture.stage": {
          mutationSource: "portal_profile_update",
          appliedAt: "2026-04-12T09:44:00.000Z",
          verificationStatus: "unverified",
        },
      },
      proposals: [],
      crawlSources: [],
    } satisfies AcceleratorRecordAggregateSnapshot);

    await runAcceleratorPortfolioAssistant({
      request: new Request("http://localhost"),
      db: {} as never,
      portalId: "portal-1",
      tenantId: "tenant-1",
      tenantSlug: "bfn-uoft",
      fromSlug: "sora-health",
      accessPortalSlug: "sora-health",
      dataPack: buildBfnSamplePortalDataPack(),
      publishedSnapshot: {
        publishedAt: "2026-04-12T09:45:00.000Z",
        portfolioState: {
          updatedAt: "2026-04-12T09:45:00.000Z",
        },
      },
      messages: [{
        role: "user",
        content: "Give me a quick summary of this founder.",
      }],
      purpose: "portal_live_assistant",
    });

    expect(generateTextCompletionMock).toHaveBeenCalledWith(expect.objectContaining({
      systemPrompt: expect.stringContaining("Canon last synced: 2026-04-12T09:44Z; portal state last updated: 2026-04-12T09:45Z"),
    }));
  });

  it("skips document and website lookups for generic questions that do not need external proof", async () => {
    const { runAcceleratorPortfolioAssistant } = await import("@/lib/accelerator/assistant/portfolio-assistant");
    const db = {} as never;

    await runAcceleratorPortfolioAssistant({
      request: new Request("http://localhost"),
      db,
      portalId: "portal-1",
      tenantId: "tenant-1",
      tenantSlug: "bfn-uoft",
      fromSlug: "sora-health",
      accessPortalSlug: "sora-health",
      dataPack: {
        founder: {
          name: "Naomi Clarke",
          role: "Founder & CEO",
          email: "naomi@example.com",
          phone: null,
          bio: "Healthcare founder building a support platform for underrepresented patients.",
          location: "Toronto",
          link: null,
          imageUrl: null,
          identityGradientKey: null,
        },
        startup: {
          name: "Sora Health",
          companyName: null,
          oneLiner: "Care navigation for underserved patients.",
          overview: null,
          problem: null,
          solution: null,
          market: null,
          stage: "Pilot",
          location: null,
          founded: null,
          teamSize: null,
          website: "https://example.com",
          demoUrl: null,
          logoUrl: null,
          vision: null,
          businessModel: null,
          industries: ["Healthtech"],
          socialHandles: [],
          incorporated: null,
          externalFunding: null,
        },
        pitch: {
          summary: null,
          ask: null,
          deckSummary: null,
        },
        traction: {
          summary: null,
          revenueStatus: null,
          metrics: [],
        },
        program: {
          cohort: null,
          goals: [],
          milestones: [],
          challenges: null,
          successDefinition: null,
          expectations: null,
        },
        networking: {
          openTo: [],
          supportAreas: [],
          supportQuestions: [],
          biggestHurdle: null,
          mentorExpertise: [],
          learningPreference: null,
          resourceGaps: null,
          strengths: [],
          growthAreas: [],
          expertiseOffered: [],
          peerTopics: [],
          giveHelpStyle: null,
          qualitiesSought: [],
          qualitiesContext: null,
          workingStyle: null,
          personalDevelopmentGoals: [],
          feedbackApproach: null,
          currentTools: [],
        },
        team: {
          founders: [],
          members: [],
          advisors: [],
        },
        documents: {
          deck: {
            label: "Pitch deck",
            href: "https://example.com/deck.pdf",
            description: null,
            sourceLabel: null,
            updatedAt: null,
            kind: "deck",
            ctaLabel: null,
            badge: null,
            thumbnailUrl: null,
            documentClassification: null,
          },
          resources: [],
        },
        fleet: {
          id: null,
          slug: null,
          name: null,
          cohort: null,
          program: null,
        },
        branding: {
          tenantName: "BFN",
          accentColor: null,
          logoUrl: null,
        },
      },
      messages: [{
        role: "user",
        content: "Who is Naomi and what kind of support does she need right now?",
      }],
      purpose: "portal_live_assistant",
    });

    expect(searchAcceleratorDocumentContextChunksMock).not.toHaveBeenCalled();
    expect(resolvePortfolioContextSourceMock).not.toHaveBeenCalled();
    expect(generateTextCompletionMock).toHaveBeenCalledWith(expect.objectContaining({
      systemPrompt: expect.stringContaining("No extractable website/document text was available."),
    }));
  });

  it("falls back to packet-only context when live source resolution hangs", async () => {
    vi.useFakeTimers();
    resolvePortfolioContextSourceMock.mockImplementation(() => new Promise(() => {}));
    searchAcceleratorDocumentContextChunksMock.mockResolvedValue([]);

    try {
      const { runAcceleratorPortfolioAssistant } = await import("@/lib/accelerator/assistant/portfolio-assistant");

      const pendingResult = runAcceleratorPortfolioAssistant({
        request: new Request("http://localhost"),
        db: {} as never,
        portalId: "portal-1",
        tenantId: "tenant-1",
        tenantSlug: "bfn-uoft",
        fromSlug: "sora-health",
        accessPortalSlug: "sora-health",
        dataPack: {
          founder: {
            name: "Naomi Clarke",
            role: "Founder & CEO",
            email: "naomi@example.com",
            phone: null,
            bio: "Healthcare founder building a support platform for underrepresented patients.",
            location: "Toronto",
            link: null,
            imageUrl: null,
            identityGradientKey: null,
          },
          startup: {
            name: "Sora Health",
            companyName: null,
            oneLiner: "Care navigation for underserved patients.",
            overview: null,
            problem: null,
            solution: null,
            market: null,
            stage: "Pilot",
            location: null,
            founded: null,
            teamSize: null,
            website: "https://example.com",
            demoUrl: null,
            logoUrl: null,
            vision: null,
            businessModel: null,
            industries: ["Healthtech"],
            socialHandles: [],
            incorporated: null,
            externalFunding: null,
          },
          pitch: {
            summary: null,
            ask: null,
            deckSummary: null,
          },
          traction: {
            summary: null,
            revenueStatus: null,
            metrics: [],
          },
          program: {
            cohort: null,
            goals: [],
            milestones: [],
            challenges: null,
            successDefinition: null,
            expectations: null,
          },
          networking: {
            openTo: [],
            supportAreas: [],
            supportQuestions: [],
            biggestHurdle: null,
            mentorExpertise: [],
            learningPreference: null,
            resourceGaps: null,
            strengths: [],
            growthAreas: [],
            expertiseOffered: [],
            peerTopics: [],
            giveHelpStyle: null,
            qualitiesSought: [],
            qualitiesContext: null,
            workingStyle: null,
            personalDevelopmentGoals: [],
            feedbackApproach: null,
            currentTools: [],
          },
          team: {
            founders: [],
            members: [],
            advisors: [],
          },
          documents: {
            deck: {
              label: "Pitch deck",
              href: "https://example.com/deck.pdf",
              description: null,
              sourceLabel: null,
              updatedAt: null,
              kind: "deck",
              ctaLabel: null,
              badge: null,
              thumbnailUrl: null,
              documentClassification: null,
            },
            resources: [],
          },
          fleet: {
            id: null,
            slug: null,
            name: null,
            cohort: null,
            program: null,
          },
          branding: {
            tenantName: "BFN",
            accentColor: null,
            logoUrl: null,
          },
        },
        messages: [{
          role: "user",
          content: "Who is Naomi and what kind of support does she need right now?",
        }],
        purpose: "portal_live_assistant",
      });

      const resultExpectation = expect(pendingResult).resolves.toMatchObject({
        answer: "Use the latest traction report and keep the venture summary metrics-forward.",
        sourceContextIncluded: false,
        sourcesUsed: [],
      });

      await vi.advanceTimersByTimeAsync(2_500);

      await resultExpectation;
      expect(generateTextCompletionMock).toHaveBeenCalledWith(expect.objectContaining({
        systemPrompt: expect.stringContaining("No extractable website/document text was available."),
      }));
    } finally {
      vi.useRealTimers();
    }
  });
});
