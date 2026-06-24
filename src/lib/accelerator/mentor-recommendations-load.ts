import type { SupabaseClient } from "@supabase/supabase-js";
import type { AcceleratorAdminSettings } from "@/lib/accelerator/admin-settings";
import {
  loadTenantMentorRegistry,
  type AcceleratorMentorAssignmentRecord,
  type AcceleratorMentorRecord,
} from "@/lib/accelerator/mentors";
import {
  isMissingSupabaseRelationError,
  warnSupabaseMissingRelation,
} from "@/lib/accelerator/schema-fallback";
import type { TenantPortfolioIndex } from "@/lib/accelerator/tenant-controller/schema";
import {
  buildMentorRecommendationCandidates,
  mapRow,
  readString,
  RECOMMENDATION_SELECT_COLUMNS,
  type AcceleratorMentorAssignmentRecommendationRecord,
  type JsonRecord,
  type RecommendationRow,
} from "./mentor-recommendations-shared";

export async function loadAcceleratorMentorAssignmentRecommendations(args: {
  db: SupabaseClient;
  tenantId: string;
  portalIds?: readonly string[];
}) {
  let query = args.db
    .from("accelerator_mentor_assignment_recommendations")
    .select(RECOMMENDATION_SELECT_COLUMNS)
    .eq("tenant_id", args.tenantId);

  const portalIds = [...new Set((args.portalIds ?? []).map((portalId) => portalId.trim()).filter(Boolean))];
  if (portalIds.length > 0) {
    query = query.in("portal_id", portalIds);
  }

  const { data, error } = await query.order("updated_at", { ascending: false });
  if (error) {
    if (isMissingSupabaseRelationError(error, "accelerator_mentor_assignment_recommendations")) {
      warnSupabaseMissingRelation({ error, table: "accelerator_mentor_assignment_recommendations", fallback: "an empty mentor recommendation queue" });
      return [] as AcceleratorMentorAssignmentRecommendationRecord[];
    }
    throw new Error(error.message || "Failed to load mentor assignment recommendations.");
  }

  return ((data ?? []) as unknown as RecommendationRow[])
    .map(mapRow)
    .filter((row): row is AcceleratorMentorAssignmentRecommendationRecord => Boolean(row));
}

export async function prepareAcceleratorMentorAssignmentRecommendation(args: {
  db: SupabaseClient;
  tenantId: string;
  portalId: string;
  actorUserId: string;
  settings: AcceleratorAdminSettings;
  index?: TenantPortfolioIndex | null;
  mentors?: readonly AcceleratorMentorRecord[];
  assignments?: readonly AcceleratorMentorAssignmentRecord[];
  source?: string | null;
  rationale?: string | null;
  metadata?: JsonRecord;
}) {
  if (!args.index) {
    return null;
  }

  const registry = args.mentors && args.assignments
    ? { mentors: args.mentors, assignments: args.assignments }
    : await loadTenantMentorRegistry({ db: args.db, tenantId: args.tenantId });
  const candidates = buildMentorRecommendationCandidates({
    portalId: args.portalId,
    tenantId: args.tenantId,
    index: args.index,
    settings: args.settings,
    mentors: registry.mentors,
    assignments: registry.assignments,
  });

  if (candidates.length === 0) {
    return null;
  }

  const { data, error } = await args.db
    .from("accelerator_mentor_assignment_recommendations")
    .upsert({
      tenant_id: args.tenantId,
      portal_id: args.portalId,
      status: "pending",
      source: readString(args.source) ?? "intake_review",
      rationale: readString(args.rationale) ?? "Top mentor candidates prepared for operator review.",
      recommended_mentors_json: candidates,
      accepted_mentor_id: null,
      assignment_id: null,
      resolution_note: null,
      resolved_by: null,
      resolved_at: null,
      metadata_json: args.metadata ?? {},
    }, {
      onConflict: "tenant_id,portal_id",
    })
    .select(RECOMMENDATION_SELECT_COLUMNS)
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to save mentor assignment recommendation.");
  }

  return mapRow(data as unknown as RecommendationRow);
}
