import type { SupabaseClient } from "@supabase/supabase-js";
import {
  isMissingSupabaseRelationError,
  warnSupabaseMissingRelation,
} from "@/lib/accelerator/schema-fallback";
import { assertTenantScopedMentor } from "./service-assertions";
import {
  asMentorRecord,
  asRecord,
  asRecordArray,
  ASSIGNMENT_SELECT_COLUMNS,
  MENTOR_SELECT_COLUMNS,
  normalizeMentorInput,
  type AcceleratorMentorMutationInput,
  type AcceleratorMentorRegistry,
} from "./service-shared";

export async function loadTenantMentorRegistry(args: {
  db: SupabaseClient;
  tenantId: string;
}): Promise<AcceleratorMentorRegistry> {
  const [{ data: mentorRows, error: mentorError }, { data: assignmentRows, error: assignmentError }] = await Promise.all([
    args.db.from("accelerator_tenant_mentors").select(MENTOR_SELECT_COLUMNS).eq("tenant_id", args.tenantId).order("updated_at", { ascending: false }),
    args.db.from("accelerator_tenant_mentor_assignments").select(ASSIGNMENT_SELECT_COLUMNS).eq("tenant_id", args.tenantId).order("updated_at", { ascending: false }),
  ]);

  if (mentorError) {
    if (isMissingSupabaseRelationError(mentorError, "accelerator_tenant_mentors")) {
      warnSupabaseMissingRelation({ error: mentorError, fallback: "an empty mentor registry", table: "accelerator_tenant_mentors" });
      return { mentors: [], assignments: [] };
    }
    throw new Error(mentorError.message || "Failed to load mentor registry.");
  }

  const mentors = asRecordArray(mentorRows)
    .map(asMentorRecord)
    .sort((left, right) => left.name.localeCompare(right.name) || left.id.localeCompare(right.id));

  if (assignmentError) {
    if (isMissingSupabaseRelationError(assignmentError, "accelerator_tenant_mentor_assignments")) {
      warnSupabaseMissingRelation({ error: assignmentError, fallback: "an empty mentor assignment registry", table: "accelerator_tenant_mentor_assignments" });
      return { mentors, assignments: [] };
    }
    throw new Error(assignmentError.message || "Failed to load mentor assignments.");
  }

  return {
    mentors,
    assignments: asRecordArray(assignmentRows)
      .map((row) => ({
        id: String(row.id),
        tenantId: String(row.tenant_id),
        mentorId: String(row.mentor_id),
        portalId: String(row.portal_id),
        notes: typeof row.notes === "string" ? row.notes : null,
        assignedBy: typeof row.assigned_by === "string" ? row.assigned_by : null,
        updatedBy: typeof row.updated_by === "string" ? row.updated_by : null,
        createdAt: typeof row.created_at === "string" ? row.created_at : null,
        updatedAt: typeof row.updated_at === "string" ? row.updated_at : null,
      }))
      .sort((left, right) => left.portalId.localeCompare(right.portalId) || left.mentorId.localeCompare(right.mentorId) || left.id.localeCompare(right.id)),
  };
}

async function mutateMentor(args: {
  db: SupabaseClient;
  tenantId: string;
  actorUserId: string;
  input: AcceleratorMentorMutationInput;
  mentorId?: string;
}) {
  if (args.mentorId) {
    await assertTenantScopedMentor({
      db: args.db,
      tenantId: args.tenantId,
      mentorId: args.mentorId,
    });
  }

  const query = args.mentorId
    ? args.db.from("accelerator_tenant_mentors").update({ updated_by: args.actorUserId, ...normalizeMentorInput(args.input) }).eq("id", args.mentorId).eq("tenant_id", args.tenantId)
    : args.db.from("accelerator_tenant_mentors").insert({ tenant_id: args.tenantId, created_by: args.actorUserId, updated_by: args.actorUserId, ...normalizeMentorInput(args.input) });

  const { data, error } = await query.select(MENTOR_SELECT_COLUMNS).single();
  if (error || !data) {
    throw new Error(error?.message || `Failed to ${args.mentorId ? "update" : "create"} mentor.`);
  }

  return asMentorRecord(asRecord(data));
}

export function createAcceleratorMentor(args: {
  db: SupabaseClient;
  tenantId: string;
  actorUserId: string;
  input: AcceleratorMentorMutationInput;
}) {
  return mutateMentor(args);
}

export function updateAcceleratorMentor(args: {
  db: SupabaseClient;
  tenantId: string;
  mentorId: string;
  actorUserId: string;
  input: AcceleratorMentorMutationInput;
}) {
  return mutateMentor(args);
}

export async function deleteAcceleratorMentor(args: {
  db: SupabaseClient;
  tenantId: string;
  mentorId: string;
}) {
  await assertTenantScopedMentor(args);
  const { error } = await args.db
    .from("accelerator_tenant_mentors")
    .delete()
    .eq("id", args.mentorId)
    .eq("tenant_id", args.tenantId);

  if (error) {
    throw new Error(error.message || "Failed to delete mentor.");
  }
}
