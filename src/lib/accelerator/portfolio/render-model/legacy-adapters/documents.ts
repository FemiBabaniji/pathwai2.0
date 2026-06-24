import type { BfnPortfolioViewModel } from "@/components/accelerator/shell/bfn-view-model";
import type { PortfolioLabeledValue } from "@/lib/accelerator/portfolio/schema";
import { getPortfolioWidgetDefinition } from "@/lib/accelerator/portfolio/widget-definitions";
import { buildPortfolioDropdownPrompt } from "@/lib/accelerator/portfolio/quality-signals";
import { getPortfolioLayoutOrder } from "@/lib/accelerator/portfolio/widget-layout";
import { resolveAcceleratorDocumentsFilterSystemFromConfig } from "@/lib/accelerator/productization/document-filter-system";
import { compact, compactCopy, clampPercent } from "../helpers";
import { buildDocumentsEntryFromItems } from "../widget-entry-builders/documents";
import type { DocumentsRenderEntry } from "../types";

export function buildDocumentsEntryFromViewModel(args: {
  viewModel: BfnPortfolioViewModel;
}) : DocumentsRenderEntry {
  const items = args.viewModel.assets.documents;
  return buildDocumentsEntryFromItems({
    items,
    sourceLabel: "Founder intake",
    filterSystem: resolveAcceleratorDocumentsFilterSystemFromConfig(null),
    editingNotes: ["This legacy builder is kept only as a fallback for tests and transitional call sites."],
    provenanceNotes: ["Document widget fields currently default to founder-intake provenance in the legacy builder."],
  });
}
