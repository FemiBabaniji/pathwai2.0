import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  generateJsonCompletionMock,
} = vi.hoisted(() => ({
  generateJsonCompletionMock: vi.fn(),
}));

vi.mock("@/lib/ai/client", () => ({
  generateJsonCompletion: generateJsonCompletionMock,
}));

import { buildPortfolioContextSubmission } from "@/lib/accelerator/portfolio";
import { generateFounderContextualizationProposal } from "@/lib/accelerator/founder-ai-note";
import type { FounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";

function buildDraft(): FounderProfileDraft {
  return {
    founderName: "Naomi Clarke",
    founderRole: "Founder & CEO",
    founderLocation: "Toronto, Ontario",
    founderImageUrl: "",
    founderIdentityGradientKey: "bfn_blue",
    founderPhone: "+1 416 555 0188",
    founderLink: "https://linkedin.com/in/naomiclarke",
    founderEmail: "naomi@example.com",
    founderBio: "Founder bio",
    startupName: "Sora Health",
    startupLogoUrl: "",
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
    supportAreas: "Warm intros",
    supportQuestions: "How to price pilots?",
    mentorExpertise: "Growth",
    qualitiesSought: "Operator empathy",
    qualitiesContext: "Looking for calm operators.",
    personalDevelopmentGoals: "Executive presence",
    programGoals: "Launch waitlist",
    programMilestones: "Jun 2025",
    scheduleUrl: "https://calendly.com/naomi",
  };
}

describe("founder AI note generation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("filters AI updates to the targeted widget scope and only sends scoped draft context to the model", async () => {
    generateJsonCompletionMock.mockResolvedValue({
      provider: "openai",
      model: "gpt-4o-mini",
      auditId: "audit-1",
      text: "{\"founderBio\":\"Founder bio with stronger narrative.\",\"startupBusinessModel\":\"Marketplace\"}",
      value: {
        founderBio: "Founder bio with stronger narrative.",
        startupBusinessModel: "Marketplace",
      },
    });

    const submission = buildPortfolioContextSubmission({
      portalId: "portal-1",
      actorId: "user-1",
      actorType: "founder",
      kind: "text",
      widgetId: "founder_snapshot",
      text: "We sharpened the founder story and narrative clarity.",
      metadata: {
        requestId: "request-1",
        campaignId: "campaign-1",
        requestPurpose: "update_request",
        requestTitle: "Pathwai requested a founder update",
        requestEventType: "founder_bulk_update_requested",
      },
      at: "2026-04-30T12:00:00.000Z",
    });

    const result = await generateFounderContextualizationProposal({
      tenantId: "tenant-1",
      widgetId: "founder_snapshot",
      founderName: "Naomi Clarke",
      startupName: "Sora Health",
      submission,
      draft: buildDraft(),
    });

    expect(result.updates).toEqual({
      founderBio: "Founder bio with stronger narrative.",
    });
    expect(result.proposal.widgetIds).toEqual(["founder_snapshot"]);
    expect(result.proposal.changes).toHaveLength(1);
    expect(result.proposal.changes[0]).toMatchObject({
      draftKey: "founderBio",
      widgetId: "founder_snapshot",
      proposedValue: "Founder bio with stronger narrative.",
    });
    expect(result.proposal.metadata).toMatchObject({
      widgetId: "founder_snapshot",
      submissionKind: "text",
      requestId: "request-1",
      campaignId: "campaign-1",
      requestPurpose: "update_request",
      requestTitle: "Pathwai requested a founder update",
      requestEventType: "founder_bulk_update_requested",
      evidence: {
        sourceKind: "text",
        label: "Founder note",
        excerpt: "We sharpened the founder story and narrative clarity.",
      },
    });

    const request = generateJsonCompletionMock.mock.calls[0]?.[0];
    const payload = JSON.parse(request.messages[0].content) as {
      currentDraft: Record<string, string>;
    };

    expect(Object.keys(payload.currentDraft).sort()).toEqual([
      "founderBio",
      "growthAreas",
      "strengths",
    ]);
    expect(payload.currentDraft).not.toHaveProperty("startupBusinessModel");
  });

  it("attaches document evidence metadata when extracted source material is available", async () => {
    generateJsonCompletionMock.mockResolvedValue({
      provider: "openai",
      model: "gpt-4o-mini",
      auditId: "audit-2",
      text: "{\"startupOneLiner\":\"Postpartum navigation and virtual care for underserved families.\"}",
      value: {
        startupOneLiner: "Postpartum navigation and virtual care for underserved families.",
      },
    });

    const submission = buildPortfolioContextSubmission({
      portalId: "portal-1",
      actorId: "user-1",
      actorType: "founder",
      kind: "document",
      widgetId: "venture_summary",
      text: "Use the traction slide and new market framing from this deck.",
      fileRef: "https://example.com/sora-health-deck.pdf",
      metadata: {
        fileName: "sora-health-deck.pdf",
        documentClassification: "pitch_deck",
      },
      at: "2026-04-30T12:00:00.000Z",
    });

    const result = await generateFounderContextualizationProposal({
      tenantId: "tenant-1",
      widgetId: "venture_summary",
      founderName: "Naomi Clarke",
      startupName: "Sora Health",
      submission,
      draft: buildDraft(),
      resolvedContext: {
        fileRef: "https://example.com/sora-health-deck.pdf",
        kind: "pdf",
        contentType: "application/pdf",
        title: "Sora Health Seed Deck",
        extractedText: "Slide 4: Sora Health gives postpartum families navigation, education, and virtual care support.",
      },
    });

    expect(result.proposal.metadata).toMatchObject({
      widgetId: "venture_summary",
      submissionKind: "document",
      evidence: {
        sourceKind: "document",
        label: "Document evidence",
        title: "Sora Health Seed Deck",
        fileRef: "https://example.com/sora-health-deck.pdf",
        excerpt: "Slide 4: Sora Health gives postpartum families navigation, education, and virtual care support.",
        supportingNote: "Use the traction slide and new market framing from this deck.",
        extracted: true,
        resolvedKind: "pdf",
        contentType: "application/pdf",
        documentClassification: "pitch_deck",
        documentClassificationLabel: "Pitch deck",
      },
    });

    const request = generateJsonCompletionMock.mock.calls[0]?.[0];
    expect(request.systemPrompt).toContain("pitch deck");

    const payload = JSON.parse(request.messages[0].content) as {
      documentContext: {
        classification: string;
        label: string;
      } | null;
      resolvedContext: {
        extractedText: string;
      } | null;
    };

    expect(payload.documentContext).toMatchObject({
      classification: "pitch_deck",
      label: "Pitch deck",
    });
    expect(payload.resolvedContext?.extractedText).toContain("Slide 4:");
  });

  it("passes structured update template context into the model and proposal metadata", async () => {
    generateJsonCompletionMock.mockResolvedValue({
      provider: "openai",
      model: "gpt-4o-mini",
      auditId: "audit-3",
      text: "{\"openToSelections\":[\"Customer intros\",\"Operator mentors\"],\"supportQuestions\":[\"Who can introduce us to large employers?\"]}",
      value: {
        openToSelections: ["Customer intros", "Operator mentors"],
        supportQuestions: ["Who can introduce us to large employers?"],
      },
    });

    const submission = buildPortfolioContextSubmission({
      portalId: "portal-1",
      actorId: "user-1",
      actorType: "founder",
      kind: "update",
      text: "Who I want to meet: People leaders at large employers. Why this matters now: We are piloting with benefits teams.",
      metadata: {
        updateTemplateKey: "intro_ask",
      },
      at: "2026-04-30T12:00:00.000Z",
    });

    const result = await generateFounderContextualizationProposal({
      tenantId: "tenant-1",
      founderName: "Naomi Clarke",
      startupName: "Sora Health",
      submission,
      draft: buildDraft(),
    });

    expect(result.proposal.metadata).toMatchObject({
      submissionKind: "update",
      updateTemplateKey: "intro_ask",
      updateTemplateLabel: "Intro ask",
      evidence: {
        sourceKind: "update",
        label: "Founder update",
      },
    });

    const request = generateJsonCompletionMock.mock.calls[0]?.[0];
    expect(request.systemPrompt).toContain("Intro ask");

    const payload = JSON.parse(request.messages[0].content) as {
      updateTemplate: {
        key: string;
        label: string;
        prompts: string[];
      } | null;
    };

    expect(payload.updateTemplate).toMatchObject({
      key: "intro_ask",
      label: "Intro ask",
    });
    expect(payload.updateTemplate?.prompts[0]).toContain("Who exactly do you want to meet?");
  });
});
