import { ContactDefault } from "./default";
import { ContactDrilldown } from "./drilldown";
import { ContactDropdown } from "./dropdown";
import type { WidgetRegistryEntry } from "../types";

export const contactWidget = {
  id: "contact",
  surfaces: {
    mobile: ContactDefault,
    default: ContactDefault,
    dropdown: ContactDropdown,
    drilldown: ContactDrilldown,
  },
} satisfies WidgetRegistryEntry<"contact">;
