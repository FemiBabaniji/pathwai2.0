import type { BfnPortfolioViewModel } from "@/components/accelerator/shell/bfn-view-model";
import type { PortfolioLabeledValue } from "@/lib/accelerator/portfolio/schema";
import { getPortfolioWidgetDefinition } from "@/lib/accelerator/portfolio/widget-definitions";
import { buildPortfolioDropdownPrompt } from "@/lib/accelerator/portfolio/quality-signals";
import { getPortfolioLayoutOrder } from "@/lib/accelerator/portfolio/widget-layout";
import { resolveAcceleratorDocumentsFilterSystemFromConfig } from "@/lib/accelerator/productization/document-filter-system";
import { compact, compactCopy, clampPercent } from "../helpers";
import { buildLatestActivityItems } from "../latest-activity-query";
import { buildLatestActivityQuality } from "../quality/bfn";
import type { LatestActivityRenderEntry } from "../types";

export function buildLatestActivityEntryFromViewModel(args: {
  latestChanges?: readonly string[] | null;
}) : LatestActivityRenderEntry {
  const definition = getPortfolioWidgetDefinition("latest_activity");
  const items = buildLatestActivityItems({
    latestChanges: args.latestChanges ?? [],
  });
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
      detailRows: items.length > 0
        ? items.map((item) => ({
            label: item.at ?? item.widgetLabel ?? "Recent update",
            value: item.summary,
            sourceLabel: item.sourceLabel,
          }))
        : [{
            label: "Status",
            value: "No founder edits or activity updates have been published yet.",
            sourceLabel: null,
          }],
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
      editingNotes: ["Latest activity is display-only and is sourced from normalized portfolio provenance rather than local page state."],
      provenanceNotes: items.length > 0
        ? items.map((item) => `${item.at ?? "Recent"} -> ${item.sourceLabel ?? "Unknown source"}`)
        : ["No stored portfolio activity has been recorded yet."],
      items,
      quality,
    },
  };
}
