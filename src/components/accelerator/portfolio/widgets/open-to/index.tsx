import { OpenToDefault } from "./default";
import { OpenToDrilldown } from "./drilldown";
import { OpenToDropdown } from "./dropdown";
import type { WidgetRegistryEntry } from "../types";

export const openToWidget = {
  id: "open_to",
  surfaces: {
    mobile: OpenToDefault,
    default: OpenToDefault,
    dropdown: OpenToDropdown,
    drilldown: OpenToDrilldown,
  },
} satisfies WidgetRegistryEntry<"open_to">;
