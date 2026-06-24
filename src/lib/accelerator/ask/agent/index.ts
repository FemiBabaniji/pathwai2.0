import { isAiAbortError } from "@/lib/ai/client";
import type { OperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import type {
  AskAnswerPayload,
  AskIntentResolution,
} from "../types";
import { buildAskLlmFallbackAnswer } from "../llm-fallback";
import {
  buildAgenticUnavailableAnswer,
  finalizeAskAgenticAnswer,
} from "./index-answer";
import {
  buildEvidencePreview,
  collectRelationshipCandidates,
  collectRetrievedRefs,
  emitLifecycleStep,
  mergeRetrievalDiagnostics,
  traceStepFromToolResult,
  type BuildAskAgenticAnswerCallbacks,
} from "./index-helpers";
import { runAskAgentPlanner } from "./planner";
import { runAskAgentReasoning } from "./reasoning";
import {
  formatStepDetail,
  policyFailureReason,
} from "./shared";
import { runAskAgentSynthesis } from "./synthesis";
import { buildAskAgentToolContext } from "./tools";
import type {
  AskAgentTraceAccumulatorStep,
  AskAgentToolResult,
} from "./types";

export async function buildAskAgenticAnswer(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
  signal?: AbortSignal;
  callbacks?: BuildAskAgenticAnswerCallbacks;
}): Promise<AskAnswerPayload> {
  const toolContext = buildAskAgentToolContext(args);
  const evidencePreview = buildEvidencePreview(toolContext.preview.refs);

  try {
    const traceSteps: AskAgentTraceAccumulatorStep[] = [];
    await emitLifecycleStep(args.callbacks?.onStepStarted, {
      id: "planner",
      specialist: "planner",
      label: "Planning a reviewed Ask run over bounded read-only tools",
    });

    const planner = await runAskAgentPlanner({
      snapshot: args.snapshot,
      resolution: args.resolution,
      signal: args.signal,
      evidencePreview: {
        tenantSummary: toolContext.evidence.tenantSummary,
        freshnessLabel: toolContext.evidence.freshnessLabel,
        ...evidencePreview,
      },
    });
    traceSteps.push({
      id: "planner",
      specialist: "planner",
      label: "Planned a reviewed Ask run over bounded read-only tools",
      detail: formatStepDetail({
        provider: planner.meta.provider,
        model: planner.meta.model,
        extra: planner.draft.summary,
      }),
      countLabel: `${planner.draft.retrievalPasses.length} retrieval pass${planner.draft.retrievalPasses.length === 1 ? "" : "es"}`,
      provider: planner.meta.provider,
      model: planner.meta.model,
      auditId: planner.meta.auditId,
      durationMs: planner.meta.durationMs,
    });
    await emitLifecycleStep(args.callbacks?.onStepCompleted, traceSteps[traceSteps.length - 1]!);

    const retrievalResults: AskAgentToolResult[] = [];
    for (const pass of planner.draft.retrievalPasses) {
      for (const request of pass.requests) {
        await emitLifecycleStep(args.callbacks?.onStepStarted, {
          id: `retrieval-${retrievalResults.length + 1}`,
          specialist: "retrieval",
          label: "Retrieving bounded snapshot evidence",
          toolName: request.tool,
        });
        const result = toolContext.execute(request);
        retrievalResults.push(result);
        traceSteps.push(traceStepFromToolResult({
          result,
          index: retrievalResults.length - 1,
        }));
        await emitLifecycleStep(args.callbacks?.onStepCompleted, traceSteps[traceSteps.length - 1]!);
      }
    }

    const retrievedRefs = collectRetrievedRefs(retrievalResults);
    const retrievalDiagnostics = mergeRetrievalDiagnostics({
      preview: toolContext.preview.diagnostics,
      previewRefs: toolContext.preview.refs,
      results: retrievalResults,
    });
    const relationshipCandidates = collectRelationshipCandidates({
      preview: toolContext.preview.bundle.relationshipCandidates,
      results: retrievalResults,
    });
    const retrievalQuery = retrievalResults.find((result) => result.retrievalQuery)?.retrievalQuery
      ?? toolContext.preview.query;

    if (retrievedRefs.length === 0) {
      if (args.resolution.status === "unsupported") {
        return buildAskLlmFallbackAnswer(args);
      }
      return buildAgenticUnavailableAnswer({
        snapshot: args.snapshot,
        resolution: args.resolution,
        reason: "The reviewed Ask retrieval layer could not assemble grounded evidence for this question.",
      });
    }

    await emitLifecycleStep(args.callbacks?.onStepStarted, {
      id: "reasoning",
      specialist: "reasoning",
      label: "Checking evidence sufficiency and resolving grounded themes",
    });
    const reasoning = await runAskAgentReasoning({
      snapshot: args.snapshot,
      resolution: args.resolution,
      planner: planner.draft,
      refs: retrievedRefs,
      retrievalQuery,
      retrievalDiagnostics,
      relationshipCandidates,
      signal: args.signal,
    });
    traceSteps.push({
      id: "reasoning",
      specialist: "reasoning",
      label: "Checked evidence sufficiency and resolved grounded themes",
      detail: formatStepDetail({
        provider: reasoning.meta.provider,
        model: reasoning.meta.model,
        extra: reasoning.draft.evidenceSufficient ? "evidence sufficient" : reasoning.draft.evidenceGap,
      }),
      countLabel: `${reasoning.draft.findings.length} finding${reasoning.draft.findings.length === 1 ? "" : "s"}`,
      provider: reasoning.meta.provider,
      model: reasoning.meta.model,
      auditId: reasoning.meta.auditId,
      durationMs: reasoning.meta.durationMs,
    });
    await emitLifecycleStep(args.callbacks?.onStepCompleted, traceSteps[traceSteps.length - 1]!);

    await emitLifecycleStep(args.callbacks?.onStepStarted, {
      id: "synthesis",
      specialist: "synthesis",
      label: "Composing the operator-facing answer from approved evidence",
    });
    const synthesis = await runAskAgentSynthesis({
      snapshot: args.snapshot,
      resolution: args.resolution,
      reasoning: reasoning.draft,
      refs: retrievedRefs,
      signal: args.signal,
    });
    traceSteps.push({
      id: "synthesis",
      specialist: "synthesis",
      label: "Composed the operator-facing answer from approved evidence",
      detail: formatStepDetail({
        provider: synthesis.meta.provider,
        model: synthesis.meta.model,
      }),
      countLabel: `${synthesis.blocks.length} block${synthesis.blocks.length === 1 ? "" : "s"}`,
      provider: synthesis.meta.provider,
      model: synthesis.meta.model,
      auditId: synthesis.meta.auditId,
      durationMs: synthesis.meta.durationMs,
    });
    await emitLifecycleStep(args.callbacks?.onStepCompleted, traceSteps[traceSteps.length - 1]!);

    return finalizeAskAgenticAnswer({
      snapshot: args.snapshot,
      resolution: {
        ...args.resolution,
        routingReason: planner.draft.routingRationale || args.resolution.routingReason,
      },
      reasoning: reasoning.draft,
      synthesis: {
        blocks: synthesis.blocks,
        meta: synthesis.meta,
      },
      retrievedRefs,
      retrievalDiagnostics,
      relationshipCandidates,
      traceSteps,
      callbacks: args.callbacks,
    });
  } catch (error) {
    if (isAiAbortError(error)) {
      throw error;
    }
    const policyReason = policyFailureReason(error);
    if (policyReason) {
      return buildAgenticUnavailableAnswer({
        snapshot: args.snapshot,
        resolution: args.resolution,
        reason: policyReason,
      });
    }
    if (args.resolution.status === "unsupported") {
      return buildAskLlmFallbackAnswer(args);
    }
    return buildAgenticUnavailableAnswer({
      snapshot: args.snapshot,
      resolution: args.resolution,
      reason: "The reviewed Ask agent could not complete this ambiguous query safely, so the thread stayed inside guardrails.",
    });
  }
}
