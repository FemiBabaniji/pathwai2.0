import {
  mergePortalBuilderQuestionCopyOverride,
  PORTAL_BUILDER_QUESTION_COPY_METADATA_KEY,
  readPortalBuilderQuestionCopyOverrides,
} from "@/lib/accelerator/portal-builder/question-copy-overrides";
import type { AcceleratorWorkspaceQuestionCopy } from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";

export const SOLUTION_QUESTION_COPY_METADATA_KEY = PORTAL_BUILDER_QUESTION_COPY_METADATA_KEY;

export type SolutionQuestionCopyOverrides = Record<string, AcceleratorWorkspaceQuestionCopy>;

export const readSolutionQuestionCopyOverrides = readPortalBuilderQuestionCopyOverrides;

export function mergeSolutionQuestionCopyOverride({
  current,
  key,
  nextCopy,
}: {
  current: SolutionQuestionCopyOverrides;
  key: string;
  nextCopy: AcceleratorWorkspaceQuestionCopy;
}): SolutionQuestionCopyOverrides {
  return mergePortalBuilderQuestionCopyOverride({ current, key, nextCopy });
}
