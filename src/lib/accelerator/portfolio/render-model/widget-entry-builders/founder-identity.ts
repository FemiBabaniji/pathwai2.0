import type { AcceleratorDataPack, AcceleratorPresentation } from "@/lib/accelerator/packet/types";
import type { ResolvedAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/schema";
import type { AcceleratorDocumentsFilterSystem } from "@/lib/accelerator/productization/document-filter-types";
import type { BfnPortfolioViewModel } from "@/components/accelerator/shell/bfn-view-model";
import type { PortfolioLabeledValue } from "@/lib/accelerator/portfolio/schema";
import type { PortfolioStoredState } from "@/lib/accelerator/portfolio/provenance-types";
import { getPortfolioWidgetDefinition } from "@/lib/accelerator/portfolio/widget-definitions";
import { buildPortfolioDropdownPrompt } from "@/lib/accelerator/portfolio/quality-signals";
import { buildPortfolioDomainState } from "@/lib/accelerator/portfolio/reducer";
import { getPortfolioLayoutOrder } from "@/lib/accelerator/portfolio/widget-layout";
import { buildAcceleratorPortalHref } from "@/lib/accelerator/preview";
import { resolveAcceleratorFounderImageUrl } from "@/lib/accelerator/founder-image";
import { resolveAcceleratorDocumentsFilterSystemFromConfig } from "@/lib/accelerator/productization/document-filter-system";
import { compact, compactCopy, sourceLabel, initialsFromName, normalizeBfnSocialKind, buildFounderRoleLine, buildMetricRowsFromState, clampPercent, buildGoalRowsFromState, buildContactItemsFromState } from "../helpers";
import { buildDocumentsFromPacket, buildWebsiteAssetFromPacket, findIntroVideoResource, isVideoUrl, normalizeVideoProviderLabel, toEmbedVideoUrl } from "../asset-query";
import { buildDocumentsExplorerModelFromItems } from "../document-query";
import { buildLatestActivityItems } from "../latest-activity-query";
import { buildContactQuality, buildDocumentsQuality, buildFounderIdentityQuality, buildIntroVideoQuality, buildLatestActivityQuality, buildMetricStripQuality, buildProgramGoalsQuality, buildVentureWebsiteQuality } from "../quality/bfn";
import type { ContactRenderEntry, DocumentsExplorerFilterId, DocumentsRenderEntry, FounderIdentityRenderEntry, IntroVideoRenderEntry, LatestActivityRenderEntry, MetricStripRenderEntry, ProgramGoalsRenderEntry, VentureWebsiteRenderEntry } from "../types";

export function buildFounderIdentityEntry(args: {
  dataPack: AcceleratorDataPack;
  presentation: AcceleratorPresentation;
  portfolioState?: PortfolioStoredState | null;
}) : FounderIdentityRenderEntry {
  const definition = getPortfolioWidgetDefinition("founder_identity");
  const state = buildPortfolioDomainState({
    dataPack: args.dataPack,
    presentation: args.presentation,
    storedState: args.portfolioState,
  });
  const founderName = state.identity.name.value ?? state.venture.startupName.value ?? "Founder";
  const socials = state.identity.socials.value.map((link) => ({
    label: link.label,
    href: link.href,
    kind: normalizeBfnSocialKind(link.kind),
  })) satisfies BfnPortfolioViewModel["founder"]["socials"];
  const focusValue = compact([
    state.venture.industries.value[0],
    args.dataPack.startup.market,
  ]).find(Boolean) ?? null;
  const contactItems = buildContactItemsFromState({
    email: state.contact.email.value,
    phone: state.contact.phone.value,
    website: state.contact.website.value,
    scheduleUrl: state.contact.scheduleUrl.value,
  });
  const heroMetrics = compact([
    state.venture.stage.value
      ? { label: "Stage", value: state.venture.stage.value }
      : null,
    focusValue
      ? { label: "Focus", value: focusValue }
      : null,
    args.dataPack.startup.teamSize
      ? { label: "Team Size", value: args.dataPack.startup.teamSize }
      : null,
  ]);
  const startupName = state.venture.startupName.value ?? args.dataPack.startup.name ?? null;
  const portalHref = args.dataPack.fleet.slug
    ? buildAcceleratorPortalHref({
        portalSlug: args.dataPack.fleet.slug,
      })
    : null;
  const detailRows: PortfolioLabeledValue[] = [
    {
      label: "Role",
      value: buildFounderRoleLine({
        founderRole: state.identity.role.value,
        startupName: state.venture.startupName.value,
      }),
      sourceLabel: sourceLabel(state.identity.role),
    },
    {
      label: "Location",
      value: state.identity.location.value || "No location shared yet.",
      sourceLabel: sourceLabel(state.identity.location),
    },
    {
      label: "Summary",
      value: compactCopy(state.identity.summary.value, 96) || "No founder summary published yet.",
      sourceLabel: sourceLabel(state.identity.summary),
    },
  ];
  const quality = buildFounderIdentityQuality({
    location: state.identity.location.value,
    summary: state.identity.summary.value,
    socialsCount: socials.length,
    sources: {
      location: state.identity.location,
      summary: state.identity.summary,
      socials: state.identity.socials,
    },
  });

  return {
    id: "founder_identity",
    slot: "hero",
    order: getPortfolioLayoutOrder("founder_identity"),
    defaultState: {
      eyebrow: definition.surfaces.default.title,
      title: "Founder identity",
      founderName,
      founderTitle: buildFounderRoleLine({
        founderRole: state.identity.role.value,
        startupName: state.venture.startupName.value,
      }),
      startupName,
      location: state.identity.location.value ?? args.dataPack.startup.location,
      cohort: state.program.cohort.value,
      summary: compactCopy(state.identity.summary.value, 132) || null,
      imageUrl: resolveAcceleratorFounderImageUrl(args.dataPack),
      initials: initialsFromName(founderName),
      identityGradientKey: args.dataPack.founder.identityGradientKey,
      tenantLogoUrl: args.dataPack.branding.logoUrl,
      socials,
      contactItems,
      heroMetrics,
      confidenceLabel: quality.confidenceLabel,
      confidenceSummary: quality.completenessLabel,
      confidencePercent: clampPercent(state.meta.readiness.score),
      completenessLabel: quality.completenessLabel,
      portalHref,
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
      socials,
      quality,
    },
    drilldownState: {
      eyebrow: definition.surfaces.drilldown.title,
      title: "Founder identity detail",
      summary: compactCopy(state.identity.summary.value, 160) || "Founder identity and public profile context.",
      sections: [
        {
          label: "Name",
          values: [founderName],
          sourceLabel: sourceLabel(state.identity.name),
        },
        {
          label: "Role + venture",
          values: [buildFounderRoleLine({
            founderRole: state.identity.role.value,
            startupName: state.venture.startupName.value,
          })],
          sourceLabel: sourceLabel(state.identity.role),
        },
        {
          label: "Location",
          values: [state.identity.location.value || "No location shared yet."],
          sourceLabel: sourceLabel(state.identity.location),
        },
        {
          label: "Founder summary",
          values: [state.identity.summary.value || "No founder summary published yet."],
          sourceLabel: sourceLabel(state.identity.summary),
        },
        {
          label: "Social profiles",
          values: socials.length > 0 ? socials.map((social) => social.href) : ["No social profiles published yet."],
          sourceLabel: sourceLabel(state.identity.socials),
        },
      ],
      editingNotes: [
        "Identity and public profile links are edited through the shared founder-profile draft path.",
        `Editable paths: ${definition.controllerEditablePaths.join(", ")}`,
      ],
      provenanceNotes: [
        `identity.name -> ${sourceLabel(state.identity.name)}`,
        `identity.role -> ${sourceLabel(state.identity.role)}`,
        `identity.location -> ${sourceLabel(state.identity.location)}`,
        `identity.summary -> ${sourceLabel(state.identity.summary)}`,
        `identity.socials -> ${sourceLabel(state.identity.socials)}`,
      ],
      imageUrl: resolveAcceleratorFounderImageUrl(args.dataPack),
      initials: initialsFromName(founderName),
      socials,
      quality,
    },
  };
}
