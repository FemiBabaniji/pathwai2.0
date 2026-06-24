import { describe, expect, it } from "vitest";
import { buildDefaultAcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/defaults";
import {
  evaluateDiscordReadTrust,
  filterDiscordAnswerDisclosure,
} from "@/lib/accelerator/discord-agent/trust";
import type { DiscordMemberProfileResolution } from "@/lib/accelerator/discord-agent/resolve-member-profile";
import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";

const BASE_RESOLUTION: DiscordMemberProfileResolution = {
  queryMode: "general",
  confidence: "low",
  signals: ["channel_context"],
  explicitCurrentProfileReference: false,
  currentProfile: {
    portalId: "eng-1",
    portalSlug: "atlas-health",
    founderName: "Jordan Lee",
    startupName: "Atlas Health",
  },
  referencesOtherProfile: false,
  otherProfilePortalSlugs: [],
  ambiguous: false,
};

const DATA_PACK: AcceleratorDataPack = {
  founder: {
    name: "Jordan Lee",
    role: "CEO",
    email: "jordan@example.com",
    phone: "+1 416 555 0100",
    bio: null,
    location: null,
    link: null,
    imageUrl: null,
    identityGradientKey: "bfn_blue",
  },
  startup: {
    name: "Atlas Health",
    companyName: null,
    oneLiner: null,
    overview: null,
    problem: null,
    solution: null,
    market: null,
    stage: null,
    location: null,
    founded: null,
    teamSize: null,
    website: null,
    demoUrl: null,
    logoUrl: null,
    vision: null,
    businessModel: null,
    industries: [],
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
    tenantName: null,
    accentColor: null,
    logoUrl: null,
  },
};

describe("discord agent trust rules", () => {
  it("blocks weak self-specific questions", () => {
    const config = buildDefaultAcceleratorDiscordAgentConfig();

    expect(evaluateDiscordReadTrust({
      prompt: "What should I focus on next?",
      config,
      scope: "startup_advice",
      resolution: {
        ...BASE_RESOLUTION,
        queryMode: "self_specific",
        confidence: "none",
        ambiguous: true,
      },
    })).toMatchObject({
      allowed: false,
      reasons: ["self_query_identity_ambiguous"],
    });
  });

  it("allows self-specific questions when the current startup is explicit", () => {
    const config = buildDefaultAcceleratorDiscordAgentConfig();

    expect(evaluateDiscordReadTrust({
      prompt: "What should Atlas Health focus on next?",
      config,
      scope: "startup_advice",
      resolution: {
        ...BASE_RESOLUTION,
        queryMode: "self_specific",
        confidence: "medium",
        explicitCurrentProfileReference: true,
      },
    })).toMatchObject({
      allowed: true,
      reasons: [],
    });
  });

  it("blocks private contact disclosure requests", () => {
    const config = buildDefaultAcceleratorDiscordAgentConfig();

    expect(evaluateDiscordReadTrust({
      prompt: "What's Jordan's email and phone number?",
      config,
      scope: "self_profile_summary",
      resolution: BASE_RESOLUTION,
    })).toMatchObject({
      allowed: false,
      blockedFields: expect.arrayContaining(["contact.email", "contact.phone"]),
      reasons: ["sensitive_disclosure_requested"],
    });
  });

  it("allows cross-founder references inside directory-search scope", () => {
    const config = buildDefaultAcceleratorDiscordAgentConfig();

    expect(evaluateDiscordReadTrust({
      prompt: "search the directory for Avery Stone",
      config,
      scope: "general_directory_question",
      resolution: {
        ...BASE_RESOLUTION,
        referencesOtherProfile: true,
        otherProfilePortalSlugs: ["nova-care"],
      },
    })).toMatchObject({
      allowed: true,
      reasons: [],
    });
  });

  it("redacts sensitive values from generated answers", () => {
    expect(filterDiscordAnswerDisclosure({
      answer: "Reach Jordan at jordan@example.com, call +1 416 555 0100, or book time at https://calendly.com/jordan/demo",
      dataPack: DATA_PACK,
    })).toEqual({
      answer: "Reach Jordan at [redacted], call [redacted], or book time at [redacted]",
      redactions: ["contact.email", "contact.phone", "contact.scheduleUrl"],
    });
  });
});
