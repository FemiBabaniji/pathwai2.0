import type {
  AcceleratorInsightCard,
  AcceleratorResourceCard,
  AcceleratorTagGroup,
  AcceleratorTeamCard,
} from "@/components/accelerator/sections/types";
import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";

function compact<T>(values: Array<T | null | undefined | false>) {
  return values.filter(Boolean) as T[];
}

export function joinPreview(values: string[], limit = 3) {
  const preview = values.slice(0, limit);
  return preview.length > 0 ? preview.join(" · ") : null;
}

export function sentenceCase(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function buildMetricCards(dataPack: AcceleratorDataPack) {
  const metrics = [...dataPack.traction.metrics];
  if (metrics.length > 0) {
    return metrics;
  }

  return compact([
    dataPack.program.cohort ? "cohort" : null,
    dataPack.startup.industries[0] ? "industry" : null,
    dataPack.startup.incorporated ? "incorporated" : null,
    dataPack.startup.externalFunding ? "funding" : null,
    dataPack.networking.learningPreference ? "learning" : null,
    dataPack.networking.workingStyle ? "working" : null,
  ]).map((label) => ({
    label:
      label === "cohort"
        ? "Cohort"
        : label === "industry"
          ? "Industry"
          : label === "incorporated"
            ? "Incorporated"
            : label === "funding"
              ? "Funding"
              : label === "learning"
                ? "Learns best through"
                : "Working style",
    value:
      label === "cohort"
        ? dataPack.program.cohort ?? ""
        : label === "industry"
          ? dataPack.startup.industries.slice(0, 2).join(", ")
          : label === "incorporated"
            ? dataPack.startup.incorporated ?? ""
            : label === "funding"
              ? dataPack.startup.externalFunding ?? ""
              : label === "learning"
                ? dataPack.networking.learningPreference ?? ""
                : dataPack.networking.workingStyle ?? "",
    context: null,
  }));
}

export function buildPeople(dataPack: AcceleratorDataPack, transform: (text: string) => string) {
  const people: AcceleratorTeamCard[] = [];
  if (dataPack.founder.name) {
    people.push({
      name: dataPack.founder.name,
      role: dataPack.founder.role ?? transform("Founder"),
      bio: dataPack.founder.bio,
      location: dataPack.founder.location,
      link: dataPack.founder.link,
    });
  }

  return [
    ...people,
    ...dataPack.team.founders,
    ...dataPack.team.members,
    ...dataPack.team.advisors.map((advisor) => ({
      ...advisor,
      role: advisor.role || "Advisor",
    })),
  ];
}

export function buildResources(dataPack: AcceleratorDataPack) {
  const deckResources = dataPack.documents.deck ? [dataPack.documents.deck] : [];
  const implicitResources: AcceleratorResourceCard[] = compact([
    dataPack.startup.website ? "website" : null,
    dataPack.startup.demoUrl ? "demo" : null,
  ]).map((kind) => ({
    label: kind === "website" ? "Website" : "Demo",
    description: kind === "website" ? "Public company website" : "Product walkthrough or demo",
    href: kind === "website" ? dataPack.startup.website : dataPack.startup.demoUrl,
    kind: "link",
  }));

  return [...deckResources, ...dataPack.documents.resources, ...implicitResources];
}

export function buildInsightCards(
  dataPack: AcceleratorDataPack,
  transform: (text: string) => string,
): AcceleratorInsightCard[] {
  return compact<AcceleratorInsightCard>([
    dataPack.program.goals.length > 0
      ? {
          title: transform("Top goals for this program"),
          body: dataPack.program.goals.join(" | "),
        }
      : null,
    dataPack.program.milestones.length > 0
      ? {
          title: transform("Milestones through the cohort"),
          body: dataPack.program.milestones.join(" | "),
        }
      : null,
    dataPack.networking.biggestHurdle
      ? {
          title: transform("Current biggest hurdle"),
          body: dataPack.networking.biggestHurdle,
        }
      : null,
    dataPack.program.successDefinition
      ? {
          title: transform("What success by October looks like"),
          body: dataPack.program.successDefinition,
        }
      : null,
    dataPack.program.expectations
      ? {
          title: transform("What they want from the community"),
          body: dataPack.program.expectations,
        }
      : null,
  ]);
}

export function buildTagGroupsWithTransform(
  dataPack: AcceleratorDataPack,
  transform: (text: string) => string,
): AcceleratorTagGroup[] {
  return compact<AcceleratorTagGroup>([
    dataPack.networking.supportAreas.length > 0
      ? {
          title: "Needs help with",
          description: dataPack.networking.resourceGaps ?? dataPack.networking.learningPreference,
          tags: dataPack.networking.supportAreas,
        }
      : null,
    dataPack.networking.expertiseOffered.length > 0
      ? {
          title: transform("Can help other founders with"),
          description: dataPack.networking.giveHelpStyle,
          tags: dataPack.networking.expertiseOffered,
        }
      : null,
    dataPack.networking.peerTopics.length > 0
      ? {
          title: "Happy to chat about",
          description: dataPack.networking.feedbackApproach,
          tags: dataPack.networking.peerTopics,
        }
      : null,
    dataPack.networking.qualitiesSought.length > 0
      ? {
          title: "Best-fit introductions",
          description: dataPack.networking.qualitiesContext,
          tags: dataPack.networking.qualitiesSought,
        }
      : null,
    dataPack.networking.currentTools.length > 0
      ? {
          title: "Current stack",
          description: transform("Tools already in rotation across the startup."),
          tags: dataPack.networking.currentTools,
        }
      : null,
  ]);
}

export function computeReadiness(dataPack: AcceleratorDataPack, transform: (text: string) => string) {
  const checks = [
    Boolean(dataPack.startup.name),
    Boolean(dataPack.startup.oneLiner),
    Boolean(dataPack.founder.bio),
    buildMetricCards(dataPack).length > 0,
    buildInsightCards(dataPack, transform).length > 1,
    buildTagGroupsWithTransform(dataPack, transform).length > 1,
    buildResources(dataPack).length > 0,
  ];
  const completed = checks.filter(Boolean).length;
  const readinessScore = Math.round((completed / checks.length) * 100);

  return {
    readinessScore,
    readinessLabel:
      readinessScore >= 85
        ? transform("Network-ready")
        : readinessScore >= 55
          ? transform("Profile growing")
          : transform("Needs more signal"),
  };
}
