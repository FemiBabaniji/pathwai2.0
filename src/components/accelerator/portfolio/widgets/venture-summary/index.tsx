import { VentureSummaryDefault } from "./default";
import { VentureSummaryDrilldown } from "./drilldown";
import { VentureSummaryDropdown } from "./dropdown";
import { VentureSummaryWorkspace } from "./workspace";
import type { WidgetRegistryEntry } from "../types";

export const ventureSummaryWidget = {
  id: "venture_summary",
  surfaces: {
    mobile: VentureSummaryDefault,
    default: VentureSummaryDefault,
    dropdown: VentureSummaryDropdown,
    drilldown: VentureSummaryDrilldown,
  },
  workspace: VentureSummaryWorkspace,
  workspaceMeta: {
    label: "Venture workspace",
    summary: "A full venture page for overview, documents, updates, and metrics.",
  },
} satisfies WidgetRegistryEntry<"venture_summary">;
