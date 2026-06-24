import type {
  AskDeferredIntentId,
  AskIntentId,
  AskRetrievalQuestionClass,
} from "./types";

export type AskQaQuestionFamily =
  | AskIntentId
  | AskDeferredIntentId
  | "help_needed"
  | "customer_intro_readiness"
  | "unknown";

export type AskQaCapabilityStatus = "supported" | "proxy_only" | "deferred" | "unknown";

export type AskQaQuestionSpec = {
  family: AskQaQuestionFamily;
  questionClass: AskRetrievalQuestionClass | "deferred";
  capabilityStatus: AskQaCapabilityStatus;
  summary: string;
  evidenceBar: readonly string[];
  acceptableBehavior: readonly string[];
  criticalFailureTriggers: readonly string[];
};

export type AskQaEvaluationPromptArgs = {
  question: string;
  answer: string;
  trace: string;
  evidence: string;
  gold?: string | null;
};

type AskQaQuestionSpecArgs = AskQaQuestionSpec;

export const RELATIONSHIP_EVIDENCE_BAR = "Require relationship evidence, not generic founder summaries.";
export const TWO_DOC_EVIDENCE_BAR = "Minimum bar: at least one recommended relationship backed by 2+ support docs.";
export const INSUFFICIENT_EVIDENCE_BEHAVIOR = "Reward honest 'insufficient evidence' handling when the needed telemetry or relationship proof is missing.";

export function normalizeText(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9\s]+/g, " ").replace(/\s+/g, " ").trim();
}

export function hasAny(text: string, patterns: readonly RegExp[]) {
  return patterns.some((pattern) => pattern.test(text));
}

export function buildSpec(args: AskQaQuestionSpecArgs) {
  return {
    family: args.family,
    questionClass: args.questionClass,
    capabilityStatus: args.capabilityStatus,
    summary: args.summary,
    evidenceBar: args.evidenceBar,
    acceptableBehavior: args.acceptableBehavior,
    criticalFailureTriggers: args.criticalFailureTriggers,
  } satisfies AskQaQuestionSpec;
}
