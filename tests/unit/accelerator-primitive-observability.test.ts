import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { runWithObservabilityContext } from "@/lib/observability/logger";
import {
  ACCELERATOR_PRIMITIVE_CONSOLE_ERROR_ALLOWLIST,
  ACCELERATOR_PRIMITIVE_CONSOLE_ERROR_GUARDED_PATHS,
  AcceleratorPrimitiveRuntime,
  buildAcceleratorAiTracePayload,
  buildAcceleratorPrimitiveSentryFingerprint,
  buildAcceleratorRetrievalPlan,
  type AcceleratorPrimitiveRunRecord,
} from "@/lib/accelerator/primitives";

function listFiles(target: string): string[] {
  const absolute = path.join(process.cwd(), target);
  if (!fs.existsSync(absolute)) return [];
  const stats = fs.statSync(absolute);
  if (stats.isFile()) return [absolute];
  return fs.readdirSync(absolute).flatMap((entry) => {
    const child = path.join(target, entry);
    const childAbsolute = path.join(process.cwd(), child);
    if (fs.statSync(childAbsolute).isDirectory()) return listFiles(child);
    return child.endsWith(".ts") || child.endsWith(".tsx") ? [childAbsolute] : [];
  });
}

describe("accelerator primitive observability", () => {
  it("declares OpenTelemetry and Langfuse dependencies for primitive and AI traces", () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(process.cwd(), "package.json"), "utf8")) as {
      dependencies?: Record<string, string>;
    };

    expect(pkg.dependencies).toMatchObject({
      "@opentelemetry/api": "^1.9.1",
      langfuse: "^3.38.20",
    });
  });

  it("adds primitive log context to runtime records and handler context", async () => {
    const runtime = new AcceleratorPrimitiveRuntime();
    const records: AcceleratorPrimitiveRunRecord[] = [];

    const output = await runWithObservabilityContext({
      requestId: "request-1",
      route: "/api/test",
      runtime: "route",
      runtimeFamily: "accelerator",
      routeFamily: "founder_portal",
    }, async () => runtime.run({
      primitiveId: "accelerator.ingest.document_upload",
      actor: { actorId: "actor-1", actorClass: "founder", tenantId: "tenant-1", portalId: "portal-1" },
      scope: { tenantId: "tenant-1", portalId: "portal-1", requestedSurface: "portal" },
      input: { fileRef: "deck.pdf" },
      store: {
        rememberIdempotency: () => undefined,
        recordRun: (record) => {
          records.push(record);
        },
      },
      workflow: {
        workflowDefinitionId: "accelerator.workflow.document_upload",
        store: {
          recordWorkflowRun: () => undefined,
          recordBlockRun: () => undefined,
        },
      },
      handler: (_input, context) => ({
        status: "ready",
        requestId: context.observability.requestId,
        workflowRunId: context.observability.workflowRunId,
      }),
    }));

    expect(output).toMatchObject({
      status: "ready",
      requestId: "request-1",
      workflowRunId: expect.any(String),
    });
    expect(records).toHaveLength(2);
    expect(records[0]?.observability).toMatchObject({
      schema: "accelerator.primitive_observability",
      requestId: "request-1",
      actorId: "actor-1",
      tenantId: "tenant-1",
      portalId: "portal-1",
      primitiveId: "accelerator.ingest.document_upload",
      releaseId: expect.stringContaining("accelerator-release:"),
      policyDecisionId: expect.stringContaining("primitive-policy:"),
      workflowRunId: expect.any(String),
      runtimeFamily: "accelerator",
      routeFamily: "founder_portal",
    });
    expect(records[1]?.observability.cacheTags).toEqual(expect.arrayContaining([
      "accelerator-pack-core:tenant-1:portal-1",
    ]));
  });

  it("builds stable Sentry fingerprints by primitive id and error class", () => {
    expect(buildAcceleratorPrimitiveSentryFingerprint({
      primitiveId: "accelerator.index.document_context",
      errorClass: "vector",
    })).toEqual([
      "accelerator-primitive",
      "accelerator.index.document_context",
      "vector",
    ]);
  });

  it("builds Langfuse-ready AI trace payloads with retrieval, model, cost, and eval metadata", () => {
    const retrievalPlan = buildAcceleratorRetrievalPlan({
      query: "Which deck source supports traction?",
      tenantId: "tenant-1",
      portalId: "portal-1",
      actorClass: "operator",
      surface: "ai",
      maxEvidenceItems: 8,
    });
    const payload = buildAcceleratorAiTracePayload({
      traceId: "trace-1",
      primitiveRunId: "run-1",
      workflowRunId: "workflow-1",
      retrievalPlan,
      selectedEvidence: [{ source: "document_index", id: "chunk-1", citationId: "cite-1" }],
      promptVersion: "accelerator.ask.prompt@2026-05-16.1",
      provider: "openai",
      model: "gpt-4o-mini",
      costUsd: 0.012,
      latencyMs: 842,
      evaluationOutcome: "pass",
    });

    expect(payload).toMatchObject({
      schema: "accelerator.ai_trace_payload",
      traceId: "trace-1",
      primitiveRunId: "run-1",
      workflowRunId: "workflow-1",
      promptVersion: "accelerator.ask.prompt@2026-05-16.1",
      model: "gpt-4o-mini",
      evaluationOutcome: "pass",
    });
    expect(payload.retrievalPlan.outputs.citations).toBe(true);
    expect(payload.selectedEvidence[0]).toMatchObject({ citationId: "cite-1" });
  });

  it("keeps console.error out of primitive paths except allowed process bootstrap files", () => {
    const guardedFiles = ACCELERATOR_PRIMITIVE_CONSOLE_ERROR_GUARDED_PATHS.flatMap(listFiles);
    const allowlist = new Set(ACCELERATOR_PRIMITIVE_CONSOLE_ERROR_ALLOWLIST.map((file) => path.join(process.cwd(), file)));
    const offenders = guardedFiles.filter((file) => {
      if (allowlist.has(file)) return false;
      return fs.readFileSync(file, "utf8").includes("console.error");
    });

    expect(offenders.map((file) => path.relative(process.cwd(), file))).toEqual([]);
  });
});
