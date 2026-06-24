import {
  type AcceleratorPrimitiveContract,
  type AcceleratorPrimitiveContractAlias,
  resolveAcceleratorPrimitiveContractAlias,
} from "@/lib/accelerator/packet/primitive-contracts";
import { notifyAcceleratorPrimitiveProcessCacheInvalidation, resolveAcceleratorPrimitiveCacheTags } from "./cache";
import {
  buildAcceleratorPrimitiveLogContext,
  type AcceleratorPrimitiveLogContext,
} from "./observability";
import { evaluateAcceleratorPrimitivePolicy, AcceleratorPrimitivePolicyError } from "./policy";
import type {
  AcceleratorPrimitivePolicyDecision,
} from "./policy";
import { buildAcceleratorPrimitiveRelease, type AcceleratorPrimitiveRelease } from "./release";
import {
  buildAcceleratorPrimitiveResourceHandles,
  type AcceleratorPrimitiveResourceHandle,
} from "./resources";
import {
  buildAcceleratorPrimitiveIdempotencyKey,
  getAcceleratorPrimitiveContract,
} from "./runtime-contract";
import {
  classifyAcceleratorPrimitiveError,
  summarizeAcceleratorPrimitiveOutput,
} from "./runtime-output";
import type { AcceleratorPrimitiveRecordingMode } from "./runtime-store";
import { normalizeAcceleratorRuntimeFamily } from "./runtime-family";
import { hashAcceleratorPrimitiveValue } from "./stable-hash";
import { buildAcceleratorWorkflowRun, type AcceleratorWorkflowRun } from "./workflow";
import type {
  AcceleratorPrimitiveHandlerContext,
  AcceleratorPrimitivePolicyGateEvidence,
  AcceleratorPrimitiveRunArgs,
  AcceleratorPrimitiveRunRecord,
  AcceleratorPrimitiveRunStatus,
} from "./runtime";

export type AcceleratorPrimitiveRunBase = {
  contract: AcceleratorPrimitiveContract;
  contractAlias: AcceleratorPrimitiveContractAlias | null;
  policy: AcceleratorPrimitivePolicyDecision;
  runtimeFamily: string;
  recordingMode: AcceleratorPrimitiveRecordingMode;
  release: AcceleratorPrimitiveRelease;
  inputHash: string;
  idempotencyKey: string;
};

export type AcceleratorPrimitivePreparedRun = AcceleratorPrimitiveRunBase & {
  runId: string;
  startedAt: string;
  cacheTags: readonly string[];
  resourceHandles: readonly AcceleratorPrimitiveResourceHandle[];
  workflowRun: AcceleratorWorkflowRun | null;
  observability: AcceleratorPrimitiveLogContext;
};

export async function buildAcceleratorPrimitiveRunBase<Input, Output>(
  args: AcceleratorPrimitiveRunArgs<Input, Output>,
  recordingMode: AcceleratorPrimitiveRecordingMode,
): Promise<AcceleratorPrimitiveRunBase> {
  const contract = getAcceleratorPrimitiveContract(args.primitiveId);
  const contractAlias = resolveAcceleratorPrimitiveContractAlias(args.primitiveId);
  await assertAcceleratorPrimitiveAliasPolicyGates({ contractAlias, runArgs: args });
  const policy = evaluateAcceleratorPrimitivePolicy({ actor: args.actor, scope: args.scope, contract });
  if (!policy.allowed) {
    throw new AcceleratorPrimitivePolicyError(policy.reason ?? "Primitive execution denied.");
  }

  const runtimeFamily = normalizeAcceleratorRuntimeFamily(args.scope.runtimeFamily ?? args.actor.runtimeFamily);
  const release = args.release ?? buildAcceleratorPrimitiveRelease({ runtimeFamily });
  const inputHash = hashAcceleratorPrimitiveValue(args.input);
  const idempotencyKey = args.idempotencyKey ?? buildAcceleratorPrimitiveIdempotencyKey({
    primitiveId: args.primitiveId,
    actor: args.actor,
    scope: args.scope,
    inputHash,
  });

  return {
    contract,
    contractAlias,
    policy,
    runtimeFamily,
    recordingMode,
    release,
    inputHash,
    idempotencyKey,
  };
}

export function buildAcceleratorPrimitivePreparedRun<Input, Output>(args: {
  runArgs: AcceleratorPrimitiveRunArgs<Input, Output>;
  base: AcceleratorPrimitiveRunBase;
  runId: string;
}): AcceleratorPrimitivePreparedRun {
  const startedAt = new Date().toISOString();
  const cacheTags = resolveAcceleratorPrimitiveCacheTags(args.base.contract, {
    tenantId: args.runArgs.scope.tenantId,
    portalId: args.runArgs.scope.portalId,
    founderId: args.runArgs.scope.founderId,
    runtimeFamily: args.base.runtimeFamily,
    actorClass: args.runArgs.actor.actorClass,
    releaseId: args.base.release.releaseId,
    policyVersion: args.base.policy.policyVersion,
  });
  const resourceHandles = buildAcceleratorPrimitiveResourceHandles({
    contract: args.base.contract,
    scope: args.runArgs.scope,
  });
  const workflowRun = args.runArgs.workflow
    ? buildAcceleratorWorkflowRun({
        workflowDefinitionId: args.runArgs.workflow.workflowDefinitionId,
        workflowReleaseId: args.base.release.releaseId,
        actor: args.runArgs.actor,
        scope: args.runArgs.scope,
      })
    : null;
  const observability = buildAcceleratorPrimitiveLogContext({
    contract: args.base.contract,
    actor: args.runArgs.actor,
    scope: args.runArgs.scope,
    release: args.base.release,
    policy: args.base.policy,
    cacheTags,
    workflowRunId: workflowRun?.workflowRunId ?? null,
  });

  return {
    ...args.base,
    runId: args.runId,
    startedAt,
    cacheTags,
    resourceHandles,
    workflowRun,
    observability,
  };
}

export function buildAcceleratorPrimitiveHandlerContext<Input, Output>(
  runArgs: AcceleratorPrimitiveRunArgs<Input, Output>,
  run: AcceleratorPrimitivePreparedRun,
): AcceleratorPrimitiveHandlerContext {
  return {
    runId: run.runId,
    contract: run.contract,
    contractAlias: run.contractAlias,
    actor: runArgs.actor,
    scope: runArgs.scope,
    release: run.release,
    policy: run.policy,
    resources: run.resourceHandles,
    cacheTags: run.cacheTags,
    inputHash: run.inputHash,
    idempotencyKey: run.idempotencyKey,
    observability: run.observability,
  };
}

async function assertAcceleratorPrimitiveAliasPolicyGates<Input, Output>(args: {
  contractAlias: AcceleratorPrimitiveContractAlias | null;
  runArgs: AcceleratorPrimitiveRunArgs<Input, Output>;
}) {
  if (!args.contractAlias || args.contractAlias.requiredPolicyGates.length === 0) return;
  if (!args.runArgs.policyGateVerifier) {
    throw new AcceleratorPrimitivePolicyError(
      `Primitive alias ${args.contractAlias.aliasId} requires a policy gate verifier.`,
    );
  }
  const evidence = args.runArgs.policyGateEvidence ?? [];
  const missing: string[] = [];
  for (const gate of args.contractAlias.requiredPolicyGates) {
    const gateEvidence = evidence.find((candidate) => candidate.gate === gate && isValidGateEvidence(gate, candidate));
    const verified = gateEvidence ? await args.runArgs.policyGateVerifier?.({
      gate,
      evidence: gateEvidence,
      primitiveId: args.contractAlias.aliasId,
      canonicalPrimitiveId: args.contractAlias.canonicalPrimitiveId,
      actor: args.runArgs.actor,
      scope: args.runArgs.scope,
    }) : false;
    if (!verified) missing.push(gate);
  }
  if (missing.length > 0) {
    throw new AcceleratorPrimitivePolicyError(
      `Primitive alias ${args.contractAlias.aliasId} requires verified policy gate evidence: ${missing.join(", ")}.`,
    );
  }
}

function isValidGateEvidence(gate: string, evidence: AcceleratorPrimitivePolicyGateEvidence) {
  if (gate === "operator_approved_output") {
    return evidence.evidenceKind === "review_decision" && evidence.status === "approved";
  }
  if (gate === "consent_verified") {
    return evidence.evidenceKind === "consent_record" && evidence.status === "verified";
  }
  return evidence.status === "approved" || evidence.status === "verified";
}

export function buildAcceleratorPrimitiveRunRecord<Input, Output>(
  runArgs: AcceleratorPrimitiveRunArgs<Input, Output>,
  run: AcceleratorPrimitivePreparedRun,
  state: {
    status: AcceleratorPrimitiveRunStatus;
    output?: unknown;
    error?: unknown;
    completedAt?: string | null;
  },
): AcceleratorPrimitiveRunRecord {
  const hasOutput = state.status === "succeeded";

  return {
    runId: run.runId,
    primitiveId: runArgs.primitiveId,
    tenantId: runArgs.scope.tenantId,
    portalId: runArgs.scope.portalId ?? null,
    dataPlaneId: runArgs.scope.dataPlaneId ?? null,
    runtimeScopeId: runArgs.scope.runtimeScopeId ?? null,
    projectionTargetId: runArgs.scope.projectionTargetId ?? null,
    projectionTargetKind: runArgs.scope.projectionTargetKind ?? null,
    actorId: runArgs.actor.actorId,
    actorClass: runArgs.actor.actorClass,
    requestedSurface: runArgs.scope.requestedSurface,
    releaseId: run.release.releaseId,
    inputHash: run.inputHash,
    outputHash: hasOutput ? hashAcceleratorPrimitiveValue(state.output) : null,
    responseSummary: hasOutput ? summarizeAcceleratorPrimitiveOutput(state.output) : null,
    idempotencyKey: run.idempotencyKey,
    status: state.status,
    startedAt: run.startedAt,
    completedAt: state.completedAt ?? null,
    errorClass: state.error ? classifyAcceleratorPrimitiveError(state.error) : null,
    errorMessage: state.error instanceof Error ? state.error.message : state.error ? "Unknown primitive runtime error" : null,
    cacheTags: run.cacheTags,
    resourceHandles: run.resourceHandles,
    policyDecision: run.policy,
    observability: run.observability,
    metadata: {
      ...(runArgs.metadata ?? {}),
      ...(run.contractAlias ? {
        primitiveAlias: {
          aliasId: run.contractAlias.aliasId,
          canonicalPrimitiveId: run.contractAlias.canonicalPrimitiveId,
          aliasKind: run.contractAlias.aliasKind,
          functionId: run.contractAlias.functionId,
        },
      } : {}),
    },
  };
}

export async function finishAcceleratorPrimitiveCacheInvalidation(tags: readonly string[], invalidateCache?: (tags: readonly string[]) => Promise<void> | void) {
  notifyAcceleratorPrimitiveProcessCacheInvalidation(tags);
  await invalidateCache?.(tags);
}
