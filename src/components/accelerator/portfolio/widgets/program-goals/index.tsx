import { ProgramGoalsDefault } from "./default";
import { ProgramGoalsDrilldown } from "./drilldown";
import { ProgramGoalsDropdown } from "./dropdown";
import type { WidgetRegistryEntry } from "../types";

export const programGoalsWidget = {
  id: "program_goals",
  surfaces: {
    mobile: ProgramGoalsDefault,
    default: ProgramGoalsDefault,
    dropdown: ProgramGoalsDropdown,
    drilldown: ProgramGoalsDrilldown,
  },
} satisfies WidgetRegistryEntry<"program_goals">;
