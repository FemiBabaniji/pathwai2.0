import type { SupabaseClient } from "@supabase/supabase-js";
import { enqueueProposalPersistenceJob } from "@/lib/queue/wrappers";

export async function requestProposalPersistence(args: {
  db: SupabaseClient;
  tenantId: string;
  portalId: string;
  proposalId: string;
  reason: string;
  triggerEventType?: string | null;
  idempotencyKey?: string | null;
}) {
  try {
    return await enqueueProposalPersistenceJob(args.db, {
      tenantId: args.tenantId,
      portalId: args.portalId,
      proposalId: args.proposalId,
      reason: args.reason,
      triggerEventType: args.triggerEventType ?? null,
      idempotencyKey: args.idempotencyKey ?? null,
    });
  } catch (error) {
    console.error("[accelerator-background-jobs] failed to enqueue proposal persistence:", error);
    return null;
  }
}
