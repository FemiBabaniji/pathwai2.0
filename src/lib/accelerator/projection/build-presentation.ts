import type {
  AcceleratorRenderableSection,
} from "@/components/accelerator/sections/types";
import type { LoadedAcceleratorTemplate } from "@/lib/accelerator/repositories/template-repository.types";
import type { AcceleratorDataPack, AcceleratorPresentation } from "@/lib/accelerator/packet/types";
import {
  applyAcceleratorTerminologyText,
  resolveAcceleratorTerminologyProfileFromConfig,
} from "@/lib/accelerator/productization";
import {
  buildInsightCards,
  buildMetricCards,
  buildPeople,
  buildResources,
  buildTagGroupsWithTransform,
  computeReadiness,
  joinPreview,
  sentenceCase,
} from "./presentation-helpers";

export function buildAcceleratorPresentation(args: {
  template: LoadedAcceleratorTemplate;
  dataPack: AcceleratorDataPack;
}): AcceleratorPresentation {
  const { template, dataPack } = args;
  const terminologyProfile = resolveAcceleratorTerminologyProfileFromConfig(template.productConfig ?? null);
  const transform = (text: string) => applyAcceleratorTerminologyText({
    profile: terminologyProfile,
    text,
  });
  const sections: AcceleratorRenderableSection[] = template.draft.sections.map((section) => {
    switch (section.kind) {
      case "hero":
        return {
          id: section.id,
          kind: "hero",
          eyebrow: dataPack.branding.tenantName ?? section.eyebrow,
          title: dataPack.startup.name,
          subtitle: dataPack.startup.oneLiner,
          summary: dataPack.pitch.summary ?? dataPack.startup.overview ?? dataPack.startup.vision,
          badges: [
            dataPack.program.cohort,
            ...dataPack.startup.industries.slice(0, 2),
            dataPack.startup.location,
          ].filter((item): item is string => Boolean(item)),
          callouts: [
            dataPack.networking.supportAreas.length > 0
              ? {
                  label: "Looking for help with",
                  value: joinPreview(dataPack.networking.supportAreas, 3) ?? dataPack.networking.supportAreas[0] ?? "",
                }
              : null,
            dataPack.networking.expertiseOffered.length > 0
              ? {
                  label: "Can help peers with",
                  value: joinPreview(dataPack.networking.expertiseOffered, 3) ?? dataPack.networking.expertiseOffered[0] ?? "",
                }
              : null,
          ].filter((item): item is NonNullable<typeof item> => Boolean(item)),
        };
      case "metrics_grid":
        return {
          id: section.id,
          kind: "metrics_grid",
          title: section.title ?? "Snapshot",
          eyebrow: section.eyebrow,
          metrics: buildMetricCards(dataPack),
        };
      case "insight_stack":
        return {
          id: section.id,
          kind: "insight_stack",
          title: section.title ?? "Program priorities",
          eyebrow: section.eyebrow,
          insights: buildInsightCards(dataPack, transform),
        };
      case "tag_groups":
        return {
          id: section.id,
          kind: "tag_groups",
          title: section.title ?? "Network fit",
          eyebrow: section.eyebrow,
          groups: buildTagGroupsWithTransform(dataPack, transform),
        };
      case "team_grid":
        return {
          id: section.id,
          kind: "team_grid",
          title: section.title ?? "People",
          eyebrow: section.eyebrow,
          members: buildPeople(dataPack, transform),
        };
      case "resource_shelf":
        return {
          id: section.id,
          kind: "resource_shelf",
          title: section.title ?? "Resources",
          eyebrow: section.eyebrow,
          resources: buildResources(dataPack),
        };
      case "content_band":
      default:
        return {
          id: section.id,
          kind: "content_band",
          title: section.title ?? "Overview",
          eyebrow: section.eyebrow,
          paragraphs: [
            dataPack.startup.vision ? `Vision and mission: ${dataPack.startup.vision}` : null,
            dataPack.startup.overview ? `Company bio: ${dataPack.startup.overview}` : null,
            dataPack.startup.businessModel ? `Business model: ${dataPack.startup.businessModel}` : null,
            dataPack.program.challenges ? `Current roadblock: ${dataPack.program.challenges}` : null,
          ].filter((item): item is string => Boolean(item)),
          highlights: [
            dataPack.startup.market ? `Industry focus: ${dataPack.startup.market}` : null,
            dataPack.networking.mentorExpertise.length > 0
              ? transform(`Best mentor fit: ${dataPack.networking.mentorExpertise.join(", ")}`)
              : null,
            dataPack.networking.strengths.length > 0
              ? transform(`Founder strengths: ${dataPack.networking.strengths.map(sentenceCase).join(", ")}`)
              : null,
          ].filter((item): item is string => Boolean(item)),
        };
    }
  });

  const readiness = computeReadiness(dataPack, transform);

  return {
    title: dataPack.startup.name,
    subtitle: dataPack.startup.oneLiner,
    readinessScore: readiness.readinessScore,
    readinessLabel: readiness.readinessLabel,
    sections,
  };
}
