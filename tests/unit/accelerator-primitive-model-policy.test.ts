import { describe, expect, it } from "vitest";
import {
  buildAcceleratorPrimitiveModelEvalFixture,
  buildAcceleratorPrimitiveModelPolicy,
  buildAcceleratorPrimitiveModelPolicyManifest,
  buildAcceleratorPrimitiveRelease,
  evaluateAcceleratorPrimitiveModelRequest,
} from "@/lib/accelerator/primitives";

describe("accelerator primitive model policy", () => {
  it("declares model, token, rate-limit, prompt, retrieval, fallback, and eval metadata", () => {
    const policy = buildAcceleratorPrimitiveModelPolicy({
      primitiveId: "accelerator.query.document_context_search",
      model: "gpt-4o-mini",
      maxInputTokens: 8_000,
      maxOutputTokens: 800,
      rateLimitClass: "interactive",
      evalFixtureIds: ["fixture-1"],
    });

    expect(policy).toMatchObject({
      schema: "accelerator.primitive_model_policy",
      provider: "openai",
      model: "gpt-4o-mini",
      fallback: { provider: "anthropic", model: "claude-sonnet-4-20250514" },
      tokenBudget: {
        maxInputTokens: 8_000,
        maxOutputTokens: 800,
        maxTotalTokens: 8_800,
      },
      rateLimitClass: "interactive",
      promptVersion: "accelerator.query.document_context_search.prompt@2026-05-16.1",
      retrievalPlanVersion: "accelerator.query.document_context_search.retrieval@2026-05-16.1",
      evalFixtureIds: ["fixture-1"],
    });
  });

  it("enforces allowed model, fallback, token budget, and rate-limit class", () => {
    const policy = buildAcceleratorPrimitiveModelPolicy({
      primitiveId: "accelerator.index.document_context",
      maxInputTokens: 1_000,
      maxOutputTokens: 200,
      rateLimitClass: "background",
    });

    expect(evaluateAcceleratorPrimitiveModelRequest({
      policy,
      inputTokens: 999,
      outputTokens: 200,
      rateLimitClass: "background",
    })).toEqual({ allowed: true, reason: null });
    expect(evaluateAcceleratorPrimitiveModelRequest({
      policy,
      requestedProvider: "anthropic",
      requestedModel: "claude-sonnet-4-20250514",
      inputTokens: 800,
      outputTokens: 100,
      rateLimitClass: "background",
    })).toEqual({ allowed: true, reason: null });
    expect(evaluateAcceleratorPrimitiveModelRequest({
      policy,
      requestedModel: "gpt-4.1",
      inputTokens: 800,
      outputTokens: 100,
      rateLimitClass: "background",
    })).toEqual({ allowed: false, reason: "model_not_allowed" });
    expect(evaluateAcceleratorPrimitiveModelRequest({
      policy,
      inputTokens: 1_001,
      outputTokens: 100,
      rateLimitClass: "background",
    })).toEqual({ allowed: false, reason: "token_budget_exceeded" });
    expect(evaluateAcceleratorPrimitiveModelRequest({
      policy,
      inputTokens: 800,
      outputTokens: 100,
      rateLimitClass: "interactive",
    })).toEqual({ allowed: false, reason: "rate_limit_class_mismatch" });
  });

  it("attaches model policy manifests and eval fixtures to primitive releases", () => {
    const manifest = buildAcceleratorPrimitiveModelPolicyManifest();
    const release = buildAcceleratorPrimitiveRelease({ createdAt: "2026-05-16T00:00:00.000Z" });
    const policy = manifest.policies.find((entry) => entry.primitiveId === "accelerator.index.document_context");
    const fixture = buildAcceleratorPrimitiveModelEvalFixture({
      fixtureId: "fixture-document-grounded-answer",
      policy: policy!,
      prompt: "Answer from uploaded traction report only.",
      expectedCitations: ["context-1"],
    });

    expect(policy).toMatchObject({
      rateLimitClass: "background",
      promptVersion: "accelerator.index.document_context.prompt@2026-05-16.1",
      retrievalPlanVersion: "accelerator.index.document_context.retrieval@2026-05-16.1",
    });
    expect(release.aiModelPolicyManifest.policyIds).toEqual(expect.arrayContaining(manifest.policyIds));
    expect(fixture).toMatchObject({
      schema: "accelerator.primitive_model_eval_fixture",
      primitiveId: "accelerator.index.document_context",
      expectedCitations: ["context-1"],
    });
  });
});
