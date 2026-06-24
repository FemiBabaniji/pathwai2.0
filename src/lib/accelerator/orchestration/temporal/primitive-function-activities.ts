import type { SupabaseClient } from "@supabase/supabase-js";
import { executeAcceleratorPrimitiveFunction } from "@/lib/accelerator/platform/primitive-function-system";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import type { AcceleratorPrimitiveFunctionExecutionTemporalInput } from "./primitive-function-contracts";

type PrimitiveFunctionTemporalDb = Pick<SupabaseClient, "from" | "rpc">;

const PRIMITIVE_FUNCTION_DB_REQUIRED_ERROR = "Primitive-function Temporal activity requires backend DB rows; no direct-execution fallback is allowed.";

export function createAcceleratorPrimitiveFunctionTemporalActivities(args: {
  db?: PrimitiveFunctionTemporalDb | null;
  now?: () => string;
} = {}) {
  const db = args.db ?? getDemoAdminClient();
  const now = args.now ?? (() => new Date().toISOString());
  if (!db) return createFailClosedPrimitiveFunctionActivities();

  return {
    execute_primitive_function_from_registry: (input: AcceleratorPrimitiveFunctionExecutionTemporalInput) => (
      executeAcceleratorPrimitiveFunction({
        actorId: input.actorId,
        appSlug: input.appSlug,
        db,
        functionId: input.functionId,
        generatedAt: input.generatedAt ?? now(),
        idempotencyKey: input.idempotencyKey,
        managedObjectId: input.managedObjectId,
        memberId: input.memberId,
        primitiveRunId: input.primitiveRunId,
        temporalWorkflowId: input.temporalWorkflowId,
        tenant: {
          tenantId: input.tenantId,
          tenantName: input.tenantName,
          tenantSlug: input.tenantSlug,
        },
        toolName: input.toolName,
      })
    ),
  };
}

function createFailClosedPrimitiveFunctionActivities() {
  return {
    execute_primitive_function_from_registry: failClosedActivity<
      [AcceleratorPrimitiveFunctionExecutionTemporalInput],
      Awaited<ReturnType<typeof executeAcceleratorPrimitiveFunction>>
    >(),
  };
}

function failClosedActivity<Args extends unknown[], Result>(): (...args: Args) => Promise<Result> {
  return async () => {
    throw new Error(PRIMITIVE_FUNCTION_DB_REQUIRED_ERROR);
  };
}
