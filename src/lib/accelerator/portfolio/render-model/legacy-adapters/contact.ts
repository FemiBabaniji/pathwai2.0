import type { BfnPortfolioViewModel } from "@/components/accelerator/shell/bfn-view-model";
import type { PortfolioLabeledValue } from "@/lib/accelerator/portfolio/schema";
import { getPortfolioWidgetDefinition } from "@/lib/accelerator/portfolio/widget-definitions";
import { buildPortfolioDropdownPrompt } from "@/lib/accelerator/portfolio/quality-signals";
import { getPortfolioLayoutOrder } from "@/lib/accelerator/portfolio/widget-layout";
import { resolveAcceleratorDocumentsFilterSystemFromConfig } from "@/lib/accelerator/productization/document-filter-system";
import { compact, compactCopy, clampPercent } from "../helpers";
import { buildContactQuality } from "../quality/bfn";
import type { ContactRenderEntry } from "../types";

export function buildContactEntryFromViewModel(args: {
  viewModel: BfnPortfolioViewModel;
}) : ContactRenderEntry {
  const definition = getPortfolioWidgetDefinition("contact");
  const items = args.viewModel.contact;
  const quality = buildContactQuality({
    email: items.find((item) => item.kind === "email")?.value ?? null,
    phone: items.find((item) => item.kind === "phone")?.value ?? null,
    website: items.find((item) => item.kind === "website")?.value ?? null,
    scheduleUrl: items.find((item) => item.kind === "schedule")?.value ?? null,
    sources: {
      email: { source: "founder_intake", updatedAt: null },
      phone: { source: "founder_intake", updatedAt: null },
      website: { source: "founder_intake", updatedAt: null },
      scheduleUrl: { source: "founder_intake", updatedAt: null },
    },
  });

  return {
    id: "contact",
    slot: "footer",
    order: getPortfolioLayoutOrder("contact"),
    defaultState: {
      eyebrow: definition.surfaces.default.title,
      title: "Contact",
      summary: items.length > 0
        ? items.map((item) => item.label).join(" / ")
        : "Contact details have not been published yet.",
      items,
      completenessLabel: quality.completenessLabel,
      quality,
    },
    dropdownState: {
      eyebrow: definition.surfaces.dropdown.title,
      title: "Contact overview",
      detailRows: items.length > 0
        ? items.map((item) => ({
            label: item.label,
            value: item.value,
            sourceLabel: "Founder intake",
          }))
        : [{
            label: "Status",
            value: "Contact details have not been published yet.",
            sourceLabel: "Founder intake",
          }],
      prompt: buildPortfolioDropdownPrompt({
        quality,
        fallbackPrompt: "Direct outreach channels live here, while founder identity owns profile links and socials.",
      }),
      quality,
    },
    drilldownState: {
      eyebrow: definition.surfaces.drilldown.title,
      title: "Contact detail",
      summary: items.length > 0
        ? items.map((item) => `${item.label}: ${item.value}`).join(" / ")
        : "Contact details have not been published yet.",
      sections: items.length > 0
        ? items.map((item) => ({
            label: item.label,
            values: [item.value],
            sourceLabel: "Founder intake",
          }))
        : [{
            label: "Status",
            values: ["Contact details have not been published yet."],
            sourceLabel: "Founder intake",
          }],
      editingNotes: ["This legacy builder is kept only as a fallback for tests and transitional call sites."],
      provenanceNotes: ["Contact fields currently default to founder-intake provenance in the legacy builder."],
      items,
      quality,
    },
  };
}
