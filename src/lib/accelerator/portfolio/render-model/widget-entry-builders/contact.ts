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

export function buildContactEntry(args: {
  dataPack: AcceleratorDataPack;
  presentation: AcceleratorPresentation;
  portfolioState?: PortfolioStoredState | null;
}) : ContactRenderEntry {
  const definition = getPortfolioWidgetDefinition("contact");
  const state = buildPortfolioDomainState({
    dataPack: args.dataPack,
    presentation: args.presentation,
    storedState: args.portfolioState,
  });
  const items = buildContactItemsFromState({
    email: state.contact.email.value,
    phone: state.contact.phone.value,
    website: state.contact.website.value,
    scheduleUrl: state.contact.scheduleUrl.value,
  });
  const detailRows: PortfolioLabeledValue[] = items.length > 0
    ? items.map((item) => ({
        label: item.label,
        value: item.value,
        sourceLabel: item.kind === "email"
          ? sourceLabel(state.contact.email)
          : item.kind === "phone"
            ? sourceLabel(state.contact.phone)
            : item.kind === "schedule"
              ? sourceLabel(state.contact.scheduleUrl)
              : sourceLabel(state.contact.website),
      }))
    : [{
        label: "Status",
        value: "Contact details have not been published yet.",
        sourceLabel: sourceLabel(state.contact.email),
      }];
  const quality = buildContactQuality({
    email: state.contact.email.value,
    phone: state.contact.phone.value,
    website: state.contact.website.value,
    scheduleUrl: state.contact.scheduleUrl.value,
    sources: {
      email: state.contact.email,
      phone: state.contact.phone,
      website: state.contact.website,
      scheduleUrl: state.contact.scheduleUrl,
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
      detailRows,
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
      sections: [
        {
          label: "Email",
          values: [state.contact.email.value || "No email published yet."],
          sourceLabel: sourceLabel(state.contact.email),
        },
        {
          label: "Phone",
          values: [state.contact.phone.value || "No phone published yet."],
          sourceLabel: sourceLabel(state.contact.phone),
        },
        {
          label: "Website",
          values: [state.contact.website.value || "No website published yet."],
          sourceLabel: sourceLabel(state.contact.website),
        },
        {
          label: "Schedule",
          values: [state.contact.scheduleUrl.value || "No schedule link published yet."],
          sourceLabel: sourceLabel(state.contact.scheduleUrl),
        },
      ],
      editingNotes: [
        "Contact details are now a dedicated shared widget instead of being embedded inside founder identity.",
        `Editable paths: ${definition.controllerEditablePaths.join(", ")}`,
      ],
      provenanceNotes: [
        `contact.email -> ${sourceLabel(state.contact.email)}`,
        `contact.phone -> ${sourceLabel(state.contact.phone)}`,
        `contact.website -> ${sourceLabel(state.contact.website)}`,
        `contact.scheduleUrl -> ${sourceLabel(state.contact.scheduleUrl)}`,
      ],
      items,
      quality,
    },
  };
}
