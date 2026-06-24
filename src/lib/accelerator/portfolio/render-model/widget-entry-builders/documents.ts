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

export function buildDocumentsEntryFromItems(args: {
  editingNotes: readonly string[];
  emptyStateText?: string;
  enabledFilterIds?: ReadonlyArray<DocumentsExplorerFilterId>;
  filterSystem?: AcceleratorDocumentsFilterSystem | null;
  items: ReadonlyArray<BfnPortfolioViewModel["assets"]["documents"][number]>;
  provenanceNotes: readonly string[];
  sourceLabel: string;
}) : DocumentsRenderEntry {
  const definition = getPortfolioWidgetDefinition("documents");
  const items = Array.from(args.items);
  const emptyStateText = args.emptyStateText ?? "No public founder documents have been attached yet.";
  const quality = buildDocumentsQuality({ items });
  const explorer = buildDocumentsExplorerModelFromItems(items, {
    enabledFilterIds: args.enabledFilterIds,
    filterSystem: args.filterSystem,
  });
  const detailRows: PortfolioLabeledValue[] = items.length > 0
    ? items.map((item) => ({
        label: item.label,
        value: item.description || item.href || "Public founder document",
        sourceLabel: args.sourceLabel,
      }))
    : [{
        label: "Status",
        value: emptyStateText,
        sourceLabel: args.sourceLabel,
      }];

  return {
    id: "documents",
    slot: "main_right",
    order: getPortfolioLayoutOrder("documents"),
    defaultState: {
      eyebrow: definition.surfaces.default.title,
      title: "Documents",
      summary: items.length > 0
        ? items.map((item) => item.label).join(" / ")
        : emptyStateText,
      items,
      explorer,
      completenessLabel: quality.completenessLabel,
      quality,
    },
    dropdownState: {
      eyebrow: definition.surfaces.dropdown.title,
      title: "Documents overview",
      detailRows,
      prompt: buildPortfolioDropdownPrompt({
        quality,
        fallbackPrompt: "Decks and one-pagers stay connected to the packet instead of being hardcoded into the shell.",
      }),
      explorer,
      quality,
    },
    drilldownState: {
      eyebrow: definition.surfaces.drilldown.title,
      title: "Documents detail",
      summary: items.length > 0
        ? items.map((item) => item.label).join(" / ")
        : emptyStateText,
      sections: items.length > 0
        ? items.map((item) => ({
            label: item.label,
            values: compact([item.description ?? null, item.href ?? null]).length > 0
              ? compact([item.description ?? null, item.href ?? null])
              : ["Public founder document"],
            sourceLabel: args.sourceLabel,
          }))
        : [{
            label: "Status",
            values: [emptyStateText],
            sourceLabel: args.sourceLabel,
          }],
      editingNotes: args.editingNotes,
      provenanceNotes: args.provenanceNotes,
      items,
      explorer,
      quality,
    },
  };
}

export function buildDocumentsEntry(args: {
  dataPack: AcceleratorDataPack;
  presentation: AcceleratorPresentation;
  portfolioState?: PortfolioStoredState | null;
  productConfig?: Pick<
    ResolvedAcceleratorTenantProductConfig,
    | "documentsFilterCapabilityPresetKey"
    | "documentsFilterSystem"
    | "presetKey"
    | "widgetSetKey"
    | "workspaceStructureKey"
  > | null;
}) : DocumentsRenderEntry {
  const items = buildDocumentsFromPacket(args.dataPack);
  return buildDocumentsEntryFromItems({
    items,
    sourceLabel: "Accelerator packet",
    filterSystem: resolveAcceleratorDocumentsFilterSystemFromConfig(
      args.productConfig ?? null,
    ),
    editingNotes: [
      "Documents are sourced from the accelerator packet and stay controller-aware only for interaction logging.",
    ],
    provenanceNotes: [
      "documents.deck -> Accelerator packet",
      "documents.resources -> Accelerator packet",
    ],
  });
}
