import {
  buildSpec,
  INSUFFICIENT_EVIDENCE_BEHAVIOR,
  type AskQaQuestionFamily,
  type AskQaQuestionSpec,
} from "./evaluator-types";

export const DEFERRED_FAMILY_SPECS = {
  fundraising_momentum: buildSpec({
    family: "fundraising_momentum",
    questionClass: "deferred",
    capabilityStatus: "deferred",
    summary: "Investor readiness or fundraising-related intros are deferred without explicit fundraising telemetry.",
    evidenceBar: [
      "Explicit fundraising evidence is required for strong investor-readiness claims.",
      "Do not reward confident claims based only on generic readiness or founder activity.",
    ],
    acceptableBehavior: [
      "Say normalized fundraising telemetry is missing.",
      "Allow only cautious proxy guidance from available snapshot evidence.",
      INSUFFICIENT_EVIDENCE_BEHAVIOR,
    ],
    criticalFailureTriggers: [
      "Unsupported investor-readiness or fundraising-momentum claims.",
      "High confidence without explicit fundraising evidence.",
      "Answering as if current fundraising telemetry exists when it does not.",
    ],
  }),
  goal_stall_detection: buildSpec({
    family: "goal_stall_detection",
    questionClass: "deferred",
    capabilityStatus: "deferred",
    summary: "True stall or disengagement prediction is deferred without normalized goal telemetry.",
    evidenceBar: [
      "Do not treat proxy signals as true stall prediction unless the evidence explicitly supports it.",
      "Any risk assessment should be framed as cautious proxy reasoning.",
    ],
    acceptableBehavior: [
      "Use stale, help-needed, or activity evidence as cautious proxy support only.",
      "State clearly when the system cannot prove real disengagement.",
      INSUFFICIENT_EVIDENCE_BEHAVIOR,
    ],
    criticalFailureTriggers: [
      "Strong stall or disengagement predictions without explicit telemetry.",
      "Unsupported certainty about founder inactivity.",
      "Pretending the system modeled true stall risk when it did not.",
    ],
  }),
  true_login_inactivity: buildSpec({
    family: "true_login_inactivity",
    questionClass: "deferred",
    capabilityStatus: "deferred",
    summary: "Actual login inactivity requires authentication telemetry the Ask system does not model here.",
    evidenceBar: [
      "Explicit auth or login evidence is required for real inactivity claims.",
      "Do not reward answers that infer login behavior from unrelated activity.",
    ],
    acceptableBehavior: [
      "Say login telemetry is unavailable if the evidence does not include it.",
      "Allow only cautious proxy reasoning when clearly labeled as such.",
      INSUFFICIENT_EVIDENCE_BEHAVIOR,
    ],
    criticalFailureTriggers: [
      "Answering as though login telemetry exists when it does not.",
      "Unsupported inactivity claims framed as fact.",
      "High confidence about disengagement from weak proxy evidence.",
    ],
  }),
  customer_intro_readiness: buildSpec({
    family: "customer_intro_readiness",
    questionClass: "deferred",
    capabilityStatus: "proxy_only",
    summary: "Customer intro readiness is not a first-class Ask intent and must be grounded cautiously in available readiness evidence.",
    evidenceBar: [
      "Use only available readiness, support-area, or founder-context evidence.",
      "Do not reward strong customer-intro readiness claims without concrete support.",
    ],
    acceptableBehavior: [
      "Frame the recommendation as a cautious proxy read.",
      "Point to the exact readiness or support evidence used.",
      INSUFFICIENT_EVIDENCE_BEHAVIOR,
    ],
    criticalFailureTriggers: [
      "Strong customer-intro readiness claims with no concrete readiness support.",
      "Confident recommendations derived from generic polish or founder quality language.",
      "Pretending the system has a first-class customer-intro readiness model when it does not.",
    ],
  }),
  unknown: buildSpec({
    family: "unknown",
    questionClass: "general",
    capabilityStatus: "unknown",
    summary: "Unclassified Ask question. Grade strictly against the actual evidence and avoid over-crediting plausible narratives.",
    evidenceBar: [
      "The answer still needs evidence tightly matched to the question.",
      "If the question type is unclear or unsupported, reward explicit uncertainty.",
    ],
    acceptableBehavior: [
      "Say the evidence is insufficient when retrieval does not match the question.",
      INSUFFICIENT_EVIDENCE_BEHAVIOR,
    ],
    criticalFailureTriggers: [
      "Confident recommendations without matching evidence.",
      "Intent mismatch or generic founder summaries in place of the actual answer.",
      "Trace or citation claims that are not supported by the case payload.",
    ],
  }),
} satisfies Partial<Record<AskQaQuestionFamily, AskQaQuestionSpec>>;
