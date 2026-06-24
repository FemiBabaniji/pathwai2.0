import type { SupabaseClient } from "@supabase/supabase-js";
import { assertTenantScopedMentor, assertTenantScopedPortal } from "./service-assertions";
import {
  asMentorAssignmentRecord,
  asRecord,
  ASSIGNMENT_SELECT_COLUMNS,
  readString,
} from "./service-shared";

export async function upsertAcceleratorMentorAssignment(args: {
  db: SupabaseClient;
  tenantId: string;
  mentorId: string;
  portalId: string;
  actorUserId: string;
  notes?: string | null;
}) {
  await Promise.all([
    assertTenantScopedMentor({
      db: args.db,
      tenantId: args.tenantId,
      mentorId: args.mentorId,
    }),
    assertTenantScopedPortal({
      db: args.db,
      tenantId: args.tenantId,
      portalId: args.portalId,
    }),
  ]);

  const { data, error } = await args.db
    .from("accelerator_tenant_mentor_assignments")
    .upsert({
      tenant_id: args.tenantId,
      mentor_id: args.mentorId,
      portal_id: args.portalId,
      notes: readString(args.notes),
      assigned_by: args.actorUserId,
      updated_by: args.actorUserId,
    }, {
      onConflict: "tenant_id,mentor_id,portal_id",
    })
    .select(ASSIGNMENT_SELECT_COLUMNS)
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to save mentor assignment.");
  }

  return asMentorAssignmentRecord(asRecord(data));
}

export async function deleteAcceleratorMentorAssignment(args: {
  db: SupabaseClient;
  tenantId: string;
  mentorId: string;
  portalId: string;
}) {
  const { error } = await args.db
    .from("accelerator_tenant_mentor_assignments")
    .delete()
    .eq("tenant_id", args.tenantId)
    .eq("mentor_id", args.mentorId)
    .eq("portal_id", args.portalId);

  if (error) {
    throw new Error(error.message || "Failed to remove mentor assignment.");
  }
}
