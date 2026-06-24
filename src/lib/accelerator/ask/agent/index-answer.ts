import type { OperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import type {
  AskAnswerBlock,
  AskAnswerPayload,
  AskCitationRef,
  AskFallbackEvidenceRef,
  AskIntentResolution,
  AskRelationshipCandidate,
  AskRetrievalDiagnostics,
} from "../types";
import { buildDirectoryHref } from "../links";
import {
  buildAgentActions,
  buildFreshness,
  confidenceScore,
  pluralize,
  truncateQuestion,
  uniqueById,
} from "./shared";
import {
  buildExecutionSteps,
  finalizeStatus,
  type BuildAskAgenticAnswerCallbacks,
} from "./index-helpers";
import { withAskAnswerScope } from "../scope";
import type {
  AskAgentAiStepMeta,
  AskAgentReasoningResult,
  AskAgentTraceAccumulatorStep,
} from "./types";

type AskAgentSynthesisOutput = {
  blocks: readonly AskAnswerBlock[];
  meta: Pick<AskAgentAiStepMeta, "provider" | "model" | "auditId">;
};

export function buildAgenticUnavailableAnswer(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
  reason: string;
}) {
  const freshness = buildFreshness(args.snapshot.generatedAt);
  return withAskAnswerScope({
    answer: {
    questionText: args.resolution.queryText,
    intentId: args.resolution.intentId,
    status: "warning" as const,
    title: truncateQuestion(args.resolution.title),
    scopeSummary: "Reviewed agent unavailable",
    freshness,
    confidence: {
      label: "low" as const,
      score: 0.24,
      rationale: "The reviewed Ask agent could not complete safely, so the answer stayed inside deterministic guardrails.",
    },
    blocks: [
      {
        kind: "paragraph" as const,
        text: args.reason,
      },
      {
        kind: "paragraph" as const,
        text: "Phase 1 Ask still supports stale profiles, low-signal profiles, cohort clusters, founder intros, mentor fits, campaign targets, recent changes, and founder summaries.",
      },
    ],
    executionSteps: [
      {
        id: "scope",
        label: "Loaded the operator snapshot and routed the query to the reviewed Ask agent",
        countLabel: `${args.snapshot.founderDetails.length} founders · ${args.snapshot.mentors.length} mentors`,
      },
      {
        id: "guardrail",
        label: "Stopped before returning an unsafe reviewed answer",
        detail: "agent fallback guardrail",
      },
    ],
    citations: [],
    artifacts: [],
    actions: [
      {
        id: "open-directory-query",
        label: "Open directory for this query",
        href: buildDirectoryHref(args.snapshot, args.resolution.queryText),
        tone: "primary" as const,
      },
    ],
    generation: {
      mode: "deterministic" as const,
      provider: null,
      model: null,
      auditId: null,
    },
    agentTrace: null,
    exportData: null,
    } satisfies AskAnswerPayload,
    snapshot: args.snapshot,
    resolution: args.resolution,
  });
}

export async function finalizeAskAgenticAnswer(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
  reasoning: AskAgentReasoningResult;
  synthesis: AskAgentSynthesisOutput;
  retrievedRefs: readonly AskFallbackEvidenceRef[];
  retrievalDiagnostics: AskRetrievalDiagnostics | null;
  relationshipCandidates: readonly AskRelationshipCandidate[];
  traceSteps: readonly AskAgentTraceAccumulatorStep[];
  callbacks?: BuildAskAgenticAnswerCallbacks;
}) {
  const evidenceById = new Map(args.retrievedRefs.map((ref) => [ref.id, ref] as const));
  const citedRefs = uniqueById(
    args.synthesis.blocks
      .flatMap((block) => block.citationIds ?? [])
      .map((citationId) => evidenceById.get(citationId))
      .filter((ref): ref is AskFallbackEvidenceRef => Boolean(ref)),
  );
  const citations = citedRefs.map((ref) => ({
    id: ref.id,
    kind: ref.kind,
    title: ref.title,
    summary: ref.summary,
    href: ref.href ?? null,
    portalId: ref.portalId ?? null,
    mentorId: ref.mentorId ?? null,
  })) satisfies AskCitationRef[];
  const finalStatus = finalizeStatus({
    reasoning: args.reasoning,
    citations,
    retrievalDiagnostics: args.retrievalDiagnostics,
  });
  const answer: AskAnswerPayload = withAskAnswerScope({
    answer: {
    questionText: args.resolution.queryText,
    intentId: args.resolution.intentId,
    status: finalStatus.status,
    title: truncateQuestion(args.resolution.title),
    scopeSummary: args.reasoning.scopeSummary || `Grounded in ${pluralize(citations.length, "citation")}`,
    freshness: buildFreshness(args.snapshot.generatedAt),
    confidence: {
      label: finalStatus.confidenceLabel,
      score: confidenceScore(finalStatus.confidenceLabel),
      rationale: finalStatus.confidenceRationale,
    },
    blocks: args.synthesis.blocks,
    executionSteps: buildExecutionSteps(args.traceSteps),
    citations,
    artifacts: [],
    actions: buildAgentActions({
      snapshot: args.snapshot,
      resolution: args.resolution,
      citedRefs,
      relationshipCandidates: args.relationshipCandidates,
    }),
    generation: {
      mode: "agentic_reviewed",
      provider: args.synthesis.meta.provider,
      model: args.synthesis.meta.model,
      auditId: args.synthesis.meta.auditId,
    },
    agentTrace: {
      routingReason: args.resolution.routingReason,
      steps: [...args.traceSteps],
    },
    retrievalDiagnostics: args.retrievalDiagnostics,
    exportData: null,
    },
    snapshot: args.snapshot,
    resolution: args.resolution,
  });

  if (args.callbacks?.onAnswerBlock) {
    for (let index = 0; index < answer.blocks.length; index += 1) {
      await args.callbacks.onAnswerBlock(answer.blocks[index]!, index);
    }
  }
  if (args.callbacks?.onActions) {
    await args.callbacks.onActions(answer.actions);
  }

  return answer;
}
