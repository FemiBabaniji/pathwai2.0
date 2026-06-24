import type { SupabaseClient } from "@supabase/supabase-js";
import { enqueueStaleProfileDetectJob } from "@/lib/queue/wrappers";

export async function requestStaleProfileDetect(args: {
  db: SupabaseClient;
  tenantId?: string | null;
  reason: string;
  idempotencyKey?: string | null;
}) {
  try {
    return await enqueueStaleProfileDetectJob(args.db, {
      tenantId: args.tenantId ?? null,
      reason: args.reason,
      idempotencyKey: args.idempotencyKey ?? null,
    });
  } catch (error) {
    console.error("[accelerator-background-jobs] failed to enqueue stale-profile detection:", error);
    return null;
  }
}
