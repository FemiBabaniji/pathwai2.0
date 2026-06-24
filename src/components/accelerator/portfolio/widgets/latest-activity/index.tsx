import { LatestActivityDefault } from "./default";
import { LatestActivityDrilldown } from "./drilldown";
import { LatestActivityDropdown } from "./dropdown";
import type { WidgetRegistryEntry } from "../types";

export const latestActivityWidget = {
  id: "latest_activity",
  surfaces: {
    mobile: LatestActivityDefault,
    default: LatestActivityDefault,
    dropdown: LatestActivityDropdown,
    drilldown: LatestActivityDrilldown,
  },
} satisfies WidgetRegistryEntry<"latest_activity">;
