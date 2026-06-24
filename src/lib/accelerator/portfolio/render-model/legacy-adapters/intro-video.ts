import type { BfnPortfolioViewModel } from "@/components/accelerator/shell/bfn-view-model";
import type { PortfolioLabeledValue } from "@/lib/accelerator/portfolio/schema";
import { getPortfolioWidgetDefinition } from "@/lib/accelerator/portfolio/widget-definitions";
import { buildPortfolioDropdownPrompt } from "@/lib/accelerator/portfolio/quality-signals";
import { getPortfolioLayoutOrder } from "@/lib/accelerator/portfolio/widget-layout";
import { resolveAcceleratorDocumentsFilterSystemFromConfig } from "@/lib/accelerator/productization/document-filter-system";
import { compact, compactCopy, clampPercent } from "../helpers";
import { normalizeVideoProviderLabel, toEmbedVideoUrl } from "../asset-query";
import { buildIntroVideoQuality } from "../quality/bfn";
import type { IntroVideoRenderEntry } from "../types";

export function buildIntroVideoEntryFromViewModel(args: {
  viewModel: BfnPortfolioViewModel;
}) : IntroVideoRenderEntry {
  const definition = getPortfolioWidgetDefinition("intro_video");
  const video = args.viewModel.assets.introVideo;
  const embedUrl = toEmbedVideoUrl(video?.href ?? null);
  const providerLabel = normalizeVideoProviderLabel(video?.href ?? null);
  const quality = buildIntroVideoQuality({
    href: video?.href ?? null,
  });

  return {
    id: "intro_video",
    slot: "main_right",
    order: getPortfolioLayoutOrder("intro_video"),
    defaultState: {
      eyebrow: definition.surfaces.default.title,
      title: "Intro video",
      summary: video?.description ?? "No intro or demo video has been attached yet.",
      href: video?.href ?? null,
      embedUrl,
      providerLabel,
      previewLabel: video?.label ?? "Intro video",
      description: video?.description ?? null,
      completenessLabel: quality.completenessLabel,
      quality,
    },
    dropdownState: {
      eyebrow: definition.surfaces.dropdown.title,
      title: "Intro video overview",
      detailRows: video
        ? compact([
            video.href ? { label: "Video link", value: video.href, sourceLabel: "Founder intake" } : null,
            providerLabel ? { label: "Provider", value: providerLabel, sourceLabel: "Founder intake" } : null,
            video.description ? { label: "Context", value: video.description, sourceLabel: "Founder intake" } : null,
          ])
        : [{ label: "Status", value: "No intro or demo video has been attached yet.", sourceLabel: "Founder intake" }],
      prompt: buildPortfolioDropdownPrompt({
        quality,
        fallbackPrompt: "Video stays packet-backed too, so the composer can add it without forking the rendering system.",
      }),
      quality,
    },
    drilldownState: {
      eyebrow: definition.surfaces.drilldown.title,
      title: "Intro video detail",
      summary: video?.description ?? "Video embed and public demo context.",
      sections: [
        {
          label: "Video",
          values: compact([video?.label ?? null, video?.href ?? null]).length > 0
            ? compact([video?.label ?? null, video?.href ?? null])
            : ["No intro or demo video has been attached yet."],
          sourceLabel: "Founder intake",
        },
        {
          label: "Context",
          values: [video?.description ?? "No supporting description published yet."],
          sourceLabel: "Founder intake",
        },
      ],
      editingNotes: ["This legacy builder is kept only as a fallback for tests and transitional call sites."],
      provenanceNotes: ["Intro-video fields currently default to founder-intake provenance in the legacy builder."],
      href: video?.href ?? null,
      embedUrl,
      providerLabel,
      quality,
    },
  };
}
