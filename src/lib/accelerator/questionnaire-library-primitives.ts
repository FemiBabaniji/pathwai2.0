import type { AcceleratorQuestionnaireWorkspaceTemplate } from "./questionnaire-workspace";
import type { AcceleratorWorkspaceFilterDefinition } from "./workspace-table-primitives";

export type AcceleratorQuestionnaireLibraryFilter = "all" | "live" | "draft" | "archived";

export const ACCELERATOR_QUESTIONNAIRE_LIBRARY_FILTERS = [
  { id: "all", label: "All" },
  {
    id: "live",
    label: "Live",
    matches: (entry) => entry.template.status === "live",
  },
  {
    id: "draft",
    label: "Drafts",
    matches: (entry) => entry.template.status === "draft",
  },
  {
    id: "archived",
    label: "Archived",
    matches: (entry) => entry.template.status === "archived",
  },
] satisfies readonly AcceleratorWorkspaceFilterDefinition<
  AcceleratorQuestionnaireLibraryFilter,
  AcceleratorQuestionnaireWorkspaceTemplate
>[];
