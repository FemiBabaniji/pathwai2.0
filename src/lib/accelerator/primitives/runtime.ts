import {
  type AcceleratorPrimitiveContract,
  type AcceleratorPrimitiveContractAlias,
} from "@/lib/accelerator/packet/primitive-contracts";
import {
  type AcceleratorPrimitiveLogContext,
} from "./observability";
import type {
  AcceleratorPrimitiveActor,
  AcceleratorPrimitivePolicyDecision,
  AcceleratorPrimitiveScope,
} from "./policy";
import { type AcceleratorPrimitiveRelease } from "./release";
import {
  type AcceleratorPrimitiveResourceHandle,
} from "./resources";
import {
  assertAcceleratorPrimitiveRunStore,
  resolveDefaultAcceleratorPrimitiveRecordingMode,
  type AcceleratorPrimitiveRecordingMode,
  type AcceleratorPrimitiveRunStore,
} from "./runtime-store";
import {
  runAcceleratorPrimitiveSpan,
} from "./runtime-output";
import {
  buildAcceleratorPrimitiveHandlerContext,
  buildAcceleratorPrimitivePreparedRun,
  buildAcceleratorPrimitiveRunBase,
  buildAcceleratorPrimitiveRunRecord,
  finishAcceleratorPrimitiveCacheInvalidation,
  type AcceleratorPrimitivePreparedRun,
} from "./runtime-session";
import {
  buildAcceleratorWorkflowBlockRun,
  type AcceleratorWorkflowRunStore,
} from "./workflow";

export type AcceleratorPrimitiveRunStatus = "started" | "succeeded" | "failed";

export type AcceleratorPrimitiveRunRecord = {
  runId: string;
  primitiveId: string;
  tenantId: string;
  portalId: string | null;
  dataPlaneId?: string | null;
  runtimeScopeId?: string | null;
  projectionTargetId?: string | null;
  projectionTargetKind?: string | null;
  actorId: string | null;
  actorClass: string;
  requestedSurface: string;
  releaseId: string;
  inputHash: string;
  outputHash: string | null;
  responseSummary: Record<string, unknown> | null;
  idempotencyKey: string;
  status: AcceleratorPrimitiveRunStatus;
  startedAt: string;
  completedAt: string | null;
  errorClass: string | null;
  errorMessage: string | null;
  cacheTags: readonly string[];
  resourceHandles: readonly AcceleratorPrimitiveResourceHandle[];
  policyDecision: AcceleratorPrimitivePolicyDecision;
  observability: AcceleratorPrimitiveLogContext;
  metadata: Record<string, unknown>;
};

export type AcceleratorPrimitiveHandlerContext = {
  runId: string;
  contract: AcceleratorPrimitiveContract;
  contractAlias: AcceleratorPrimitiveContractAlias | null;
  actor: AcceleratorPrimitiveActor;
  scope: AcceleratorPrimitiveScope;
  release: AcceleratorPrimitiveRelease;
  policy: AcceleratorPrimitivePolicyDecision;
  resources: readonly AcceleratorPrimitiveResourceHandle[];
  cacheTags: readonly string[];
  inputHash: string;
  idempotencyKey: string;
  observability: AcceleratorPrimitiveLogContext;
};

export type AcceleratorPrimitivePolicyGateEvidence = {
  gate: string;
  evidenceId: string;
  evidenceKind: "review_decision" | "consent_record" | "authority_receipt";
  status: "approved" | "verified";
  source: string;
  verifiedAt: string;
};

export type AcceleratorPrimitivePolicyGateVerifier = (args: {
  gate: string;
  evidence: AcceleratorPrimitivePolicyGateEvidence;
  primitiveId: string;
  canonicalPrimitiveId: string;
  actor: AcceleratorPrimitiveActor;
  scope: AcceleratorPrimitiveScope;
}) => boolean | Promise<boolean>;

export type AcceleratorPrimitiveHandler<Input = unknown, Output = unknown> = (
  input: Input,
  context: AcceleratorPrimitiveHandlerContext,
) => Promise<Output> | Output;

export type AcceleratorPrimitiveRunArgs<Input, Output> = {
  primitiveId: string;
  actor: AcceleratorPrimitiveActor;
  scope: AcceleratorPrimitiveScope;
  input: Input;
  handler?: AcceleratorPrimitiveHandler<Input, Output>;
  release?: AcceleratorPrimitiveRelease;
  idempotencyKey?: string | null;
  runId?: string | null;
  metadata?: Record<string, unknown> | null;
  policyGates?: readonly string[] | null;
  policyGateEvidence?: readonly AcceleratorPrimitivePolicyGateEvidence[] | null;
  policyGateVerifier?: AcceleratorPrimitivePolicyGateVerifier | null;
  store?: AcceleratorPrimitiveRunStore | null;
  recordingMode?: AcceleratorPrimitiveRecordingMode;
  workflow?: {
    store: AcceleratorWorkflowRunStore;
    workflowDefinitionId: string;
    blockType?: string | null;
    parentPocketRef?: string | null;
  } | null;
  invalidateCache?: (tags: readonly string[]) => Promise<void> | void;
};

export class AcceleratorPrimitiveRuntime {
  private readonly handlers = new Map<string, AcceleratorPrimitiveHandler>();
  private readonly idempotency = new Map<string, { inputHash: string; runId: string }>();

  register<Input, Output>(primitiveId: string, handler: AcceleratorPrimitiveHandler<Input, Output>) {
    this.handlers.set(primitiveId, handler as AcceleratorPrimitiveHandler);
  }

  async run<Input, Output>(args: AcceleratorPrimitiveRunArgs<Input, Output>): Promise<Output> {
    const recordingMode = args.recordingMode ?? resolveDefaultAcceleratorPrimitiveRecordingMode();
    assertAcceleratorPrimitiveRunStore({
      primitiveId: args.primitiveId,
      store: args.store ?? null,
      recordingMode,
    });
    const base = await buildAcceleratorPrimitiveRunBase(args, recordingMode);
    const existing = await this.readIdempotentRun(args.store ?? null, base.idempotencyKey, recordingMode);
    if (existing && existing.inputHash !== base.inputHash) {
      throw new Error(`Idempotency key ${base.idempotencyKey} was reused with different input.`);
    }

    const runId = existing?.runId ?? args.runId ?? crypto.randomUUID();
    await this.rememberIdempotency(args.store ?? null, base.idempotencyKey, base.inputHash, runId, recordingMode);
    const run = buildAcceleratorPrimitivePreparedRun({ runArgs: args, base, runId });

    await this.recordRun(args.store ?? null, recordingMode, buildAcceleratorPrimitiveRunRecord(args, run, {
      status: "started",
    }));

    if (run.workflowRun && args.workflow) {
      await args.workflow.store.recordWorkflowRun(run.workflowRun);
    }

    try {
      return await this.executePreparedRun(args, run);
    } catch (error) {
      await this.recordFailedRun(args, run, error);
      throw error;
    }
  }

  private async executePreparedRun<Input, Output>(
    args: AcceleratorPrimitiveRunArgs<Input, Output>,
    run: AcceleratorPrimitivePreparedRun,
  ) {
    const output = await this.runHandler(args, run);
    if (run.workflowRun && args.workflow) {
      await args.workflow.store.recordBlockRun(buildAcceleratorWorkflowBlockRun({
        workflowRun: run.workflowRun,
        contract: run.contract,
        blockType: args.workflow.blockType ?? run.contract.kind,
        input: args.input,
        output,
        parentPocketRef: args.workflow.parentPocketRef ?? null,
      }));
      await args.workflow.store.recordWorkflowRun({
        ...run.workflowRun,
        status: "succeeded",
      });
    }
    await this.recordRun(args.store ?? null, run.recordingMode, buildAcceleratorPrimitiveRunRecord(args, run, {
      status: "succeeded",
      output,
      completedAt: new Date().toISOString(),
    }));
    await finishAcceleratorPrimitiveCacheInvalidation(run.cacheTags, args.invalidateCache);
    return output as Output;
  }

  private async runHandler<Input, Output>(
    args: AcceleratorPrimitiveRunArgs<Input, Output>,
    run: AcceleratorPrimitivePreparedRun,
  ) {
    const handler = args.handler ?? this.handlers.get(args.primitiveId) ?? this.handlers.get(run.contract.primitiveId);
    if (!handler) {
      throw new Error(`No handler registered for primitive ${args.primitiveId}.`);
    }

    return await runAcceleratorPrimitiveSpan(run.observability, () => {
      return handler(args.input, buildAcceleratorPrimitiveHandlerContext(args, run));
    });
  }

  private async recordFailedRun<Input, Output>(
    args: AcceleratorPrimitiveRunArgs<Input, Output>,
    run: AcceleratorPrimitivePreparedRun,
    error: unknown,
  ) {
    if (run.workflowRun && args.workflow) {
      await args.workflow.store.recordBlockRun(buildAcceleratorWorkflowBlockRun({
        workflowRun: run.workflowRun,
        contract: run.contract,
        blockType: args.workflow.blockType ?? run.contract.kind,
        input: args.input,
        error,
        parentPocketRef: args.workflow.parentPocketRef ?? null,
      }));
      await args.workflow.store.recordWorkflowRun({
        ...run.workflowRun,
        status: "failed",
        error: error instanceof Error ? error.message : "Unknown primitive workflow error",
      });
    }
    await this.recordRun(args.store ?? null, run.recordingMode, buildAcceleratorPrimitiveRunRecord(args, run, {
      status: "failed",
      error,
      completedAt: new Date().toISOString(),
    }));
  }

  private async readIdempotentRun(
    store: AcceleratorPrimitiveRunStore | null,
    key: string,
    recordingMode: AcceleratorPrimitiveRecordingMode,
  ) {
    if (recordingMode === "required" && !store?.readIdempotentRun) {
      throw new Error("Required primitive run store must support durable idempotency reads.");
    }
    const stored = await store?.readIdempotentRun?.(key);
    return stored ?? this.idempotency.get(key) ?? null;
  }

  private async rememberIdempotency(
    store: AcceleratorPrimitiveRunStore | null,
    key: string,
    inputHash: string,
    runId: string,
    recordingMode: AcceleratorPrimitiveRecordingMode,
  ) {
    this.idempotency.set(key, { inputHash, runId });
    if (recordingMode === "required" && !store) {
      throw new Error("Required primitive run store is missing for idempotency recording.");
    }
    await store?.rememberIdempotency(key, inputHash, runId);
  }

  private async recordRun(
    store: AcceleratorPrimitiveRunStore | null,
    recordingMode: AcceleratorPrimitiveRecordingMode,
    record: AcceleratorPrimitiveRunRecord,
  ) {
    if (recordingMode === "required" && !store) {
      throw new Error("Required primitive run store is missing for run recording.");
    }
    await store?.recordRun(record);
  }
}

export const acceleratorPrimitiveRuntime = new AcceleratorPrimitiveRuntime();

export function runAcceleratorPrimitive<Input, Output>(args: AcceleratorPrimitiveRunArgs<Input, Output>) {
  return acceleratorPrimitiveRuntime.run<Input, Output>(args);
}
