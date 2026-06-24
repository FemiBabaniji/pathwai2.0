import type { TenantMentorAvailability } from "@/lib/accelerator/tenant-controller/schema";
import type {
  AcceleratorMentorRecord,
  AcceleratorMentorRegistry,
} from "./service";

export const FOUNDER_ASSIGNED_MENTOR_REQUEST_EVENT_TYPE = "founder_assigned_mentor_request_submitted";

export type AssignedMentorPortalMentor = {
  mentorId: string;
  name: string;
  headline: string | null;
  linkedinUrl: string | null;
  industries: readonly string[];
  expertise: readonly string[];
  strengths: readonly string[];
  topics: readonly string[];
  availability: TenantMentorAvailability;
  notes: string | null;
};

export type AssignedMentorPortalRequest = {
  id: string;
  mentorId: string;
  mentorName: string;
  topic: string;
  message: string;
  status: "requested";
  createdAt: string;
  founderName: string | null;
  startupName: string | null;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

export function buildAssignedMentorPortalMentors(args: {
  portalId: string;
  registry: AcceleratorMentorRegistry;
}): AssignedMentorPortalMentor[] {
  const assignedMentorIds = new Set(
    args.registry.assignments
      .filter((assignment) => assignment.portalId === args.portalId)
      .map((assignment) => assignment.mentorId),
  );

  return args.registry.mentors
    .filter((mentor) => assignedMentorIds.has(mentor.id))
    .map((mentor) => ({
      mentorId: mentor.id,
      name: mentor.name,
      headline: mentor.headline,
      linkedinUrl: mentor.linkedinUrl,
      industries: mentor.industries,
      expertise: mentor.expertise,
      strengths: mentor.strengths,
      topics: mentor.topics,
      availability: mentor.availability,
      notes: mentor.notes,
    }))
    .sort((left, right) => left.name.localeCompare(right.name) || left.mentorId.localeCompare(right.mentorId));
}

export function buildAssignedMentorRequestPayload(args: {
  mentor: AcceleratorMentorRecord;
  topic: string;
  message: string;
  founderName: string | null;
  startupName: string | null;
  createdAt: string;
}) {
  return {
    mentorId: args.mentor.id,
    mentorName: args.mentor.name,
    mentorHeadline: args.mentor.headline,
    topic: args.topic,
    message: args.message,
    status: "requested" as const,
    founderName: args.founderName,
    startupName: args.startupName,
    createdAt: args.createdAt,
  };
}

export function mapAssignedMentorRequestEvent(row: {
  id: string;
  payload: unknown;
  createdAt: string | null;
}): AssignedMentorPortalRequest | null {
  const payload = asRecord(row.payload);
  const mentorId = readString(payload.mentorId);
  const mentorName = readString(payload.mentorName);
  const topic = readString(payload.topic);
  const message = readString(payload.message);
  const createdAt = readString(row.createdAt) ?? readString(payload.createdAt);

  if (!mentorId || !mentorName || !topic || !message || !createdAt) {
    return null;
  }

  return {
    id: row.id,
    mentorId,
    mentorName,
    topic,
    message,
    status: "requested",
    createdAt,
    founderName: readString(payload.founderName),
    startupName: readString(payload.startupName),
  };
}
