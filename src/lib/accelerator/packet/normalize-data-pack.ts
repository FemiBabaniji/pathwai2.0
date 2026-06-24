import {
  readMeaningfulString,
  readMeaningfulStringArray,
} from "@/lib/accelerator/intake/quality";
import { normalizeFounderBackgroundEntries } from "@/lib/accelerator/founder-background";
import type {
  AcceleratorBrandingContext,
  AcceleratorDataPack,
  AcceleratorFleetContext,
  AcceleratorFounderProfile,
  AcceleratorNetworkingProfile,
  AcceleratorPitchProfile,
  AcceleratorProgramProfile,
  AcceleratorStartupProfile,
  AcceleratorTractionProfile,
} from "./types";
import {
  normalizeConflictMarkers,
  normalizeContextLedger,
  normalizeDocuments,
  normalizeQuestionnaires,
  normalizeTeamCards,
} from "./normalize-data-pack-helpers";

type JsonObject = Record<string, unknown>;

function asRecord(value: unknown): JsonObject {
  return value && typeof value === "object" && !Array.isArray(value)
    ? { ...(value as JsonObject) }
    : {};
}

function readString(value: unknown): string | null {
  return readMeaningfulString(value);
}

function readStringArray(value: unknown) {
  return readMeaningfulStringArray(value);
}

function normalizeFounder(value: unknown): AcceleratorFounderProfile {
  const record = asRecord(value);
  return {
    name: readString(record.name),
    role: readString(record.role),
    email: readString(record.email),
    phone: readString(record.phone),
    bio: readString(record.bio),
    experience: normalizeFounderBackgroundEntries(record.experience),
    education: normalizeFounderBackgroundEntries(record.education),
    location: readString(record.location),
    link: readString(record.link) ?? readString(record.linkedin) ?? readString(record.website),
    imageUrl: readString(record.imageUrl) ?? readString(record.image_url),
    identityGradientKey: readString(record.identityGradientKey) ?? readString(record.identity_gradient_key),
  };
}

function normalizeStartup(value: unknown, fallbackName: string): AcceleratorStartupProfile {
  const record = asRecord(value);
  return {
    name: readString(record.name) ?? fallbackName,
    companyName: readString(record.companyName) ?? readString(record.company_name),
    oneLiner: readString(record.oneLiner) ?? readString(record.one_liner),
    overview: readString(record.overview) ?? readString(record.description),
    problem: readString(record.problem),
    solution: readString(record.solution),
    market: readString(record.market),
    stage: readString(record.stage),
    location: readString(record.location),
    founded: readString(record.founded),
    teamSize: readString(record.teamSize) ?? readString(record.team_size),
    website: readString(record.website),
    demoUrl: readString(record.demoUrl) ?? readString(record.demo_url),
    logoUrl: readString(record.logoUrl) ?? readString(record.logo_url),
    vision: readString(record.vision) ?? readString(record.mission),
    businessModel: readString(record.businessModel) ?? readString(record.business_model),
    industries: readStringArray(record.industries),
    socialHandles: readStringArray(record.socialHandles ?? record.social_handles),
    incorporated: readString(record.incorporated),
    externalFunding: readString(record.externalFunding) ?? readString(record.external_funding),
  };
}

function normalizePitch(value: unknown): AcceleratorPitchProfile {
  const record = asRecord(value);
  return {
    summary: readString(record.summary),
    ask: readString(record.ask),
    deckSummary: readString(record.deckSummary) ?? readString(record.deck_summary),
  };
}

function normalizeTraction(value: unknown): AcceleratorTractionProfile {
  const record = asRecord(value);
  const metrics = Array.isArray(record.metrics)
    ? record.metrics
        .map((entry) => asRecord(entry))
        .map((entry) => ({
          label: readString(entry.label) ?? "",
          value: readString(entry.value) ?? "",
          context: readString(entry.context),
        }))
        .filter((entry) => entry.label.length > 0 && entry.value.length > 0)
    : [];

  return {
    summary: readString(record.summary) ?? readString(record.traction) ?? readString(record.traction_summary),
    revenueStatus: readString(record.revenueStatus) ?? readString(record.revenue_status),
    metrics,
  };
}

function normalizeProgram(value: unknown): AcceleratorProgramProfile {
  const record = asRecord(value);
  return {
    cohort: readString(record.cohort),
    goals: readStringArray(record.goals),
    milestones: readStringArray(record.milestones),
    challenges: readString(record.challenges),
    successDefinition: readString(record.successDefinition) ?? readString(record.success_definition),
    expectations: readString(record.expectations),
  };
}

function normalizeNetworking(value: unknown): AcceleratorNetworkingProfile {
  const record = asRecord(value);
  return {
    openTo: readStringArray(record.openTo ?? record.open_to),
    supportAreas: readStringArray(record.supportAreas ?? record.support_areas),
    supportQuestions: readStringArray(record.supportQuestions ?? record.support_questions),
    biggestHurdle: readString(record.biggestHurdle) ?? readString(record.biggest_hurdle),
    mentorExpertise: readStringArray(record.mentorExpertise ?? record.mentor_expertise),
    learningPreference: readString(record.learningPreference) ?? readString(record.learning_preference),
    resourceGaps: readString(record.resourceGaps) ?? readString(record.resource_gaps),
    strengths: readStringArray(record.strengths),
    growthAreas: readStringArray(record.growthAreas ?? record.growth_areas),
    expertiseOffered: readStringArray(record.expertiseOffered ?? record.expertise_offered),
    peerTopics: readStringArray(record.peerTopics ?? record.peer_topics),
    giveHelpStyle: readString(record.giveHelpStyle) ?? readString(record.give_help_style),
    qualitiesSought: readStringArray(record.qualitiesSought ?? record.qualities_sought),
    qualitiesContext: readString(record.qualitiesContext) ?? readString(record.qualities_context),
    workingStyle: readString(record.workingStyle) ?? readString(record.working_style),
    personalDevelopmentGoals: readStringArray(record.personalDevelopmentGoals ?? record.personal_development_goals),
    feedbackApproach: readString(record.feedbackApproach) ?? readString(record.feedback_approach),
    currentTools: readStringArray(record.currentTools ?? record.current_tools),
  };
}

function normalizeFleet(value: unknown): AcceleratorFleetContext {
  const record = asRecord(value);
  return {
    id: readString(record.id),
    slug: readString(record.slug),
    name: readString(record.name),
    cohort: readString(record.cohort),
    program: readString(record.program),
  };
}

function normalizeBranding(value: unknown): AcceleratorBrandingContext {
  const record = asRecord(value);
  return {
    tenantName: readString(record.tenantName) ?? readString(record.tenant_name),
    accentColor: readString(record.accentColor) ?? readString(record.accent_color),
    logoUrl: readString(record.logoUrl) ?? readString(record.logo_url),
  };
}

export function normalizeAcceleratorDataPack(value: unknown, fallbackName = "Startup"): AcceleratorDataPack {
  const record = asRecord(value);
  const conflictMarkers = normalizeConflictMarkers(record.conflictMarkers);
  return {
    founder: normalizeFounder(record.founder),
    startup: normalizeStartup(record.startup, fallbackName),
    pitch: normalizePitch(record.pitch),
    traction: normalizeTraction(record.traction),
    program: normalizeProgram(record.program),
    networking: normalizeNetworking(record.networking),
    team: {
      founders: normalizeTeamCards(asRecord(record.team).founders),
      members: normalizeTeamCards(asRecord(record.team).members ?? asRecord(record.team).team),
      advisors: normalizeTeamCards(asRecord(record.team).advisors),
    },
    documents: normalizeDocuments(record.documents),
    fleet: normalizeFleet(record.fleet),
    branding: normalizeBranding(record.branding),
    questionnaires: normalizeQuestionnaires(record.questionnaires),
    contextLedger: normalizeContextLedger(record.contextLedger),
    ...(conflictMarkers.length > 0 ? { conflictMarkers } : {}),
  };
}
