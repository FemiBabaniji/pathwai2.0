import { DEFERRED_FAMILY_SPECS } from "./evaluator-specs-deferred";
import { SUPPORTED_FAMILY_SPECS } from "./evaluator-specs-supported";
import type { AskQaQuestionFamily, AskQaQuestionSpec } from "./evaluator-types";

export const SPEC_BY_FAMILY = {
  ...SUPPORTED_FAMILY_SPECS,
  ...DEFERRED_FAMILY_SPECS,
} satisfies Record<AskQaQuestionFamily, AskQaQuestionSpec>;
