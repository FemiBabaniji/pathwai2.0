import type {
  AskAnswerPayload,
  AskExecutionStep,
  AskFallbackEvidenceRef,
  AskRelationshipCandidate,
  AskRetrievalDiagnostics,
} from "../types";
import {
  normalizeConfidence,
  uniqueById,
} from "./shared";
import type {
  AskAgentReasoningResult,
  AskAgentToolResult,
  AskAgentTraceAccumulatorStep,
} from "./types";

export type BuildAskAgenticAnswerCallbacks = {
  onActions?: (actions: readonly AskAnswerPayload["actions"][number][]) => void | Promise<void>;
  onAnswerBlock?: (block: AskAnswerPayload["blocks"][number], index: number) => void | Promise<void>;
  onStepCompleted?: (step: AskAgentTraceAccumulatorStep) => void | Promise<void>;
  onStepStarted?: (step: AskAgentTraceAccumulatorStep) => void | Promise<void>;
};

export async function emitLifecycleStep(
  callback: ((step: AskAgentTraceAccumulatorStep) => void | Promise<void>) | undefined,
  step: AskAgentTraceAccumulatorStep,
) {
  if (!callback) return;
  await callback(step);
}

export function buildEvidencePreview(refs: readonly AskFallbackEvidenceRef[]) {
  return {
    founderCount: refs.filter((ref) => ref.kind === "founder" || ref.kind === "data_pack").length,
    mentorCount: refs.filter((ref) => ref.kind === "mentor").length,
    insightCount: refs.filter((ref) => ref.kind === "insight").length,
    recommendationCount: refs.filter((ref) => ref.kind === "recommendation").length,
    historyCount: refs.filter((ref) => ref.kind === "history").length,
    activityCount: refs.filter((ref) => ref.kind === "activity" || ref.kind === "document").length,
    campaignSegmentCount: refs.filter((ref) => ref.kind === "campaign_segment").length,
  };
}

export function buildExecutionSteps(traceSteps: readonly AskAgentTraceAccumulatorStep[]) {
  return traceSteps.map((step) => ({
    id: step.id,
    label: step.label,
    detail: step.detail ?? null,
    countLabel: step.countLabel ?? null,
  })) satisfies AskExecutionStep[];
}

export function collectRetrievedRefs(results: readonly AskAgentToolResult[]) {
  return uniqueById(results.flatMap((result) => result.refs));
}

export function collectRelationshipCandidates(args: {
  preview: readonly AskRelationshipCandidate[];
  results: readonly AskAgentToolResult[];
}) {
  return uniqueById([
    ...args.preview,
    ...args.results.flatMap((result) => result.relationshipCandidates ?? []),
  ]);
}

export function mergeRetrievalDiagnostics(args: {
  preview: AskRetrievalDiagnostics | null;
  previewRefs: readonly AskFallbackEvidenceRef[];
  results: readonly AskAgentToolResult[];
}) {
  const diagnostics = [
    args.preview,
    ...args.results.map((result) => result.retrievalDiagnostics ?? null),
  ].filter((entry): entry is AskRetrievalDiagnostics => Boolean(entry));

  if (diagnostics.length === 0) return null;

  const mergedRefs = uniqueById([
    ...args.previewRefs,
    ...args.results.flatMap((result) => result.refs),
  ]);
  const entityCandidates = uniqueById(
    args.results.flatMap((result) => result.entityCandidates ?? []),
  );
  const relationshipCandidates = uniqueById(
    args.results.flatMap((result) => result.relationshipCandidates ?? []),
  );
  const ambiguityFlags = [...new Set(diagnostics.flatMap((entry) => entry.ambiguityFlags))];
  const conflictFlags = [...new Set(diagnostics.flatMap((entry) => entry.conflictFlags))];

  return {
    questionClass: diagnostics[diagnostics.length - 1]!.questionClass,
    totalDocCount: Math.max(...diagnostics.map((entry) => entry.totalDocCount)),
    matchedDocCount: Math.max(...diagnostics.map((entry) => entry.matchedDocCount)),
    evidenceDocCount: Math.max(
      mergedRefs.length,
      ...diagnostics.map((entry) => entry.evidenceDocCount),
    ),
    entityCandidateCount: Math.max(
      entityCandidates.length,
      ...diagnostics.map((entry) => entry.entityCandidateCount),
    ),
    relationshipCandidateCount: Math.max(
      relationshipCandidates.length,
      ...diagnostics.map((entry) => entry.relationshipCandidateCount),
    ),
    evidenceTypeCount: Math.max(
      new Set(mergedRefs.map((ref) => ref.kind)).size,
      ...diagnostics.map((entry) => entry.evidenceTypeCount),
    ),
    ambiguityFlags,
    conflictFlags,
    minimumEvidenceSatisfied: diagnostics.some((entry) => entry.minimumEvidenceSatisfied),
  } satisfies AskRetrievalDiagnostics;
}

export function traceStepFromToolResult(args: {
  result: AskAgentToolResult;
  index: number;
}) {
  const relationshipCount = args.result.relationshipCandidates?.length ?? 0;
  const entityCount = args.result.entityCandidates?.length ?? 0;
  const countLabel = relationshipCount > 0
    ? `${args.result.refs.length} refs · ${relationshipCount} relationship${relationshipCount === 1 ? "" : "s"}`
    : entityCount > 0
      ? `${args.result.refs.length} refs · ${entityCount} entit${entityCount === 1 ? "y" : "ies"}`
      : `${args.result.refs.length} refs`;

  return {
    id: `retrieval-${args.index + 1}`,
    specialist: "retrieval" as const,
    label: args.result.label,
    detail: args.result.detail ?? null,
    toolName: args.result.tool,
    countLabel,
  } satisfies AskAgentTraceAccumulatorStep;
}

export function finalizeStatus(args: {
  reasoning: AskAgentReasoningResult;
  citations: readonly { id: string }[];
  retrievalDiagnostics: AskRetrievalDiagnostics | null;
}) {
  let status = args.reasoning.status;
  let confidenceLabel = normalizeConfidence(args.reasoning.confidenceLabel, status);
  let confidenceRationale = args.reasoning.confidenceRationale;

  if (status === "supported" && args.citations.length === 0) {
    status = "warning";
    confidenceLabel = "low";
    confidenceRationale = "The reviewed Ask agent produced an answer without grounded citations, so the result was downgraded to a warning.";
  }

  if (
    args.retrievalDiagnostics
    && !args.retrievalDiagnostics.minimumEvidenceSatisfied
    && status === "supported"
  ) {
    status = "warning";
    confidenceLabel = "low";
    confidenceRationale = "The retrieval layer did not satisfy the minimum evidence bar for this question class, so the answer was downgraded.";
  }

  return {
    status,
    confidenceLabel,
    confidenceRationale,
  };
}
