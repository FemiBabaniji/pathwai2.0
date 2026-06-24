import type { SupabaseClient } from "@supabase/supabase-js";
import { enqueueTenantIndexRefreshJob } from "@/lib/queue/wrappers";

export async function requestTenantIndexRefresh(args: {
  db: SupabaseClient;
  tenantId: string;
  portalId?: string | null;
  reason: string;
  triggerEventType?: string | null;
  idempotencyKey?: string | null;
}) {
  try {
    return await enqueueTenantIndexRefreshJob(args.db, {
      tenantId: args.tenantId,
      portalId: args.portalId ?? null,
      reason: args.reason,
      triggerEventType: args.triggerEventType ?? null,
      idempotencyKey: args.idempotencyKey ?? null,
    });
  } catch (error) {
    console.error("[accelerator-background-jobs] failed to enqueue tenant index refresh:", error);
    return null;
  }
}
