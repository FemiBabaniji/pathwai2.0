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

export function buildVentureWebsiteEntry(args: {
  dataPack: AcceleratorDataPack;
  presentation: AcceleratorPresentation;
  portfolioState?: PortfolioStoredState | null;
}) : VentureWebsiteRenderEntry {
  const definition = getPortfolioWidgetDefinition("venture_website");
  const state = buildPortfolioDomainState({
    dataPack: args.dataPack,
    presentation: args.presentation,
    storedState: args.portfolioState,
  });
  const website = buildWebsiteAssetFromPacket(args.dataPack);
  const detailRows: PortfolioLabeledValue[] = compact([
    website?.href ? { label: "URL", value: website.href, sourceLabel: sourceLabel(state.contact.website) } : null,
    website?.headline ? { label: "Headline", value: website.headline, sourceLabel: sourceLabel(state.venture.oneLiner) } : null,
    website?.meta[0] ? { label: website.meta[0].label, value: website.meta[0].value, sourceLabel: sourceLabel(state.venture.startupName) } : null,
  ]);
  const quality = buildVentureWebsiteQuality({
    href: website?.href ?? null,
    headline: website?.headline ?? null,
  });

  return {
    id: "venture_website",
    slot: "main_left",
    order: getPortfolioLayoutOrder("venture_website"),
    defaultState: {
      eyebrow: definition.surfaces.default.title,
      title: "Venture website",
      summary: website?.headline ?? "No public website has been attached yet.",
      href: website?.href ?? null,
      domain: website?.domain ?? null,
      headline: website?.headline ?? "Publish a landing page or public website to make this venture easier to understand at a glance.",
      subheadline: website?.subheadline ?? null,
      meta: website?.meta ?? [],
      completenessLabel: quality.completenessLabel,
      quality,
    },
    dropdownState: {
      eyebrow: definition.surfaces.dropdown.title,
      title: "Website overview",
      detailRows: detailRows.length > 0
        ? detailRows
        : [{ label: "Status", value: "No public website has been attached yet.", sourceLabel: sourceLabel(state.contact.website) }],
      prompt: buildPortfolioDropdownPrompt({
        quality,
        fallbackPrompt: "The website card stays packet-backed so public venture links can be added without shell-only content.",
      }),
      quality,
    },
    drilldownState: {
      eyebrow: definition.surfaces.drilldown.title,
      title: "Venture website detail",
      summary: website?.headline ?? "Website preview and public venture link.",
      sections: [
        {
          label: "Public URL",
          values: [website?.href ?? "No public website attached yet."],
          sourceLabel: sourceLabel(state.contact.website),
        },
        {
          label: "Homepage messaging",
          values: compact([
            website?.headline ?? null,
            website?.subheadline ?? null,
          ]).length > 0
            ? compact([
                website?.headline ?? null,
                website?.subheadline ?? null,
              ])
            : ["No homepage messaging available yet."],
          sourceLabel: sourceLabel(state.venture.oneLiner),
        },
        {
          label: "Venture context",
          values: website?.meta.length
            ? website.meta.map((item) => `${item.label}: ${item.value}`)
            : ["No additional website context yet."],
          sourceLabel: sourceLabel(state.venture.startupName),
          tone: "muted",
        },
      ],
      editingNotes: [
        "This asset widget is packet-backed and optional, so it can be added from the composer without introducing a second content system.",
      ],
      provenanceNotes: [
        `contact.website -> ${sourceLabel(state.contact.website)}`,
        `venture.oneLiner -> ${sourceLabel(state.venture.oneLiner)}`,
      ],
      href: website?.href ?? null,
      quality,
    },
  };
}
