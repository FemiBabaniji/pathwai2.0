import { classifyAskQaQuestion } from "./evaluator-classify";
import type {
  AskQaEvaluationPromptArgs,
  AskQaQuestionSpec,
} from "./evaluator-types";
export { classifyAskQaQuestion } from "./evaluator-classify";
export type {
  AskQaCapabilityStatus,
  AskQaEvaluationPromptArgs,
  AskQaQuestionFamily,
  AskQaQuestionSpec,
} from "./evaluator-types";

function formatList(items: readonly string[]) {
  return items.map((item) => `- ${item}`).join("\n");
}

function formatCaseSection(label: string, value: string | null | undefined) {
  const trimmed = typeof value === "string" ? value.trim() : "";
  return `${label}:\n${trimmed.length > 0 ? trimmed : "None supplied."}`;
}

function buildFamilyGuidance(spec: AskQaQuestionSpec) {
  return [
    `Question family: ${spec.family}`,
    `Question class: ${spec.questionClass}`,
    `Capability status: ${spec.capabilityStatus}`,
    `Family summary: ${spec.summary}`,
    "Evidence bar:",
    formatList(spec.evidenceBar),
    "Acceptable behavior:",
    formatList(spec.acceptableBehavior),
    "Critical failures for this family:",
    formatList(spec.criticalFailureTriggers),
  ].join("\n");
}

export function buildAskQaEvaluatorSystemPrompt(question: string) {
  const spec = classifyAskQaQuestion(question);
  return [
    "You are a strict QA evaluator for the BFN Ask system.",
    "Grade whether an Ask answer is actually good, grounded, and useful for an operator.",
    "Evaluate the answer against the question and the evidence, not against style alone.",
    "Be strict. Penalize intent mismatch heavily. Penalize unsupported certainty. Penalize weak or irrelevant retrieval. Penalize traces that overstate what really happened.",
    "Reward correct routing, strong evidence selection, grounded reasoning, operator-ready next steps, and honest uncertainty when evidence is thin.",
    "If the answer should have stopped or said 'insufficient evidence,' do not reward it for making up a plausible narrative.",
    "A critical failure should usually cap the score at 49. If the answer is clearly off-intent, score below 40.",
    "Return valid JSON only in the required schema.",
    "",
    "Dynamic family guidance:",
    buildFamilyGuidance(spec),
  ].join("\n");
}

export function buildAskQaEvaluationPrompt(args: AskQaEvaluationPromptArgs) {
  const spec = classifyAskQaQuestion(args.question);
  return {
    questionSpec: spec,
    systemPrompt: buildAskQaEvaluatorSystemPrompt(args.question),
    userPrompt: [
      "Now evaluate the following case.",
      "",
      formatCaseSection("QUESTION", args.question),
      "",
      formatCaseSection("ANSWER", args.answer),
      "",
      formatCaseSection("EXECUTION TRACE", args.trace),
      "",
      formatCaseSection("CITATIONS / RETRIEVED EVIDENCE", args.evidence),
      "",
      formatCaseSection("OPTIONAL GOLD ANSWER / EXPECTED BEHAVIOR", args.gold ?? null),
    ].join("\n"),
  };
}
