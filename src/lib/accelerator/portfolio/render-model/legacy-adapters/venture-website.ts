import type { BfnPortfolioViewModel } from "@/components/accelerator/shell/bfn-view-model";
import type { PortfolioLabeledValue } from "@/lib/accelerator/portfolio/schema";
import { getPortfolioWidgetDefinition } from "@/lib/accelerator/portfolio/widget-definitions";
import { buildPortfolioDropdownPrompt } from "@/lib/accelerator/portfolio/quality-signals";
import { getPortfolioLayoutOrder } from "@/lib/accelerator/portfolio/widget-layout";
import { resolveAcceleratorDocumentsFilterSystemFromConfig } from "@/lib/accelerator/productization/document-filter-system";
import { compact, compactCopy, clampPercent } from "../helpers";
import { buildVentureWebsiteQuality } from "../quality/bfn";
import type { VentureWebsiteRenderEntry } from "../types";

export function buildVentureWebsiteEntryFromViewModel(args: {
  viewModel: BfnPortfolioViewModel;
}) : VentureWebsiteRenderEntry {
  const definition = getPortfolioWidgetDefinition("venture_website");
  const website = args.viewModel.assets.website;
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
      detailRows: website
        ? [
            { label: "URL", value: website.href ?? "No URL", sourceLabel: "Founder intake" },
            { label: "Headline", value: website.headline, sourceLabel: "Founder intake" },
          ]
        : [{ label: "Status", value: "No public website has been attached yet.", sourceLabel: "Founder intake" }],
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
          sourceLabel: "Founder intake",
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
          sourceLabel: "Founder intake",
        },
      ],
      editingNotes: ["This legacy builder is kept only as a fallback for tests and transitional call sites."],
      provenanceNotes: ["Website widget fields currently default to founder-intake provenance in the legacy builder."],
      href: website?.href ?? null,
      quality,
    },
  };
}
