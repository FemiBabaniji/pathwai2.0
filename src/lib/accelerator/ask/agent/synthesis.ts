import { generateJsonCompletion } from "@/lib/ai/client";
import type { OperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import type {
  AskAnswerBlock,
  AskFallbackEvidenceRef,
  AskIntentResolution,
} from "../types";
import {
  askModelByProvider,
  ensureMinimumParagraphs,
  readString,
} from "./shared";
import type {
  AskAgentAiStepMeta,
  AskAgentReasoningResult,
  AskAgentSynthesisDraft,
} from "./types";

function buildSynthesisPrompt(args: {
  resolution: AskIntentResolution;
  reasoning: AskAgentReasoningResult;
  refs: readonly AskFallbackEvidenceRef[];
}) {
  const approvedCitations = new Set(
    (args.reasoning.findings ?? []).flatMap((finding) => finding.citationIds ?? []),
  );
  const evidenceLines = args.refs
    .filter((ref) => approvedCitations.size === 0 || approvedCitations.has(ref.id))
    .map((ref) => `- ${ref.id} | ${ref.kind} | ${ref.title} | ${ref.promptText}`)
    .join("\n");
  const findingLines = (args.reasoning.findings ?? []).map((finding, index) => (
    `- finding_${index + 1}: ${finding.text ?? ""} | citations=${(finding.citationIds ?? []).join(", ")}`
  )).join("\n");

  return [
    `Question: ${args.resolution.queryText}`,
    `Reviewed status: ${args.reasoning.status ?? "unsupported"}`,
    `Scope summary: ${args.reasoning.scopeSummary ?? "n/a"}`,
    `Confidence: ${args.reasoning.confidenceLabel ?? "low"} | ${args.reasoning.confidenceRationale ?? "n/a"}`,
    `Evidence sufficient: ${args.reasoning.evidenceSufficient ? "yes" : "no"}`,
    args.reasoning.evidenceGap ? `Evidence gap: ${args.reasoning.evidenceGap}` : null,
    "Approved findings:",
    findingLines || "- none",
    "Approved evidence refs:",
    evidenceLines || "- none",
  ].filter(Boolean).join("\n");
}

function sanitizeSynthesisDraft(args: {
  draft: AskAgentSynthesisDraft | null | undefined;
  reasoning: AskAgentReasoningResult;
}) {
  const approvedCitationIds = new Set(
    (args.reasoning.findings ?? []).flatMap((finding) => finding.citationIds ?? []),
  );

  const rawBlocks = Array.isArray(args.draft?.blocks) ? args.draft.blocks : [];
  const fallbackCitationIdsByIndex = (args.reasoning.findings ?? []).map((finding) => (
    (finding.citationIds ?? []).filter((citationId) => approvedCitationIds.has(citationId))
  ));
  const firstAvailableFallbackCitationIds = fallbackCitationIdsByIndex.find((citationIds) => citationIds.length > 0) ?? [];
  const blocks = rawBlocks.flatMap((block, index) => {
    const text = readString(block?.paragraph);
    if (!text) return [];
    const draftCitationIds: string[] = Array.isArray(block?.citationIds)
      ? [...new Set((block.citationIds as readonly unknown[]).filter((citationId): citationId is string => (
        typeof citationId === "string" && approvedCitationIds.has(citationId)
      )))]
      : [];
    const citationIds = draftCitationIds.length > 0
      ? draftCitationIds
      : (fallbackCitationIdsByIndex[index] ?? firstAvailableFallbackCitationIds);
    return [{
      kind: "paragraph" as const,
      text,
      citationIds,
    } satisfies AskAnswerBlock];
  }).slice(0, 4);

  if (blocks.length > 0) {
    return ensureMinimumParagraphs({
      blocks,
      fallbackText: args.reasoning.evidenceGap ?? "The bounded evidence remained too thin for a fuller answer.",
    });
  }

  const fallbackBlocks = (args.reasoning.findings ?? []).flatMap((finding) => {
    const text = readString(finding.text);
    if (!text) return [];
    return [{
      kind: "paragraph" as const,
      text,
      citationIds: (finding.citationIds ?? []).filter((citationId) => approvedCitationIds.has(citationId)),
    } satisfies AskAnswerBlock];
  }).slice(0, 4);

  if (fallbackBlocks.length > 0) {
    return ensureMinimumParagraphs({
      blocks: fallbackBlocks,
      fallbackText: args.reasoning.evidenceGap ?? "The bounded evidence remained too thin for a fuller answer.",
    });
  }

  return ensureMinimumParagraphs({
    blocks: [],
    fallbackText: args.reasoning.evidenceGap ?? "The bounded evidence remained too thin for a fuller answer.",
  });
}

export async function runAskAgentSynthesis(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
  reasoning: AskAgentReasoningResult;
  refs: readonly AskFallbackEvidenceRef[];
  signal?: AbortSignal;
}) {
  const startedAt = Date.now();
  const completion = await generateJsonCompletion<AskAgentSynthesisDraft>({
    tenantId: args.snapshot.tenantId,
    purpose: "accelerator_ask_agentic_synthesis",
    preferredProviders: ["openai", "anthropic"],
    modelByProvider: askModelByProvider(),
    temperature: 0.1,
    maxTokens: 900,
    systemPrompt: [
      "You are the synthesis specialist for a reviewed accelerator operator Ask agent.",
      "Rewrite the approved findings into 2 to 4 grounded prose blocks for an operator user.",
      "Do not add claims beyond the approved findings or approved evidence refs.",
      "Keep citation IDs unchanged and cite only from the approved finding citations.",
      "Return JSON only with the key blocks. Each blocks item must use keys paragraph and citationIds.",
    ].join(" "),
    messages: [{
      role: "user",
      content: buildSynthesisPrompt(args),
    }],
    metadata: {
      feature: "accelerator_ask",
      intentId: args.resolution.intentId,
      specialist: "synthesis",
    },
    signal: args.signal,
  });

  return {
    draft: completion.value,
    blocks: sanitizeSynthesisDraft({
    draft: completion.value,
    reasoning: args.reasoning,
    }),
    meta: {
      provider: completion.provider,
      model: completion.model,
      auditId: completion.auditId,
      durationMs: Math.max(1, Date.now() - startedAt),
    } satisfies AskAgentAiStepMeta,
  };
}
