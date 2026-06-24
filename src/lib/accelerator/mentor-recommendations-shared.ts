import {
  filterMentorMatchEdgesByAcceleratorAdminSettings,
  type AcceleratorAdminSettings,
} from "@/lib/accelerator/admin-settings";
import {
  mapAcceleratorMentorToTenantMentorProfile,
  type AcceleratorMentorAssignmentRecord,
  type AcceleratorMentorRecord,
} from "@/lib/accelerator/mentors";
import {
  buildTenantMentorMatchEdges,
} from "@/lib/accelerator/tenant-controller/build-mentor-match-edges";
import type { TenantPortfolioIndex } from "@/lib/accelerator/tenant-controller/schema";

export type JsonRecord = Record<string, unknown>;

export const ACCELERATOR_MENTOR_ASSIGNMENT_RECOMMENDATION_STATUSES = [
  "pending",
  "accepted",
  "dismissed",
] as const;

export type AcceleratorMentorAssignmentRecommendationStatus =
  typeof ACCELERATOR_MENTOR_ASSIGNMENT_RECOMMENDATION_STATUSES[number];

export type AcceleratorMentorRecommendationCandidate = {
  mentorId: string;
  mentorName: string;
  confidence: number | null;
  score: number;
  reasons: readonly string[];
  availability: AcceleratorMentorRecord["availability"];
  capacity: number | null;
  alreadyAssigned: boolean;
};

export type AcceleratorMentorAssignmentRecommendationRecord = {
  id: string;
  tenantId: string;
  portalId: string;
  status: AcceleratorMentorAssignmentRecommendationStatus;
  source: string;
  rationale: string | null;
  recommendedMentors: readonly AcceleratorMentorRecommendationCandidate[];
  acceptedMentorId: string | null;
  assignmentId: string | null;
  resolutionNote: string | null;
  resolvedBy: string | null;
  resolvedAt: string | null;
  metadata: JsonRecord;
  createdAt: string | null;
  updatedAt: string | null;
};

export type RecommendationRow = {
  id: string;
  tenant_id: string;
  portal_id: string;
  status: string;
  source?: string | null;
  rationale?: string | null;
  recommended_mentors_json?: unknown;
  accepted_mentor_id?: string | null;
  assignment_id?: string | null;
  resolution_note?: string | null;
  resolved_by?: string | null;
  resolved_at?: string | null;
  metadata_json?: unknown;
  created_at?: string | null;
  updated_at?: string | null;
};

export const RECOMMENDATION_SELECT_COLUMNS = [
  "id",
  "tenant_id",
  "portal_id",
  "status",
  "source",
  "rationale",
  "recommended_mentors_json",
  "accepted_mentor_id",
  "assignment_id",
  "resolution_note",
  "resolved_by",
  "resolved_at",
  "metadata_json",
  "created_at",
  "updated_at",
].join(", ");

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function asRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : {};
}

function asRecordArray(value: unknown) {
  return Array.isArray(value)
    ? value
        .filter((entry) => entry && typeof entry === "object" && !Array.isArray(entry))
        .map((entry) => entry as JsonRecord)
    : [];
}

function normalizeStatus(
  value: unknown,
): AcceleratorMentorAssignmentRecommendationStatus | null {
  switch (value) {
    case "pending":
    case "accepted":
    case "dismissed":
      return value;
    default:
      return null;
  }
}

function mapCandidate(row: JsonRecord): AcceleratorMentorRecommendationCandidate | null {
  const mentorId = readString(row.mentorId);
  const mentorName = readString(row.mentorName);
  if (!mentorId || !mentorName) {
    return null;
  }

  return {
    mentorId,
    mentorName,
    confidence: readNumber(row.confidence),
    score: readNumber(row.score) ?? 0,
    reasons: Array.isArray(row.reasons)
      ? row.reasons.filter((reason): reason is string => typeof reason === "string" && reason.trim().length > 0)
      : [],
    availability: row.availability === "limited" || row.availability === "paused"
      ? row.availability
      : "available",
    capacity: readNumber(row.capacity),
    alreadyAssigned: row.alreadyAssigned === true,
  };
}

export function mapRow(
  row: RecommendationRow | null,
): AcceleratorMentorAssignmentRecommendationRecord | null {
  if (!row) return null;
  const status = normalizeStatus(row.status);
  const tenantId = readString(row.tenant_id);
  const portalId = readString(row.portal_id);
  if (!status || !tenantId || !portalId) {
    return null;
  }

  return {
    id: row.id,
    tenantId,
    portalId,
    status,
    source: readString(row.source) ?? "intake_review",
    rationale: readString(row.rationale),
    recommendedMentors: asRecordArray(row.recommended_mentors_json)
      .map((candidate) => mapCandidate(candidate))
      .filter((candidate): candidate is AcceleratorMentorRecommendationCandidate => Boolean(candidate)),
    acceptedMentorId: readString(row.accepted_mentor_id),
    assignmentId: readString(row.assignment_id),
    resolutionNote: readString(row.resolution_note),
    resolvedBy: readString(row.resolved_by),
    resolvedAt: readString(row.resolved_at),
    metadata: asRecord(row.metadata_json),
    createdAt: readString(row.created_at),
    updatedAt: readString(row.updated_at),
  };
}

function buildAssignmentCountByMentorId(
  assignments: readonly AcceleratorMentorAssignmentRecord[],
) {
  const counts = new Map<string, number>();
  for (const assignment of assignments) {
    counts.set(assignment.mentorId, (counts.get(assignment.mentorId) ?? 0) + 1);
  }
  return counts;
}

export function buildMentorRecommendationCandidates(args: {
  portalId: string;
  tenantId: string;
  index: TenantPortfolioIndex;
  settings: AcceleratorAdminSettings;
  mentors: readonly AcceleratorMentorRecord[];
  assignments: readonly AcceleratorMentorAssignmentRecord[];
}) {
  const mentorProfiles = args.mentors.map((mentor) => mapAcceleratorMentorToTenantMentorProfile(mentor));
  const mentorById = new Map(args.mentors.map((mentor) => [mentor.id, mentor] as const));
  const assignmentCountByMentorId = buildAssignmentCountByMentorId(args.assignments);
  const existingMentorIds = new Set(
    args.assignments
      .filter((assignment) => assignment.portalId === args.portalId)
      .map((assignment) => assignment.mentorId),
  );
  const matches = filterMentorMatchEdgesByAcceleratorAdminSettings(
    buildTenantMentorMatchEdges({
      index: args.index,
      mentors: mentorProfiles,
      settings: args.settings,
    }).filter((edge) => edge.founderPortalId === args.portalId),
    args.settings,
  );

  return matches.reduce<AcceleratorMentorRecommendationCandidate[]>((items, edge) => {
    const mentor = mentorById.get(edge.mentorId);
    if (!mentor || mentor.availability === "paused") {
      return items;
    }

    const assignmentCount = assignmentCountByMentorId.get(mentor.id) ?? 0;
    if (typeof mentor.capacity === "number" && mentor.capacity >= 0 && assignmentCount >= mentor.capacity) {
      return items;
    }

    items.push({
      mentorId: mentor.id,
      mentorName: mentor.name,
      confidence: edge.confidence ?? null,
      score: edge.score,
      reasons: [...edge.reasons],
      availability: mentor.availability,
      capacity: mentor.capacity,
      alreadyAssigned: existingMentorIds.has(mentor.id),
    });
    return items;
  }, [])
    .filter((candidate) => !candidate.alreadyAssigned)
    .sort((left, right) => right.score - left.score || (right.confidence ?? 0) - (left.confidence ?? 0) || left.mentorName.localeCompare(right.mentorName) || left.mentorId.localeCompare(right.mentorId))
    .slice(0, 3);
}
