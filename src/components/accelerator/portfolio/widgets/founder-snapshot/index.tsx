import { FounderSnapshotDefault } from "./default";
import { FounderSnapshotDrilldown } from "./drilldown";
import { FounderSnapshotDropdown } from "./dropdown";
import { FounderSnapshotWorkspace } from "./workspace";
import type { WidgetRegistryEntry } from "../types";

export const founderSnapshotWidget = {
  id: "founder_snapshot",
  surfaces: {
    mobile: FounderSnapshotDefault,
    default: FounderSnapshotDefault,
    dropdown: FounderSnapshotDropdown,
    drilldown: FounderSnapshotDrilldown,
  },
  workspace: FounderSnapshotWorkspace,
  workspaceMeta: {
    label: "Founder workspace",
    summary: "A member-ready workspace that expands the founder profile into a full page.",
  },
} satisfies WidgetRegistryEntry<"founder_snapshot">;
