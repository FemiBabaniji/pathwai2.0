import { generateJsonCompletion } from "@/lib/ai/client";
import type { OperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import type {
  AskAnswerBlock,
  AskAnswerStatus,
  AskConfidenceLabel,
  AskFallbackEvidenceRef,
  AskIntentResolution,
  AskRelationshipCandidate,
  AskRetrievalDiagnostics,
  AskRetrievalQuery,
} from "../types";
import {
  askModelByProvider,
  ensureMinimumParagraphs,
  normalizeConfidence,
  normalizeStatus,
  readString,
} from "./shared";
import type {
  AskAgentAiStepMeta,
  AskAgentPlannerDraft,
  AskAgentReasoningDraft,
  AskAgentReasoningResult,
} from "./types";

function buildReasoningPrompt(args: {
  resolution: AskIntentResolution;
  planner: AskAgentPlannerDraft;
  refs: readonly AskFallbackEvidenceRef[];
  retrievalQuery: AskRetrievalQuery | null;
  retrievalDiagnostics: AskRetrievalDiagnostics | null;
  relationshipCandidates: readonly AskRelationshipCandidate[];
  snapshot: OperatorWorkspaceSnapshot;
}) {
  const evidenceLines = args.refs.map((ref) => (
    `- ${ref.id} | ${ref.kind} | ${ref.title} | ${ref.promptText}`
  )).join("\n");
  const relationshipLines = args.relationshipCandidates.map((candidate) => (
    `- ${candidate.id} | ${candidate.relationKind} | ${candidate.title} | score=${candidate.score} | reasons=${candidate.reasons.join(" / ")} | support=${candidate.supportDocIds.join(", ")} | conflicts=${candidate.conflictFlags.join(", ") || "none"}`
  )).join("\n");

  return [
    `Question: ${args.resolution.queryText}`,
    `Routing reason: ${args.resolution.routingReason}`,
    `Resolution confidence: ${args.resolution.resolutionConfidence}`,
    `Retrieval class: ${args.retrievalQuery?.questionClass ?? "unknown"}`,
    args.retrievalDiagnostics
      ? `Retrieval diagnostics: matched_docs=${args.retrievalDiagnostics.matchedDocCount}, evidence_docs=${args.retrievalDiagnostics.evidenceDocCount}, entity_candidates=${args.retrievalDiagnostics.entityCandidateCount}, relationship_candidates=${args.retrievalDiagnostics.relationshipCandidateCount}, ambiguity=${args.retrievalDiagnostics.ambiguityFlags.join("/") || "none"}, conflicts=${args.retrievalDiagnostics.conflictFlags.join("/") || "none"}, minimum_evidence=${args.retrievalDiagnostics.minimumEvidenceSatisfied ? "yes" : "no"}`
      : null,
    `Planner summary: ${args.planner.summary ?? "n/a"}`,
    `Planner reasoning focus: ${args.planner.reasoningFocus ?? "n/a"}`,
    `Tenant snapshot: ${args.snapshot.tenantName} with ${args.snapshot.founderDetails.length} founders and ${args.snapshot.mentors.length} mentors.`,
    "Relationship candidates:",
    relationshipLines || "- none",
    "Retrieved evidence refs:",
    evidenceLines || "- none",
  ].filter(Boolean).join("\n");
}

function fallbackReasoning(args: {
  resolution: AskIntentResolution;
}): AskAgentReasoningResult {
  return {
    status: "unsupported" as AskAnswerStatus,
    scopeSummary: "Evidence too thin for a reviewed answer",
    confidenceLabel: "low" as AskConfidenceLabel,
    confidenceRationale: "The reviewed Ask agent could not gather enough grounded evidence to support a stronger claim.",
    evidenceSufficient: false,
    evidenceGap: args.resolution.reason ?? "The bounded operator snapshot did not surface enough evidence for this question.",
    findings: [],
  };
}

function sanitizeReasoningDraft(args: {
  draft: AskAgentReasoningDraft | null | undefined;
  resolution: AskIntentResolution;
  refs: readonly AskFallbackEvidenceRef[];
}): AskAgentReasoningResult {
  if (!args.draft || typeof args.draft !== "object") {
    return fallbackReasoning(args);
  }

  const evidenceById = new Map(args.refs.map((ref) => [ref.id, ref] as const));
  const rawFindings = Array.isArray(args.draft.findings) ? args.draft.findings : [];
  const findings = rawFindings.flatMap((finding) => {
    const paragraph = readString(finding?.paragraph);
    if (!paragraph) return [];
    const citationIds: string[] = Array.isArray(finding?.citationIds)
      ? [...new Set((finding.citationIds as readonly unknown[]).filter((citationId): citationId is string => (
        typeof citationId === "string" && evidenceById.has(citationId)
      )))]
      : [];
    return [{
      kind: "paragraph" as const,
      text: paragraph,
      citationIds,
    } satisfies AskAnswerBlock];
  }).slice(0, 4);

  let status = normalizeStatus(args.draft.status);
  let confidenceLabel = normalizeConfidence(args.draft.confidenceLabel, status);
  let confidenceRationale = readString(args.draft.confidenceRationale)
    ?? "The reviewed Ask agent reasoned only over retrieved evidence refs.";
  const evidenceSufficient = typeof args.draft.evidenceSufficient === "boolean"
    ? args.draft.evidenceSufficient
    : findings.some((finding) => (finding.citationIds?.length ?? 0) > 0);
  const evidenceGap = readString(args.draft.evidenceGap)
    ?? args.resolution.reason
    ?? "The retrieved evidence did not support a stronger answer.";

  if (status === "supported" && findings.every((finding) => (finding.citationIds?.length ?? 0) === 0)) {
    status = "warning";
    confidenceLabel = "low";
    confidenceRationale = "The reasoning draft did not support its claims with valid citations, so the answer was downgraded.";
  }

  if (!evidenceSufficient && status === "supported") {
    status = "warning";
    confidenceLabel = "low";
    confidenceRationale = "The reviewed Ask agent marked the evidence as insufficient, so the answer was downgraded to a warning.";
  }

  return {
    status,
    scopeSummary: readString(args.draft.scopeSummary)
      ?? `Grounded in ${args.refs.length} retrieved evidence refs`,
    confidenceLabel,
    confidenceRationale,
    evidenceSufficient,
    evidenceGap,
    findings: findings.length > 0 ? ensureMinimumParagraphs({
      blocks: [...findings],
      fallbackText: evidenceGap,
    }) : [],
  };
}

export async function runAskAgentReasoning(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
  planner: AskAgentPlannerDraft;
  refs: readonly AskFallbackEvidenceRef[];
  retrievalQuery: AskRetrievalQuery | null;
  retrievalDiagnostics: AskRetrievalDiagnostics | null;
  relationshipCandidates: readonly AskRelationshipCandidate[];
  signal?: AbortSignal;
}) {
  const startedAt = Date.now();
  const completion = await generateJsonCompletion<AskAgentReasoningDraft>({
    tenantId: args.snapshot.tenantId,
    purpose: "accelerator_ask_agentic_reasoning",
    preferredProviders: ["openai", "anthropic"],
    modelByProvider: askModelByProvider(),
    temperature: 0.1,
    maxTokens: 900,
    systemPrompt: [
      "You are the reasoning specialist for a reviewed accelerator operator Ask agent.",
      "Review only the retrieved evidence refs and decide whether the evidence is sufficient.",
      "Do not invent telemetry, metrics, or entities.",
      "Return warning or unsupported when the evidence is thin, conflicted, or missing.",
      "Return JSON only with keys: status, scopeSummary, confidenceLabel, confidenceRationale, evidenceSufficient, evidenceGap, findings.",
      "Each findings item must use keys paragraph and citationIds, and every citation ID must come from the evidence list exactly as written.",
    ].join(" "),
    messages: [{
      role: "user",
      content: buildReasoningPrompt(args),
    }],
    metadata: {
      feature: "accelerator_ask",
      intentId: args.resolution.intentId,
      specialist: "reasoning",
    },
    signal: args.signal,
  });

  return {
    draft: sanitizeReasoningDraft({
      draft: completion.value,
      resolution: args.resolution,
      refs: args.refs,
    }),
    meta: {
      provider: completion.provider,
      model: completion.model,
      auditId: completion.auditId,
      durationMs: Math.max(1, Date.now() - startedAt),
    } satisfies AskAgentAiStepMeta,
  };
}
