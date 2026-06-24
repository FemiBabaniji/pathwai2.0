import { buildAcceleratorPrimitiveRelease } from "@/lib/accelerator/primitives/release";
import {
  runAcceleratorPrimitive,
  type AcceleratorPrimitiveRunRecord,
} from "@/lib/accelerator/primitives/runtime";
import type { AcceleratorPrimitiveRunStore } from "@/lib/accelerator/primitives/runtime-store";
import {
  MIPAD_PRIMITIVE_CONTRACTS,
  MIPAD_SOLUTION_TYPE,
  type MipadPrimitiveFunctionId,
} from "./contracts";
import type { MipadPrimitiveRun } from "./runtime";

type MipadRuntimePrimitiveContract = (typeof MIPAD_PRIMITIVE_CONTRACTS)[number];

export type MipadRuntimePrimitiveExecution = {
  schema: "accelerator.mipad.runtime_primitive_execution";
  version: 1;
  logicalRun: MipadPrimitiveRun;
  runtimeRecords: readonly AcceleratorPrimitiveRunRecord[];
  output: {
    schema: "accelerator.mipad.primitive_runtime_output";
    version: 1;
    id: string;
    status: "succeeded";
    functionId: MipadPrimitiveFunctionId;
    logicalRunId: string;
    runtimePrimitiveId: string;
    writesCanonicalObject: boolean;
    emitsProjectionEffects: boolean;
  };
};

export async function executeMipadPrimitiveThroughRuntime(args: {
  run: MipadPrimitiveRun;
  actorId?: string | null;
  generatedAt?: string | null;
  store?: AcceleratorPrimitiveRunStore | null;
}) {
  const contract = resolveMipadRuntimeContract(args.run);
  const records: AcceleratorPrimitiveRunRecord[] = [];
  const output = await runAcceleratorPrimitive({
    primitiveId: contract.runtimePrimitiveId,
    actor: buildMipadRuntimeActor(args.run, args.actorId),
    scope: buildMipadRuntimeScope(args.run, contract),
    input: buildMipadRuntimeInput(args.run),
    release: buildAcceleratorPrimitiveRelease({
      createdAt: args.generatedAt ?? args.run.observedAt,
      releaseId: args.run.releaseId,
      runtimeFamily: "accelerator",
    }),
    idempotencyKey: args.run.idempotencyKey,
    runId: args.run.runId,
    store: buildMipadRuntimeRecordingStore(args.store, records),
    recordingMode: "required",
    metadata: buildMipadRuntimeMetadata(args.run),
    handler: () => buildMipadRuntimeOutput(args.run, contract),
  });

  return {
    schema: "accelerator.mipad.runtime_primitive_execution",
    version: 1,
    logicalRun: args.run,
    runtimeRecords: records,
    output,
  } satisfies MipadRuntimePrimitiveExecution;
}

function resolveMipadRuntimeContract(run: MipadPrimitiveRun) {
  const contract = MIPAD_PRIMITIVE_CONTRACTS.find((entry) => entry.functionId === run.functionId);
  if (!contract) throw new Error(`Unknown MIPAD primitive function: ${run.functionId}`);
  return contract;
}

function buildMipadRuntimeActor(run: MipadPrimitiveRun, actorId?: string | null) {
  return {
    actorId: actorId ?? "mipad-provisioner",
    actorClass: "system" as const,
    tenantId: run.tenantId,
    portalId: run.portalId,
  };
}

function buildMipadRuntimeScope(run: MipadPrimitiveRun, contract: MipadRuntimePrimitiveContract) {
  return {
    tenantId: run.tenantId,
    portalId: run.portalId,
    requestedSurface: contract.runtimePrimitiveId === "accelerator.route.object_mcp_context" ? "mcp" as const : "worker" as const,
    sourceEventId: run.sourceEventId,
    runtimeFamily: "accelerator" as const,
  };
}

function buildMipadRuntimeInput(run: MipadPrimitiveRun) {
  return {
    schema: "accelerator.mipad.primitive_runtime_input",
    version: 1,
    functionId: run.functionId,
    logicalRunId: run.runId,
    objectId: run.objectId,
    sourceEventId: run.sourceEventId,
    solutionReleaseId: run.releaseId,
  };
}

function buildMipadRuntimeRecordingStore(
  store: AcceleratorPrimitiveRunStore | null | undefined,
  records: AcceleratorPrimitiveRunRecord[],
): AcceleratorPrimitiveRunStore {
  if (!store) {
    return {
      rememberIdempotency: () => undefined,
      recordRun: (record) => {
        records.push(record);
      },
    };
  }

  return {
    ...store,
    recordRun: async (record) => {
      records.push(record);
      await store.recordRun(record);
    },
  };
}

function buildMipadRuntimeMetadata(run: MipadPrimitiveRun) {
  return {
    solutionType: MIPAD_SOLUTION_TYPE,
    solutionReleaseId: run.releaseId,
    logicalFunctionId: run.functionId,
    logicalRunId: run.runId,
    sourceEventId: run.sourceEventId,
    objectId: run.objectId,
  };
}

function buildMipadRuntimeOutput(
  run: MipadPrimitiveRun,
  contract: MipadRuntimePrimitiveContract,
): MipadRuntimePrimitiveExecution["output"] {
  return {
    schema: "accelerator.mipad.primitive_runtime_output",
    version: 1,
    id: run.runId,
    status: "succeeded",
    functionId: run.functionId,
    logicalRunId: run.runId,
    runtimePrimitiveId: contract.runtimePrimitiveId,
    writesCanonicalObject: contract.writesCanonicalObject,
    emitsProjectionEffects: contract.emitsProjectionEffects,
  };
}
