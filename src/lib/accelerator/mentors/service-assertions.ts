import type { SupabaseClient } from "@supabase/supabase-js";

export async function assertTenantScopedPortal(args: {
  db: SupabaseClient;
  tenantId: string;
  portalId: string;
}) {
  const { data, error } = await args.db
    .from("engagements")
    .select("id")
    .eq("id", args.portalId)
    .eq("tenant_id", args.tenantId)
    .neq("phase", "archived")
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to validate founder portal.");
  }
  if (!data) {
    throw new Error("Founder portal not found for this tenant.");
  }
}

export async function assertTenantScopedMentor(args: {
  db: SupabaseClient;
  tenantId: string;
  mentorId: string;
}) {
  const { data, error } = await args.db
    .from("accelerator_tenant_mentors")
    .select("id")
    .eq("id", args.mentorId)
    .eq("tenant_id", args.tenantId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to validate mentor.");
  }
  if (!data) {
    throw new Error("Mentor not found for this tenant.");
  }
}
