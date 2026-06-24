import { FounderIdentityDefault } from "./default";
import { FounderIdentityDrilldown } from "./drilldown";
import { FounderIdentityDropdown } from "./dropdown";
import type { WidgetRegistryEntry } from "../types";

export const founderIdentityWidget = {
  id: "founder_identity",
  surfaces: {
    mobile: FounderIdentityDefault,
    default: FounderIdentityDefault,
    dropdown: FounderIdentityDropdown,
    drilldown: FounderIdentityDrilldown,
  },
} satisfies WidgetRegistryEntry<"founder_identity">;
