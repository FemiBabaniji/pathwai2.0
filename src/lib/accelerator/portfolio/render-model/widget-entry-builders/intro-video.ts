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

export function buildIntroVideoEntry(args: {
  dataPack: AcceleratorDataPack;
  presentation: AcceleratorPresentation;
  portfolioState?: PortfolioStoredState | null;
}) : IntroVideoRenderEntry {
  const definition = getPortfolioWidgetDefinition("intro_video");
  const state = buildPortfolioDomainState({
    dataPack: args.dataPack,
    presentation: args.presentation,
    storedState: args.portfolioState,
  });
  const resource = findIntroVideoResource(args.dataPack);
  const href = resource?.href ?? (isVideoUrl(args.dataPack.startup.demoUrl) ? args.dataPack.startup.demoUrl : null);
  const previewLabel = resource?.label ?? "Intro video";
  const description = resource?.description ?? args.dataPack.pitch.summary ?? args.dataPack.startup.oneLiner ?? null;
  const embedUrl = toEmbedVideoUrl(href);
  const providerLabel = normalizeVideoProviderLabel(href);
  const quality = buildIntroVideoQuality({ href });
  const detailRows: PortfolioLabeledValue[] = compact([
    href ? { label: "Video link", value: href, sourceLabel: "Accelerator packet" } : null,
    providerLabel ? { label: "Provider", value: providerLabel, sourceLabel: "Accelerator packet" } : null,
    description ? { label: "Context", value: description, sourceLabel: sourceLabel(state.venture.oneLiner) } : null,
  ]);

  return {
    id: "intro_video",
    slot: "main_right",
    order: getPortfolioLayoutOrder("intro_video"),
    defaultState: {
      eyebrow: definition.surfaces.default.title,
      title: "Intro video",
      summary: description ?? "No intro or demo video has been attached yet.",
      href,
      embedUrl,
      providerLabel,
      previewLabel,
      description,
      completenessLabel: quality.completenessLabel,
      quality,
    },
    dropdownState: {
      eyebrow: definition.surfaces.dropdown.title,
      title: "Intro video overview",
      detailRows: detailRows.length > 0
        ? detailRows
        : [{ label: "Status", value: "No intro or demo video has been attached yet.", sourceLabel: "Accelerator packet" }],
      prompt: buildPortfolioDropdownPrompt({
        quality,
        fallbackPrompt: "Video stays packet-backed too, so the composer can add it without forking the rendering system.",
      }),
      quality,
    },
    drilldownState: {
      eyebrow: definition.surfaces.drilldown.title,
      title: "Intro video detail",
      summary: description ?? "Video embed and public demo context.",
      sections: [
        {
          label: "Video",
          values: compact([
            previewLabel,
            href,
          ]).length > 0
            ? compact([
                previewLabel,
                href,
              ])
            : ["No intro or demo video has been attached yet."],
          sourceLabel: "Accelerator packet",
        },
        {
          label: "Context",
          values: [description ?? "No supporting description published yet."],
          sourceLabel: sourceLabel(state.venture.oneLiner),
        },
      ],
      editingNotes: [
        "This optional asset widget reads from packet documents and demo links, while controller logging only records openings.",
      ],
      provenanceNotes: [
        "startup.demoUrl / documents.resources -> Accelerator packet",
        `venture.oneLiner -> ${sourceLabel(state.venture.oneLiner)}`,
      ],
      href,
      embedUrl,
      providerLabel,
      quality,
    },
  };
}
