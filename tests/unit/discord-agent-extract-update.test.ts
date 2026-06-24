import { describe, expect, it } from "vitest";
import type { FounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import {
  classifyDiscordCampaignReply,
  extractDiscordFounderUpdate,
} from "@/lib/accelerator/discord-agent/extract-update";

function buildDraft(): FounderProfileDraft {
  return {
    founderName: "Jordan Lee",
    founderRole: "CEO",
    founderLocation: "Toronto",
    founderImageUrl: "",
    founderIdentityGradientKey: "bfn_blue",
    founderPhone: "",
    founderLink: "",
    founderEmail: "",
    founderBio: "Operator turned founder.",
    startupName: "Atlas Health",
    startupLogoUrl: "",
    startupStage: "Pre-seed",
    revenueStatus: "",
    startupOneLiner: "Workflow software for clinics.",
    startupWebsite: "",
    startupBusinessModel: "B2B SaaS",
    startupIndustries: "Healthtech",
    startupLinkedin: "",
    startupInstagram: "",
    startupTwitter: "",
    pitchSummary: "",
    strengths: "Clinical operations",
    growthAreas: "Enterprise sales",
    openToSelections: "Clinic operator intros",
    supportAreas: "Go-to-market",
    supportQuestions: "How do we convert pilots faster?",
    mentorExpertise: "Healthcare sales",
    qualitiesSought: "",
    qualitiesContext: "",
    personalDevelopmentGoals: "",
    programGoals: "Convert two pilots",
    programMilestones: "",
    scheduleUrl: "",
  };
}

describe("discord agent extract update", () => {
  it("classifies vague acknowledgements as clarification-required", async () => {
    const result = await classifyDiscordCampaignReply({
      text: "thanks!",
      context: {
        campaignPurpose: "update_request",
        targetWidgetId: "program_goals",
        subject: "BFN update request",
        rationale: "Profile freshness dropped.",
        founderName: "Jordan Lee",
        startupName: "Atlas Health",
      },
    });

    expect(result.outcome).toBe("clarification_required");
    expect(result.suggestedWidgetId).toBe("program_goals");
  });

  it("normalizes labeled founder updates into field-scoped draft changes", async () => {
    const classification = await classifyDiscordCampaignReply({
      text: [
        "Goal: Close two paid pilots by July",
        "Milestone: One clinic just converted to paid",
        "Who I want to meet: Clinic operators in Canada",
        "Support I need now: GTM feedback on pilot conversion",
      ].join("\n"),
      context: {
        campaignPurpose: "update_request",
        targetWidgetId: null,
        subject: "BFN update request",
        rationale: "Keep your founder profile current.",
        founderName: "Jordan Lee",
        startupName: "Atlas Health",
      },
    });

    expect(classification.outcome).toBe("structured_update");

    const extraction = await extractDiscordFounderUpdate({
      text: [
        "Goal: Close two paid pilots by July",
        "Milestone: One clinic just converted to paid",
        "Who I want to meet: Clinic operators in Canada",
        "Support I need now: GTM feedback on pilot conversion",
      ].join("\n"),
      context: {
        campaignPurpose: "update_request",
        targetWidgetId: null,
        subject: "BFN update request",
        rationale: "Keep your founder profile current.",
        founderName: "Jordan Lee",
        startupName: "Atlas Health",
      },
      classification,
      currentDraft: buildDraft(),
    });

    expect(extraction.primaryWidgetId).toBe("open_to");
    expect(extraction.widgetIds).toEqual(expect.arrayContaining(["open_to", "program_goals"]));
    expect(extraction.updates).toMatchObject({
      programGoals: "Close two paid pilots by July",
      programMilestones: "One clinic just converted to paid",
      openToSelections: "Clinic operators in Canada",
      supportAreas: "GTM feedback on pilot conversion",
    });
    expect(extraction.blockedDraftKeys).toEqual([]);
  });

  it("drops forbidden private fields while keeping safe founder updates", async () => {
    const extraction = await extractDiscordFounderUpdate({
      text: [
        "Email: jordan@example.com",
        "Goal: Raise our seed round this summer",
      ].join("\n"),
      context: {
        campaignPurpose: "update_request",
        targetWidgetId: "program_goals",
        subject: "BFN update request",
        rationale: null,
        founderName: "Jordan Lee",
        startupName: "Atlas Health",
      },
      classification: {
        outcome: "structured_update",
        reason: "The reply includes a concrete founder update.",
        suggestedWidgetId: "program_goals",
        visibilityScope: "publishable_to_portal",
      },
      currentDraft: buildDraft(),
    });

    expect(extraction.updates).toMatchObject({
      programGoals: "Raise our seed round this summer",
    });
    expect(extraction.blockedDraftKeys).toEqual(["founderEmail"]);
  });
});
