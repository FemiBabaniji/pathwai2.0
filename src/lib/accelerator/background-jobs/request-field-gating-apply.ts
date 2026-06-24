import type { SupabaseClient } from "@supabase/supabase-js";
import { enqueueAcceleratorFieldGatingApplyJob } from "@/lib/queue/wrappers";

export async function requestFieldGatingApply(args: {
  db: SupabaseClient;
  tenantId: string;
  fieldPath: string;
  portalId?: string | null;
  reason?: string | null;
  actorId?: string | null;
  actorType?: "user" | "system" | "operator" | null;
  maxRecords?: number | null;
  idempotencyKey?: string | null;
}) {
  try {
    return await enqueueAcceleratorFieldGatingApplyJob(args.db, {
      tenantId: args.tenantId,
      fieldPath: args.fieldPath,
      portalId: args.portalId ?? null,
      reason: args.reason ?? null,
      actorId: args.actorId ?? null,
      actorType: args.actorType ?? null,
      maxRecords: args.maxRecords ?? null,
      idempotencyKey: args.idempotencyKey ?? null,
    });
  } catch (error) {
    console.error("[accelerator-background-jobs] failed to enqueue field-gating apply job:", error);
    return null;
  }
}
