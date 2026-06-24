import type { SupabaseClient } from "@supabase/supabase-js";
import {
  upsertAcceleratorMentorAssignment,
} from "@/lib/accelerator/mentors";
import {
  mapRow,
  readString,
  RECOMMENDATION_SELECT_COLUMNS,
  type RecommendationRow,
} from "./mentor-recommendations-shared";

export async function resolveAcceleratorMentorAssignmentRecommendation(args: {
  db: SupabaseClient;
  tenantId: string;
  recommendationId: string;
  actorUserId: string;
  action: "accept" | "dismiss";
  mentorId?: string | null;
  note?: string | null;
}) {
  const { data: existingData, error: existingError } = await args.db
    .from("accelerator_mentor_assignment_recommendations")
    .select(RECOMMENDATION_SELECT_COLUMNS)
    .eq("tenant_id", args.tenantId)
    .eq("id", args.recommendationId)
    .maybeSingle();

  if (existingError) {
    throw new Error(existingError.message || "Failed to load mentor assignment recommendation.");
  }

  const existing = mapRow((existingData as RecommendationRow | null) ?? null);
  if (!existing) {
    throw new Error("Mentor assignment recommendation not found.");
  }
  if (existing.status !== "pending") {
    return existing;
  }

  const resolvedAt = new Date().toISOString();
  if (args.action === "dismiss") {
    const { data, error } = await args.db
      .from("accelerator_mentor_assignment_recommendations")
      .update({
        status: "dismissed",
        resolution_note: readString(args.note),
        resolved_by: args.actorUserId,
        resolved_at: resolvedAt,
      })
      .eq("tenant_id", args.tenantId)
      .eq("id", args.recommendationId)
      .select(RECOMMENDATION_SELECT_COLUMNS)
      .single();

    if (error || !data) {
      throw new Error(error?.message || "Failed to dismiss mentor recommendation.");
    }
    return mapRow(data as unknown as RecommendationRow);
  }

  const mentorId = readString(args.mentorId);
  if (!mentorId) {
    throw new Error("mentorId is required to accept a mentor recommendation.");
  }
  if (!existing.recommendedMentors.some((candidate) => candidate.mentorId === mentorId)) {
    throw new Error("Selected mentor is not part of the current recommendation set.");
  }

  const assignment = await upsertAcceleratorMentorAssignment({
    db: args.db,
    tenantId: args.tenantId,
    mentorId,
    portalId: existing.portalId,
    actorUserId: args.actorUserId,
    notes: args.note,
  });
  const { data, error } = await args.db
    .from("accelerator_mentor_assignment_recommendations")
    .update({
      status: "accepted",
      accepted_mentor_id: mentorId,
      assignment_id: assignment.id,
      resolution_note: readString(args.note),
      resolved_by: args.actorUserId,
      resolved_at: resolvedAt,
    })
    .eq("tenant_id", args.tenantId)
    .eq("id", args.recommendationId)
    .select(RECOMMENDATION_SELECT_COLUMNS)
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to accept mentor recommendation.");
  }

  return mapRow(data as unknown as RecommendationRow);
}
