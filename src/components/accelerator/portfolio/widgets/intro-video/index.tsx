import { IntroVideoDefault } from "./default";
import { IntroVideoDrilldown } from "./drilldown";
import { IntroVideoDropdown } from "./dropdown";
import type { WidgetRegistryEntry } from "../types";

export const introVideoWidget = {
  id: "intro_video",
  surfaces: {
    mobile: IntroVideoDefault,
    default: IntroVideoDefault,
    dropdown: IntroVideoDropdown,
    drilldown: IntroVideoDrilldown,
  },
} satisfies WidgetRegistryEntry<"intro_video">;
