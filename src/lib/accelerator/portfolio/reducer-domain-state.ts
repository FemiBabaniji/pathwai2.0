import { defaultFounderOpenToDescription } from "@/lib/accelerator/open-to";
import type { AcceleratorDataPack, AcceleratorPresentation } from "@/lib/accelerator/packet/types";
import {
  createSourcedValue,
  type PortfolioDomainState,
  type PortfolioLink,
} from "./schema";
import {
  getPortfolioFieldProvenance,
  type PortfolioStoredState,
} from "./provenance";

function compact<T>(values: Array<T | null | undefined | false>) {
  return values.filter(Boolean) as T[];
}

function pickSocialKind(href: string): PortfolioLink["kind"] {
  const normalized = href.toLowerCase();
  if (normalized.includes("linkedin")) return "linkedin";
  if (normalized.includes("instagram")) return "instagram";
  if (normalized.includes("twitter") || normalized.includes("x.com")) return "twitter";
  return "link";
}

function buildIdentitySocials(dataPack: AcceleratorDataPack) {
  const links = compact<string>([
    dataPack.founder.link,
    ...dataPack.startup.socialHandles,
  ]);

  return links.map((href, index) => ({
    kind: pickSocialKind(href),
    href,
    label: index === 0 && href === dataPack.founder.link ? "Founder profile" : `Social ${index + 1}`,
  })) satisfies PortfolioLink[];
}

function sourceValue<T>(
  storedState: PortfolioStoredState | null | undefined,
  path: string,
  value: T,
) {
  const provenance = getPortfolioFieldProvenance({
    storedState,
    path,
  });

  return {
    ...createSourcedValue(value, provenance.source, provenance.updatedAt),
    confidence: provenance.confidence ?? null,
    eventId: provenance.eventId ?? null,
  };
}

export function buildPortfolioDomainState(args: {
  dataPack: AcceleratorDataPack;
  presentation: AcceleratorPresentation;
  storedState?: PortfolioStoredState | null;
}): PortfolioDomainState {
  const storedState = args.storedState ?? null;
  const { dataPack, presentation } = args;

  return {
    identity: {
      name: sourceValue(storedState, "identity.name", dataPack.founder.name),
      role: sourceValue(storedState, "identity.role", dataPack.founder.role),
      location: sourceValue(storedState, "identity.location", dataPack.founder.location ?? dataPack.startup.location),
      summary: sourceValue(storedState, "identity.summary", dataPack.pitch.summary ?? dataPack.startup.overview ?? dataPack.startup.vision),
      primaryLink: sourceValue(storedState, "identity.primaryLink", dataPack.founder.link ?? dataPack.startup.website),
      socials: sourceValue(storedState, "identity.socials", buildIdentitySocials(dataPack)),
    },
    snapshot: {
      bio: sourceValue(storedState, "snapshot.bio", dataPack.founder.bio),
      strengths: sourceValue(storedState, "snapshot.strengths", dataPack.networking.strengths),
      growthAreas: sourceValue(storedState, "snapshot.growthAreas", dataPack.networking.growthAreas),
    },
    venture: {
      startupName: sourceValue(storedState, "venture.startupName", dataPack.startup.name),
      oneLiner: sourceValue(storedState, "venture.oneLiner", dataPack.startup.oneLiner ?? dataPack.startup.overview),
      industries: sourceValue(storedState, "venture.industries", dataPack.startup.industries),
      businessModel: sourceValue(storedState, "venture.businessModel", dataPack.startup.businessModel),
      stage: sourceValue(storedState, "venture.stage", dataPack.startup.stage),
      revenueStatus: sourceValue(storedState, "venture.revenueStatus", dataPack.traction.revenueStatus),
    },
    program: {
      cohort: sourceValue(storedState, "program.cohort", dataPack.program.cohort),
      goals: sourceValue(storedState, "program.goals", dataPack.program.goals),
      milestones: sourceValue(storedState, "program.milestones", dataPack.program.milestones),
      successDefinition: sourceValue(storedState, "program.successDefinition", dataPack.program.successDefinition),
      expectations: sourceValue(storedState, "program.expectations", dataPack.program.expectations),
    },
    networkIntent: {
      openTo: sourceValue(storedState, "networkIntent.openTo", dataPack.networking.openTo),
      supportAreas: sourceValue(storedState, "networkIntent.supportAreas", dataPack.networking.supportAreas),
      supportQuestions: sourceValue(storedState, "networkIntent.supportQuestions", dataPack.networking.supportQuestions),
      mentorExpertise: sourceValue(storedState, "networkIntent.mentorExpertise", dataPack.networking.mentorExpertise),
      qualitiesSought: sourceValue(storedState, "networkIntent.qualitiesSought", dataPack.networking.qualitiesSought),
      qualitiesContext: sourceValue(storedState, "networkIntent.qualitiesContext", dataPack.networking.qualitiesContext),
      personalDevelopmentGoals: sourceValue(storedState, "networkIntent.personalDevelopmentGoals", dataPack.networking.personalDevelopmentGoals),
    },
    contact: {
      email: sourceValue(storedState, "contact.email", dataPack.founder.email),
      phone: sourceValue(storedState, "contact.phone", dataPack.founder.phone),
      website: sourceValue(storedState, "contact.website", dataPack.startup.website),
      scheduleUrl: sourceValue(storedState, "contact.scheduleUrl", dataPack.startup.demoUrl),
    },
    logistics: {
      priorPrograms: sourceValue(storedState, "logistics.priorPrograms", null),
      availability: sourceValue(storedState, "logistics.availability", {}),
      accessibility: sourceValue(storedState, "logistics.accessibility", {}),
      wellbeingSupport: sourceValue(storedState, "logistics.wellbeingSupport", null),
    },
    meta: {
      latestActivity: storedState?.latestActivity ?? [],
      readiness: {
        score: presentation.readinessScore,
        label: presentation.readinessLabel,
      },
    },
  };
}

export function buildPhaseOneOpenToItems(domainState: PortfolioDomainState) {
  const openTo = domainState.networkIntent.openTo.value;
  if (openTo.length > 0) {
    return openTo.slice(0, 4).map((item) => ({
      title: item,
      body: defaultFounderOpenToDescription(item),
      sourcePath: "networkIntent.openTo",
      sourceLabel: domainState.networkIntent.openTo.source,
    }));
  }

  const fallback = compact([
    domainState.networkIntent.supportAreas.value[0]
      ? {
          title: domainState.networkIntent.supportAreas.value[0],
          body: domainState.networkIntent.supportQuestions.value[0] ?? "Looking for practical support in this area during the cohort.",
          sourcePath: "networkIntent.supportAreas",
          sourceLabel: domainState.networkIntent.supportAreas.source,
        }
      : null,
    domainState.networkIntent.mentorExpertise.value[0]
      ? {
          title: domainState.networkIntent.mentorExpertise.value[0],
          body: "Would benefit from a mentor or advisor with direct experience here.",
          sourcePath: "networkIntent.mentorExpertise",
          sourceLabel: domainState.networkIntent.mentorExpertise.source,
        }
      : null,
    domainState.networkIntent.qualitiesSought.value[0]
      ? {
          title: domainState.networkIntent.qualitiesSought.value[0],
          body: domainState.networkIntent.qualitiesContext.value ?? "Open to aligned introductions and collaborative conversations.",
          sourcePath: "networkIntent.qualitiesSought",
          sourceLabel: domainState.networkIntent.qualitiesSought.source,
        }
      : null,
    domainState.networkIntent.personalDevelopmentGoals.value[0]
      ? {
          title: domainState.networkIntent.personalDevelopmentGoals.value[0],
          body: "An active founder-development theme for this stage of the program.",
          sourcePath: "networkIntent.personalDevelopmentGoals",
          sourceLabel: domainState.networkIntent.personalDevelopmentGoals.source,
        }
      : null,
  ]);

  return fallback.slice(0, 4);
}
