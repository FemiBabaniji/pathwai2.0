import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import {
  getAcceleratorTemporalClient,
  startAndAwaitAcceleratorPrimitiveFunctionExecutionTemporalWorkflow,
  type AcceleratorTemporalClientLike,
} from "@/lib/accelerator/orchestration/temporal/client";
import type {
  AcceleratorPrimitiveFunctionExecutionResult,
  AcceleratorPrimitiveFunctionTenant,
} from "./primitive-function-system";

export async function executeAcceleratorPrimitiveFunctionViaTemporal(args: {
  actorId: string | null;
  appSlug?: string | null;
  client?: AcceleratorTemporalClientLike | null;
  functionId: string;
  generatedAt?: string | null;
  idempotencyKey?: string | null;
  managedObjectId?: string | null;
  memberId?: string | null;
  primitiveRunId?: string | null;
  tenant: AcceleratorPrimitiveFunctionTenant;
  toolName?: string | null;
}): Promise<AcceleratorPrimitiveFunctionExecutionResult> {
  const inputHash = hashAcceleratorPrimitiveValue({
    schema: "accelerator.primitive_function.temporal_execution_input",
    version: 1,
    appSlug: args.appSlug ?? null,
    functionId: args.functionId,
    idempotencyKey: args.idempotencyKey ?? null,
    managedObjectId: args.managedObjectId ?? null,
    memberId: args.memberId ?? null,
    primitiveRunId: args.primitiveRunId ?? null,
    tenantId: args.tenant.tenantId,
    tenantSlug: args.tenant.tenantSlug,
    toolName: args.toolName ?? null,
  });
  const client = args.client ?? await getAcceleratorTemporalClient();
  const started = await startAndAwaitAcceleratorPrimitiveFunctionExecutionTemporalWorkflow({
    client,
    input: {
      actorId: args.actorId,
      appSlug: args.appSlug,
      functionId: args.functionId,
      generatedAt: args.generatedAt,
      idempotencyKey: args.idempotencyKey,
      inputHash,
      managedObjectId: args.managedObjectId,
      memberId: args.memberId,
      primitiveRunId: args.primitiveRunId,
      tenantId: args.tenant.tenantId,
      tenantName: args.tenant.tenantName,
      tenantSlug: args.tenant.tenantSlug,
      toolName: args.toolName,
    },
  });
  return {
    ...started.result.execution,
    temporalWorkflowId: started.result.temporalWorkflowId,
  };
}
