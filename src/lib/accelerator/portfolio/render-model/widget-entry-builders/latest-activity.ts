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

export function buildLatestActivityEntry(args: {
  dataPack: AcceleratorDataPack;
  presentation: AcceleratorPresentation;
  portfolioState?: PortfolioStoredState | null;
  latestChanges?: readonly string[] | null;
}) : LatestActivityRenderEntry {
  const definition = getPortfolioWidgetDefinition("latest_activity");
  const items = buildLatestActivityItems({
    contextLedger: args.dataPack.contextLedger ?? [],
    latestActivity: args.portfolioState?.latestActivity ?? [],
    latestChanges: args.latestChanges ?? [],
  });
  const detailRows: PortfolioLabeledValue[] = items.length > 0
    ? items.map((item) => ({
        label: item.at ?? item.widgetLabel ?? "Recent update",
        value: item.summary,
        sourceLabel: item.sourceLabel,
      }))
    : [{
        label: "Status",
        value: "No founder edits or activity updates have been published yet.",
        sourceLabel: null,
      }];
  const quality = buildLatestActivityQuality({
    items,
  });

  return {
    id: "latest_activity",
    slot: "main_left",
    order: getPortfolioLayoutOrder("latest_activity"),
    defaultState: {
      eyebrow: definition.surfaces.default.title,
      title: "Latest activity",
      summary: items[0]?.summary ?? "No founder edits or activity updates have been published yet.",
      items: items.slice(0, 3),
      quality,
    },
    dropdownState: {
      eyebrow: definition.surfaces.dropdown.title,
      title: "Latest activity overview",
      detailRows,
      prompt: buildPortfolioDropdownPrompt({
        quality,
        fallbackPrompt: "Shared portfolio provenance now owns this activity surface instead of page-local shell arrays.",
      }),
      quality,
    },
    drilldownState: {
      eyebrow: definition.surfaces.drilldown.title,
      title: "Latest activity detail",
      summary: items[0]?.summary ?? "No founder edits or activity updates have been published yet.",
      sections: items.length > 0
        ? items.map((item) => ({
            label: item.at ?? item.widgetLabel ?? "Recent update",
            values: [item.summary],
            sourceLabel: item.sourceLabel,
          }))
        : [{
            label: "Status",
            values: ["No founder edits or activity updates have been published yet."],
          }],
      editingNotes: [
        "Latest activity is display-only and is sourced from normalized portfolio provenance rather than local page state.",
      ],
      provenanceNotes: items.length > 0
        ? items.map((item) => `${item.at ?? "Recent"} -> ${item.sourceLabel ?? "Unknown source"}`)
        : ["No stored portfolio activity has been recorded yet."],
      items,
      quality,
    },
  };
}
