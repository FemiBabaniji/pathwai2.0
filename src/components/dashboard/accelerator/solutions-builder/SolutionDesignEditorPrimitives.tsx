import type { AcceleratorSolutionDesignWorkspacePageData } from "@/lib/accelerator/workspace-pages/solutions-client-contracts";

export { SolutionDesignEditorCanvas } from "./questionnaire/SolutionDesignQuestionnaireCanvas";

export type SolutionDesignEditorBuilderState = NonNullable<AcceleratorSolutionDesignWorkspacePageData["builder"]>;
