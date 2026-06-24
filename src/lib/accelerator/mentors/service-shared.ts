import type { TenantMentorAvailability, TenantMentorProfile } from "@/lib/accelerator/tenant-controller/schema";

export type AcceleratorMentorRecord = {
  id: string;
  tenantId: string;
  name: string;
  headline: string | null;
  email: string | null;
  linkedinUrl: string | null;
  industries: readonly string[];
  expertise: readonly string[];
  strengths: readonly string[];
  topics: readonly string[];
  compatibleStages: readonly string[];
  availability: TenantMentorAvailability;
  capacity: number | null;
  notes: string | null;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type AcceleratorMentorAssignmentRecord = {
  id: string;
  tenantId: string;
  mentorId: string;
  portalId: string;
  notes: string | null;
  assignedBy: string | null;
  updatedBy: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type AcceleratorMentorRegistry = {
  mentors: AcceleratorMentorRecord[];
  assignments: AcceleratorMentorAssignmentRecord[];
};

export type AcceleratorMentorMutationInput = {
  name: string;
  headline?: string | null;
  email?: string | null;
  linkedinUrl?: string | null;
  industries?: readonly string[];
  expertise?: readonly string[];
  strengths?: readonly string[];
  topics?: readonly string[];
  compatibleStages?: readonly string[];
  availability?: TenantMentorAvailability;
  capacity?: number | null;
  notes?: string | null;
};

export const MENTOR_SELECT_COLUMNS = [
  "id",
  "tenant_id",
  "name",
  "headline",
  "email",
  "linkedin_url",
  "industries",
  "expertise",
  "strengths",
  "topics",
  "compatible_stages",
  "availability",
  "capacity",
  "notes",
  "created_by",
  "updated_by",
  "created_at",
  "updated_at",
].join(", ");

export const ASSIGNMENT_SELECT_COLUMNS = [
  "id",
  "tenant_id",
  "mentor_id",
  "portal_id",
  "notes",
  "assigned_by",
  "updated_by",
  "created_at",
  "updated_at",
].join(", ");

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readStringArray(value: unknown) {
  if (!Array.isArray(value)) return [];

  return [...new Set(value
    .map((entry) => readString(entry))
    .filter((entry): entry is string => Boolean(entry))
    .map((entry) => entry.trim()))];
}

function readAvailability(value: unknown): TenantMentorAvailability {
  switch (value) {
    case "limited":
    case "paused":
      return value;
    default:
      return "available";
  }
}

function readCapacity(value: unknown) {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.max(0, Math.round(value))
    : null;
}

export function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

export function asRecordArray(value: unknown) {
  return Array.isArray(value)
    ? value.map((entry) => asRecord(entry))
    : [];
}

export function asMentorRecord(row: Record<string, unknown>): AcceleratorMentorRecord {
  return {
    id: String(row.id),
    tenantId: String(row.tenant_id),
    name: readString(row.name) ?? "Mentor",
    headline: readString(row.headline),
    email: readString(row.email),
    linkedinUrl: readString(row.linkedin_url),
    industries: readStringArray(row.industries),
    expertise: readStringArray(row.expertise),
    strengths: readStringArray(row.strengths),
    topics: readStringArray(row.topics),
    compatibleStages: readStringArray(row.compatible_stages),
    availability: readAvailability(row.availability),
    capacity: readCapacity(row.capacity),
    notes: readString(row.notes),
    createdBy: readString(row.created_by),
    updatedBy: readString(row.updated_by),
    createdAt: readString(row.created_at),
    updatedAt: readString(row.updated_at),
  };
}

export function asMentorAssignmentRecord(
  row: Record<string, unknown>,
): AcceleratorMentorAssignmentRecord {
  return {
    id: String(row.id),
    tenantId: String(row.tenant_id),
    mentorId: String(row.mentor_id),
    portalId: String(row.portal_id),
    notes: readString(row.notes),
    assignedBy: readString(row.assigned_by),
    updatedBy: readString(row.updated_by),
    createdAt: readString(row.created_at),
    updatedAt: readString(row.updated_at),
  };
}

export function normalizeMentorInput(input: AcceleratorMentorMutationInput) {
  const name = readString(input.name);
  if (!name) {
    throw new Error("Mentor name is required.");
  }

  return {
    name,
    headline: readString(input.headline),
    email: readString(input.email),
    linkedin_url: readString(input.linkedinUrl),
    industries: readStringArray(input.industries),
    expertise: readStringArray(input.expertise),
    strengths: readStringArray(input.strengths),
    topics: readStringArray(input.topics),
    compatible_stages: readStringArray(input.compatibleStages),
    availability: readAvailability(input.availability),
    capacity: input.capacity === null ? null : readCapacity(input.capacity),
    notes: readString(input.notes),
  };
}

export function mapAcceleratorMentorToTenantMentorProfile(
  mentor: AcceleratorMentorRecord,
): TenantMentorProfile {
  return {
    tenantId: mentor.tenantId,
    mentorId: mentor.id,
    mentorName: mentor.name,
    headline: mentor.headline,
    industries: [...mentor.industries],
    expertise: [...mentor.expertise],
    strengths: [...mentor.strengths],
    topics: [...mentor.topics],
    compatibleStages: [...mentor.compatibleStages],
    availability: mentor.availability,
    capacity: mentor.capacity,
    updatedAt: mentor.updatedAt,
  };
}
