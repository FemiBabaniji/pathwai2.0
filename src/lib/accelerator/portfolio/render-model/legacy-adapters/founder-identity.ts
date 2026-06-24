import type { BfnPortfolioViewModel } from "@/components/accelerator/shell/bfn-view-model";
import type { PortfolioLabeledValue } from "@/lib/accelerator/portfolio/schema";
import { getPortfolioWidgetDefinition } from "@/lib/accelerator/portfolio/widget-definitions";
import { buildPortfolioDropdownPrompt } from "@/lib/accelerator/portfolio/quality-signals";
import { getPortfolioLayoutOrder } from "@/lib/accelerator/portfolio/widget-layout";
import { resolveAcceleratorDocumentsFilterSystemFromConfig } from "@/lib/accelerator/productization/document-filter-system";
import { compact, compactCopy, clampPercent } from "../helpers";
import { buildFounderIdentityQuality } from "../quality/bfn";
import type { FounderIdentityRenderEntry } from "../types";

export function buildFounderIdentityEntryFromViewModel(args: {
  viewModel: BfnPortfolioViewModel;
}) : FounderIdentityRenderEntry {
  const definition = getPortfolioWidgetDefinition("founder_identity");
  const founder = args.viewModel.founder;
  const detailRows: PortfolioLabeledValue[] = [
    {
      label: "Role",
      value: founder.title || "Founder",
      sourceLabel: "Founder intake",
    },
    {
      label: "Location",
      value: founder.location || "No location shared yet.",
      sourceLabel: "Founder intake",
    },
    {
      label: "Summary",
      value: compactCopy(founder.summary, 96) || "No founder summary published yet.",
      sourceLabel: "Founder intake",
    },
  ];
  const quality = buildFounderIdentityQuality({
    location: founder.location,
    summary: founder.summary,
    socialsCount: founder.socials.length,
    sources: {
      location: { source: "founder_intake", updatedAt: null },
      summary: { source: "founder_intake", updatedAt: null },
      socials: { source: "founder_intake", updatedAt: null },
    },
  });
  const stageMetric = args.viewModel.metrics.find((metric) => metric.label.toLowerCase() === "stage")?.value ?? null;
  const heroMetrics = compact([
    stageMetric
      ? { label: "Stage", value: stageMetric }
      : null,
    args.viewModel.venture.industry[0]
      ? { label: "Focus", value: args.viewModel.venture.industry[0] }
      : null,
    args.viewModel.venture.teamSize
      ? { label: "Team Size", value: args.viewModel.venture.teamSize }
      : null,
  ]);

  return {
    id: "founder_identity",
    slot: "hero",
    order: getPortfolioLayoutOrder("founder_identity"),
    defaultState: {
      eyebrow: definition.surfaces.default.title,
      title: "Founder identity",
      founderName: founder.name,
      founderTitle: founder.title || "Founder",
      startupName: args.viewModel.venture.name,
      location: founder.location,
      cohort: founder.cohort,
      summary: compactCopy(founder.summary, 132) || null,
      imageUrl: founder.imageUrl,
      initials: founder.initials,
      identityGradientKey: founder.identityGradientKey,
      tenantLogoUrl: args.viewModel.meta?.tenantLogoUrl ?? null,
      socials: founder.socials,
      contactItems: args.viewModel.contact,
      heroMetrics,
      confidenceLabel: quality.confidenceLabel,
      confidenceSummary: quality.completenessLabel,
      confidencePercent: clampPercent(args.viewModel.meta?.readinessScore ?? 72),
      completenessLabel: quality.completenessLabel,
      portalHref: null,
      quality,
    },
    dropdownState: {
      eyebrow: definition.surfaces.dropdown.title,
      title: "Founder identity overview",
      detailRows,
      prompt: buildPortfolioDropdownPrompt({
        quality,
        fallbackPrompt: "Identity stays glanceable up front while role, context, and provenance expand here.",
      }),
      socials: founder.socials,
      quality,
    },
    drilldownState: {
      eyebrow: definition.surfaces.drilldown.title,
      title: "Founder identity detail",
      summary: compactCopy(founder.summary, 160) || "Founder identity and public profile context.",
      sections: [
        { label: "Name", values: [founder.name], sourceLabel: "Founder intake" },
        { label: "Role + venture", values: [founder.title || "Founder"], sourceLabel: "Founder intake" },
        { label: "Location", values: [founder.location || "No location shared yet."], sourceLabel: "Founder intake" },
        { label: "Founder summary", values: [founder.summary || "No founder summary published yet."], sourceLabel: "Founder intake" },
        {
          label: "Social profiles",
          values: founder.socials.length > 0 ? founder.socials.map((social) => social.href) : ["No social profiles published yet."],
          sourceLabel: "Founder intake",
        },
      ],
      editingNotes: ["This legacy builder is kept only as a fallback for tests and transitional call sites."],
      provenanceNotes: ["Founder identity fields currently default to founder-intake provenance in the legacy builder."],
      imageUrl: founder.imageUrl,
      initials: founder.initials,
      socials: founder.socials,
      quality,
    },
  };
}
