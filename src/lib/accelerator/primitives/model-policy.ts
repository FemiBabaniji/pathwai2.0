import type { AiProvider } from "@/lib/ai/types";
import {
  listAcceleratorPrimitiveContracts,
  type AcceleratorPrimitiveContract,
} from "@/lib/accelerator/packet/primitive-contracts";

export const ACCELERATOR_PRIMITIVE_MODEL_POLICY_SCHEMA = "accelerator.primitive_model_policy";
export const ACCELERATOR_PRIMITIVE_MODEL_POLICY_VERSION = 1;

export type AcceleratorPrimitiveRateLimitClass = "interactive" | "background" | "bulk" | "mcp";

export type AcceleratorPrimitiveModelPolicy = {
  schema: typeof ACCELERATOR_PRIMITIVE_MODEL_POLICY_SCHEMA;
  version: typeof ACCELERATOR_PRIMITIVE_MODEL_POLICY_VERSION;
  primitiveId: string;
  provider: AiProvider;
  model: string;
  fallback: { provider: AiProvider; model: string } | null;
  tokenBudget: {
    maxInputTokens: number;
    maxOutputTokens: number;
    maxTotalTokens: number;
  };
  rateLimitClass: AcceleratorPrimitiveRateLimitClass;
  promptVersion: string;
  retrievalPlanVersion: string;
  evalFixtureIds: readonly string[];
};

export function buildAcceleratorPrimitiveModelPolicy(args: {
  primitiveId: string;
  provider?: AiProvider;
  model?: string | null;
  fallback?: { provider: AiProvider; model: string } | null;
  maxInputTokens?: number;
  maxOutputTokens?: number;
  rateLimitClass?: AcceleratorPrimitiveRateLimitClass;
  promptVersion?: string | null;
  retrievalPlanVersion?: string | null;
  evalFixtureIds?: readonly string[];
}): AcceleratorPrimitiveModelPolicy {
  const provider = args.provider ?? "openai";
  const model = args.model ?? "gpt-4o-mini";
  const maxInputTokens = args.maxInputTokens ?? 12_000;
  const maxOutputTokens = args.maxOutputTokens ?? 1_200;
  return {
    schema: ACCELERATOR_PRIMITIVE_MODEL_POLICY_SCHEMA,
    version: ACCELERATOR_PRIMITIVE_MODEL_POLICY_VERSION,
    primitiveId: args.primitiveId,
    provider,
    model,
    fallback: args.fallback ?? { provider: "anthropic", model: "claude-sonnet-4-20250514" },
    tokenBudget: {
      maxInputTokens,
      maxOutputTokens,
      maxTotalTokens: maxInputTokens + maxOutputTokens,
    },
    rateLimitClass: args.rateLimitClass ?? "interactive",
    promptVersion: args.promptVersion ?? `${args.primitiveId}.prompt@2026-05-16.1`,
    retrievalPlanVersion: args.retrievalPlanVersion ?? `${args.primitiveId}.retrieval@2026-05-16.1`,
    evalFixtureIds: args.evalFixtureIds ?? [`${args.primitiveId}.eval.document-grounded@2026-05-16`],
  };
}

export function buildAcceleratorPrimitiveModelPolicyManifest(args: {
  contracts?: readonly AcceleratorPrimitiveContract[];
} = {}) {
  const contracts = (args.contracts ?? listAcceleratorPrimitiveContracts())
    .filter((contract) => contract.surfaces.includes("ai") || contract.surfaces.includes("vector"));
  const policies = contracts.map((contract) => buildAcceleratorPrimitiveModelPolicy({
    primitiveId: contract.primitiveId,
    rateLimitClass: contract.surfaces.includes("vector") || contract.kind === "index" ? "background" : "interactive",
  }));

  return {
    schema: "accelerator.primitive_model_policy_manifest",
    version: 1,
    policies,
    policyIds: policies.map((policy) => `${policy.primitiveId}:${policy.promptVersion}:${policy.retrievalPlanVersion}`).sort(),
  };
}

export function evaluateAcceleratorPrimitiveModelRequest(args: {
  policy: AcceleratorPrimitiveModelPolicy;
  requestedProvider?: AiProvider | null;
  requestedModel?: string | null;
  inputTokens: number;
  outputTokens: number;
  rateLimitClass?: AcceleratorPrimitiveRateLimitClass | null;
}) {
  const requestedProvider = args.requestedProvider ?? args.policy.provider;
  const requestedModel = args.requestedModel ?? args.policy.model;
  const fallbackMatches = args.policy.fallback
    && args.policy.fallback.provider === requestedProvider
    && args.policy.fallback.model === requestedModel;

  if (requestedProvider !== args.policy.provider || requestedModel !== args.policy.model) {
    if (!fallbackMatches) {
      return { allowed: false as const, reason: "model_not_allowed" };
    }
  }

  if (args.inputTokens > args.policy.tokenBudget.maxInputTokens
    || args.outputTokens > args.policy.tokenBudget.maxOutputTokens
    || args.inputTokens + args.outputTokens > args.policy.tokenBudget.maxTotalTokens) {
    return { allowed: false as const, reason: "token_budget_exceeded" };
  }

  if (args.rateLimitClass && args.rateLimitClass !== args.policy.rateLimitClass) {
    return { allowed: false as const, reason: "rate_limit_class_mismatch" };
  }

  return { allowed: true as const, reason: null };
}

export function buildAcceleratorPrimitiveModelEvalFixture(args: {
  fixtureId: string;
  policy: AcceleratorPrimitiveModelPolicy;
  prompt: string;
  expectedCitations?: readonly string[];
}) {
  return {
    schema: "accelerator.primitive_model_eval_fixture",
    version: 1,
    fixtureId: args.fixtureId,
    primitiveId: args.policy.primitiveId,
    provider: args.policy.provider,
    model: args.policy.model,
    promptVersion: args.policy.promptVersion,
    retrievalPlanVersion: args.policy.retrievalPlanVersion,
    prompt: args.prompt,
    expectedCitations: args.expectedCitations ?? [],
  };
}
