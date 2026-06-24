import { DocumentsDefault } from "./default";
import { DocumentsDrilldown } from "./drilldown";
import { DocumentsDropdown } from "./dropdown";
import { DocumentsWorkspace } from "./workspace";
import type { WidgetRegistryEntry } from "../types";

export const documentsWidget = {
  id: "documents",
  surfaces: {
    mobile: DocumentsDefault,
    default: DocumentsDefault,
    dropdown: DocumentsDropdown,
    drilldown: DocumentsDrilldown,
  },
  workspace: DocumentsWorkspace,
  workspaceMeta: {
    label: "Documents workspace",
    summary: "A customer-facing page listing the files currently assigned to the portal.",
  },
} satisfies WidgetRegistryEntry<"documents">;
