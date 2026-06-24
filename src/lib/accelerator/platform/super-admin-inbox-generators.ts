import type { SupabaseClient } from "@supabase/supabase-js";
import {
  toInboxWorkItem,
  type EaWorkItemRow,
  type SuperAdminInboxWorkItem,
} from "@/lib/accelerator/platform/super-admin-inbox";

export async function generateSuperAdminInboxWorkItemRunbook(args: {
  actorEmail: string | null;
  db: Pick<SupabaseClient, "rpc">;
  ownerMode: string | null;
  tenantId: string;
  workItemId: string;
}): Promise<SuperAdminInboxWorkItem> {
  const { data, error } = await args.db.rpc("accelerator_generate_ea_work_item_runbook", {
    p_actor_email: args.actorEmail,
    p_owner_mode: args.ownerMode,
    p_tenant_id: args.tenantId,
    p_work_item_id: args.workItemId,
  });
  if (error) {
    throw new Error(error.message);
  }
  return toInboxWorkItem(data as EaWorkItemRow, null);
}

export async function generateSuperAdminInboxWorkItemHandoffPlan(args: {
  actorEmail: string | null;
  db: Pick<SupabaseClient, "rpc">;
  recommendedMode: string | null;
  tenantId: string;
  workItemId: string;
}): Promise<SuperAdminInboxWorkItem> {
  const { data, error } = await args.db.rpc("accelerator_generate_ea_work_item_handoff_plan", {
    p_actor_email: args.actorEmail,
    p_recommended_mode: args.recommendedMode,
    p_tenant_id: args.tenantId,
    p_work_item_id: args.workItemId,
  });
  if (error) {
    throw new Error(error.message);
  }
  return toInboxWorkItem(data as EaWorkItemRow, null);
}
