import type { AcceleratorRetrievalPlan } from "./retrieval-plan";

export const ACCELERATOR_AI_TRACE_SCHEMA = "accelerator.ai_trace_payload";
export const ACCELERATOR_AI_TRACE_VERSION = 1;

export type AcceleratorAiTracePayload = {
  schema: typeof ACCELERATOR_AI_TRACE_SCHEMA;
  version: typeof ACCELERATOR_AI_TRACE_VERSION;
  traceId: string;
  primitiveRunId: string;
  workflowRunId: string | null;
  retrievalPlan: AcceleratorRetrievalPlan;
  selectedEvidence: readonly {
    source: string;
    id: string;
    citationId: string | null;
  }[];
  promptVersion: string;
  provider: string;
  model: string;
  costUsd: number | null;
  latencyMs: number | null;
  evaluationOutcome: "pass" | "fail" | "not_run";
};

export function buildAcceleratorAiTracePayload(args: {
  traceId: string;
  primitiveRunId: string;
  workflowRunId?: string | null;
  retrievalPlan: AcceleratorRetrievalPlan;
  selectedEvidence?: AcceleratorAiTracePayload["selectedEvidence"];
  promptVersion: string;
  provider: string;
  model: string;
  costUsd?: number | null;
  latencyMs?: number | null;
  evaluationOutcome?: AcceleratorAiTracePayload["evaluationOutcome"];
}): AcceleratorAiTracePayload {
  return {
    schema: ACCELERATOR_AI_TRACE_SCHEMA,
    version: ACCELERATOR_AI_TRACE_VERSION,
    traceId: args.traceId,
    primitiveRunId: args.primitiveRunId,
    workflowRunId: args.workflowRunId ?? null,
    retrievalPlan: args.retrievalPlan,
    selectedEvidence: args.selectedEvidence ?? [],
    promptVersion: args.promptVersion,
    provider: args.provider,
    model: args.model,
    costUsd: args.costUsd ?? null,
    latencyMs: args.latencyMs ?? null,
    evaluationOutcome: args.evaluationOutcome ?? "not_run",
  };
}
