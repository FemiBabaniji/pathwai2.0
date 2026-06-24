import type { SupabaseClient } from "@supabase/supabase-js";
import { processAutomationEventRuntime } from "@/lib/automation-events/dispatcher";
import { getLogger, serializeError } from "@/lib/observability/logger";

type DispatchInlineAutomationArgs = {
  db: SupabaseClient;
  tenantId?: string | null;
  workerId: string;
  maxEvents?: number;
  maxDeliveries?: number;
  sinceHours?: number;
};

export async function maybeDispatchAutomationEventsInline(
  args: DispatchInlineAutomationArgs,
) {
  try {
    await processAutomationEventRuntime(args.db, {
      tenantId: args.tenantId ?? null,
      maxEvents: args.maxEvents ?? 50,
      sinceHours: args.sinceHours ?? 1,
      maxDeliveries: args.maxDeliveries ?? 10,
      workerId: args.workerId,
    });
  } catch (error) {
    getLogger({ component: "automation-events.inline" }).error(
      { err: serializeError(error), tenantId: args.tenantId ?? null, workerId: args.workerId },
      "Inline automation event runtime failed",
    );
  }
}
