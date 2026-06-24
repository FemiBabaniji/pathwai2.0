import { VentureWebsiteDefault } from "./default";
import { VentureWebsiteDrilldown } from "./drilldown";
import { VentureWebsiteDropdown } from "./dropdown";
import type { WidgetRegistryEntry } from "../types";

export const ventureWebsiteWidget = {
  id: "venture_website",
  surfaces: {
    mobile: VentureWebsiteDefault,
    default: VentureWebsiteDefault,
    dropdown: VentureWebsiteDropdown,
    drilldown: VentureWebsiteDrilldown,
  },
} satisfies WidgetRegistryEntry<"venture_website">;
