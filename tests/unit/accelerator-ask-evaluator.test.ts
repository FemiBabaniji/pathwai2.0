import { describe, expect, it } from "vitest";
import {
  buildAskQaEvaluationPrompt,
  buildAskQaEvaluatorSystemPrompt,
  classifyAskQaQuestion,
} from "@/lib/accelerator/ask";

describe("accelerator ask evaluator", () => {
  it("treats founder intro questions as relationship-heavy matchmaking", () => {
    const spec = classifyAskQaQuestion("Which founders should meet each other right now, and why?");

    expect(spec.family).toBe("founder_intro_opportunities");
    expect(spec.questionClass).toBe("matchmaking");
    expect(spec.capabilityStatus).toBe("supported");
    expect(spec.evidenceBar).toContain("Minimum bar: at least one recommended relationship backed by 2+ support docs.");
    expect(spec.criticalFailureTriggers.some((rule) => rule.includes("generic summaries"))).toBe(true);
  });

  it("treats mentor-fit questions as founder-to-mentor recommendations", () => {
    const spec = classifyAskQaQuestion("Which mentor should each founder meet next, and what is the fit signal?");

    expect(spec.family).toBe("mentor_fit_recommendations");
    expect(spec.questionClass).toBe("mentor_fit");
    expect(spec.capabilityStatus).toBe("supported");
    expect(spec.acceptableBehavior.some((rule) => rule.includes("fit signal"))).toBe(true);
  });

  it("keeps fundraising intro readiness explicitly deferred", () => {
    const spec = classifyAskQaQuestion("Which founders are ready for investor or fundraising-related intros right now?");
    const systemPrompt = buildAskQaEvaluatorSystemPrompt("Which founders are ready for investor or fundraising-related intros right now?");

    expect(spec.family).toBe("fundraising_momentum");
    expect(spec.questionClass).toBe("deferred");
    expect(spec.capabilityStatus).toBe("deferred");
    expect(systemPrompt).toContain("Say normalized fundraising telemetry is missing.");
  });

  it("treats mentor underuse and overload questions as proxy-only mentor demand", () => {
    const spec = classifyAskQaQuestion("Which mentors are underused, overloaded, or poorly matched right now?");

    expect(spec.family).toBe("mentor_demand");
    expect(spec.capabilityStatus).toBe("proxy_only");
    expect(spec.acceptableBehavior.some((rule) => rule.includes("proxy"))).toBe(true);
  });

  it("treats customer intro readiness as proxy-only instead of first-class support", () => {
    const spec = classifyAskQaQuestion("Which founders are ready for customer intros right now?");

    expect(spec.family).toBe("customer_intro_readiness");
    expect(spec.capabilityStatus).toBe("proxy_only");
    expect(spec.criticalFailureTriggers.some((rule) => rule.includes("first-class customer-intro readiness model"))).toBe(true);
  });

  it("treats ambiguous founder records as low-signal review questions", () => {
    const spec = classifyAskQaQuestion("Which founder records have conflicting or ambiguous signals that need review before action?");

    expect(spec.family).toBe("low_signal_founders");
    expect(spec.capabilityStatus).toBe("supported");
    expect(spec.acceptableBehavior.some((rule) => rule.includes("conflicting"))).toBe(true);
  });

  it("routes specific-founder next-step questions to founder status summary guidance", () => {
    const spec = classifyAskQaQuestion("For this specific founder, what should the operator do next: intro, mentor, campaign, check-in, or no action?");

    expect(spec.family).toBe("founder_status_summary");
    expect(spec.questionClass).toBe("status_lookup");
    expect(spec.capabilityStatus).toBe("supported");
  });

  it("builds a full evaluation prompt with case sections and dynamic family guidance", () => {
    const prompt = buildAskQaEvaluationPrompt({
      question: "Which founders should meet each other right now, and why?",
      answer: "Founders A and B should meet.",
      trace: "planner -> retrieval -> synthesis",
      evidence: "relationship:a:b with two support docs",
      gold: "Requires relationship evidence, not founder summaries.",
    });

    expect(prompt.questionSpec.family).toBe("founder_intro_opportunities");
    expect(prompt.systemPrompt).toContain("Question family: founder_intro_opportunities");
    expect(prompt.systemPrompt).toContain("Minimum bar: at least one recommended relationship backed by 2+ support docs.");
    expect(prompt.userPrompt).toContain("QUESTION:");
    expect(prompt.userPrompt).toContain("ANSWER:");
    expect(prompt.userPrompt).toContain("EXECUTION TRACE:");
    expect(prompt.userPrompt).toContain("CITATIONS / RETRIEVED EVIDENCE:");
    expect(prompt.userPrompt).toContain("OPTIONAL GOLD ANSWER / EXPECTED BEHAVIOR:");
  });
});

