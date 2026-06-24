import type { AcceleratorResourceCard } from "@/components/accelerator/sections/types";
import { isLowSignalFounderIntakeValue } from "./quality";
import {
  buildHandleResources,
  compact,
  findPrimaryLink,
  firstNonEmptyArray,
  firstNonEmptyString,
  humanizeBooleanLike,
  joinName,
  readMetricCards,
  readResources,
  readTeamCards,
  summarizeLocation,
} from "./mapping-helpers";
import {
  FOUNDER_INTAKE_REQUIRED_KEYS,
  type AcceleratorIntakePayload,
} from "./mapping-definitions";

export {
  APPAREL_SIZE_OPTIONS,
  FOUNDER_INTAKE_REQUIRED_KEYS,
  FOUNDER_SUPPORT_AREA_OPTIONS,
  REVENUE_STATUS_OPTIONS,
  STARTUP_STAGE_OPTIONS,
} from "./mapping-definitions";
export type {
  AcceleratorIntakePayload,
  FounderIntakeRequiredKey,
} from "./mapping-definitions";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function isFilledIntakeValue(value: unknown): boolean {
  if (typeof value === "string") return value.trim().length > 0;
  if (Array.isArray(value)) return value.some((entry) => isFilledIntakeValue(entry));
  return value !== undefined && value !== null;
}

export function listMissingFounderIntakeFields(payload: Record<string, unknown>) {
  return FOUNDER_INTAKE_REQUIRED_KEYS.filter((key) => !isFilledIntakeValue(payload[key]));
}

export function listLowSignalFounderIntakeFields(payload: Record<string, unknown>) {
  return FOUNDER_INTAKE_REQUIRED_KEYS.filter((key) => isLowSignalFounderIntakeValue(payload[key]));
}

export function mapAcceleratorIntakePayloadToPatch(payload: AcceleratorIntakePayload) {
  const founderName = firstNonEmptyString(
    payload.founderName,
    joinName([readString(payload.firstName), readString(payload.lastName)]),
  );
  const startupName = firstNonEmptyString(payload.startupName, payload.companyName) ?? "Startup";
  const companyWebsite = firstNonEmptyString(payload.website, payload.companyWebsite);
  const companySocials = firstNonEmptyArray(payload.companySocialMediaHandles);
  const founderSocials = firstNonEmptyArray(payload.founderLink, payload.personalSocialMediaHandles);
  const industries = firstNonEmptyArray(payload.industryAffiliation);
  const goals = firstNonEmptyArray(payload.topGoals);
  const milestones = firstNonEmptyArray(payload.milestones);
  const openToSelections = firstNonEmptyArray(payload.openToSelections, payload.openTo);
  const supportAreas = firstNonEmptyArray(payload.supportRanking);
  const supportQuestions = firstNonEmptyArray(payload.supportQuestions);
  const mentorExpertise = firstNonEmptyArray(payload.mentorExpertiseNeeded);
  const strengths = firstNonEmptyArray(payload.founderStrengths);
  const growthAreas = firstNonEmptyArray(payload.founderGrowthAreas, payload.founderStrengthsAndGaps);
  const expertiseOffered = firstNonEmptyArray(payload.expertiseAreas);
  const peerTopics = firstNonEmptyArray(payload.peerAdviceTopics);
  const qualitiesSought = firstNonEmptyArray(payload.founderQualitiesSought);
  const personalDevelopmentGoals = firstNonEmptyArray(payload.personalDevelopmentGoals);
  const currentTools = firstNonEmptyArray(payload.currentTools);
  const deckUrl = readString(payload.deckUrl);
  const deckLabel = readString(payload.deckLabel) ?? "Pitch deck";

  return {
    founder: {
      name: founderName,
      email: firstNonEmptyString(payload.founderEmail, payload.email),
      phone: firstNonEmptyString(payload.contactPhoneNumber),
      role: readString(payload.founderRole) ?? "Founder",
      bio: firstNonEmptyString(payload.founderBio),
      location: firstNonEmptyString(payload.founderLocation, summarizeLocation(payload.mailingAddress)),
      link: firstNonEmptyString(payload.founderLink, findPrimaryLink(founderSocials)),
    },
    startup: {
      name: startupName,
      companyName: readString(payload.companyName),
      oneLiner: firstNonEmptyString(payload.oneLiner, payload.companyBioElevatorPitch),
      overview: firstNonEmptyString(payload.overview, payload.companyVisionMission),
      problem: readString(payload.problem),
      solution: readString(payload.solution),
      market: firstNonEmptyString(payload.market, industries.join(", ")),
      stage: firstNonEmptyString(payload.startupStage, payload.stage),
      location: firstNonEmptyString(payload.location, summarizeLocation(payload.startupMailingAddress)),
      founded: readString(payload.founded),
      teamSize: readString(payload.teamSize),
      website: companyWebsite,
      demoUrl: firstNonEmptyString(payload.demoUrl),
      vision: readString(payload.companyVisionMission),
      businessModel: readString(payload.businessModel),
      industries,
      socialHandles: companySocials,
      incorporated: humanizeBooleanLike(payload.incorporated),
      externalFunding: humanizeBooleanLike(payload.externalFunding) ?? readString(payload.externalFunding),
    },
    pitch: {
      summary: firstNonEmptyString(payload.pitchSummary, payload.programExpectations, payload.successfulProgramExperience),
      ask: firstNonEmptyString(payload.ask, payload.mentorExpertiseNeeded, payload.resourceGaps),
      deckSummary: deckUrl ? `Primary deck available at ${deckUrl}` : null,
    },
    traction: {
      summary: firstNonEmptyString(payload.traction),
      revenueStatus: firstNonEmptyString(payload.revenueStatus),
      metrics: readMetricCards(payload.metrics),
    },
    program: {
      cohort: readString(payload.cohortAcceptedInto),
      goals,
      milestones,
      challenges: readString(payload.challenges),
      successDefinition: readString(payload.successfulProgramExperience),
      expectations: readString(payload.programExpectations),
    },
    networking: {
      openTo: openToSelections,
      supportAreas,
      supportQuestions,
      biggestHurdle: readString(payload.biggestHurdle),
      mentorExpertise,
      learningPreference: readString(payload.learningPreference),
      resourceGaps: readString(payload.resourceGaps),
      strengths,
      growthAreas,
      expertiseOffered,
      peerTopics,
      giveHelpStyle: readString(payload.giveHelpStyle),
      qualitiesSought,
      qualitiesContext: readString(payload.founderQualitiesDetails),
      workingStyle: readString(payload.workingStyle),
      personalDevelopmentGoals,
      feedbackApproach: readString(payload.feedbackApproach),
      currentTools,
    },
    team: {
      founders: readTeamCards(payload.founders),
      members: readTeamCards(payload.teamMembers),
      advisors: readTeamCards(payload.advisors),
    },
    documents: {
      deck: deckUrl
        ? {
            label: deckLabel,
            href: deckUrl,
            kind: "deck" as const,
          }
        : null,
      resources: [
        ...readResources(payload.resources),
        ...buildHandleResources({
          value: companySocials,
          labelPrefix: "Company social",
          description: "Startup social or community channel",
        }),
        ...buildHandleResources({
          value: founderSocials,
          labelPrefix: "Founder link",
          description: "Founder social or networking profile",
        }),
        ...compact<AcceleratorResourceCard>([
          companyWebsite
            ? {
                label: "Company website",
                description: "Public company website",
                href: companyWebsite,
                kind: "link",
              }
            : null,
          readString(payload.demoUrl)
            ? {
                label: "Product demo",
                description: "Walkthrough or product demo link",
                href: readString(payload.demoUrl),
                kind: "link",
              }
            : null,
        ]),
      ],
    },
  };
}
