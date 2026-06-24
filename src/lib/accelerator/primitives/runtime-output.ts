import { SpanStatusCode, trace } from "@opentelemetry/api";
import type { AcceleratorPrimitiveLogContext } from "./observability";
import { AcceleratorPrimitivePolicyError } from "./policy";

export async function runAcceleratorPrimitiveSpan<T>(
  observability: AcceleratorPrimitiveLogContext,
  run: () => Promise<T> | T,
) {
  const tracer = trace.getTracer("accelerator.primitives");
  return tracer.startActiveSpan(`accelerator.primitive.${observability.primitiveId}`, (span) => {
    span.setAttributes({
      "accelerator.primitive.id": observability.primitiveId,
      "accelerator.primitive.release_id": observability.releaseId,
      "accelerator.tenant_id": observability.tenantId,
      "accelerator.portal_id": observability.portalId ?? "",
      "accelerator.workflow_run_id": observability.workflowRunId ?? "",
      "accelerator.policy_decision_id": observability.policyDecisionId,
    });

    return Promise.resolve()
      .then(run)
      .then((value) => {
        span.setStatus({ code: SpanStatusCode.OK });
        return value;
      }, (error: unknown) => {
        span.recordException(error instanceof Error ? error : new Error("Unknown primitive span error"));
        span.setStatus({
          code: SpanStatusCode.ERROR,
          message: error instanceof Error ? error.message : "Unknown primitive span error",
        });
        throw error;
      })
      .finally(() => span.end());
  });
}

export function classifyAcceleratorPrimitiveError(error: unknown) {
  if (error instanceof AcceleratorPrimitivePolicyError) return "policy";
  if (error instanceof Error && /validation/i.test(error.message)) return "validation";
  if (error instanceof Error && /conflict|idempotency/i.test(error.message)) return "conflict";
  if (error instanceof Error && /timeout|budget/i.test(error.message)) return "timeout";
  if (error instanceof Error && /vector|embedding/i.test(error.message)) return "vector";
  if (error instanceof Error && /mcp/i.test(error.message)) return "mcp";
  if (error instanceof Error && /projection|cache/i.test(error.message)) return "projection";
  if (error instanceof Error) return "resource";
  return "unknown";
}

export function summarizeAcceleratorPrimitiveOutput(output: unknown): Record<string, unknown> {
  if (output && typeof output === "object" && !Array.isArray(output)) {
    const record = output as Record<string, unknown>;
    return {
      keys: Object.keys(record).sort().slice(0, 20),
      status: typeof record.status === "string" ? record.status : null,
      id: typeof record.id === "string" ? record.id : null,
    };
  }

  return {
    type: output === null ? "null" : typeof output,
  };
}
