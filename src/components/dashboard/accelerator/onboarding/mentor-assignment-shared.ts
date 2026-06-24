import type { AcceleratorMentorWorkspaceAccessSummary } from "@/lib/accelerator/mentors";
import type {
  AcceleratorOnboardingFounderRosterRecord,
  OperatorWorkspaceMentor,
  OperatorWorkspaceMentorAssignment,
} from "@/lib/accelerator/operator-workspace";

export type MentorAssignmentFounderRecord = Pick<
  AcceleratorOnboardingFounderRosterRecord,
  "portalId" | "founderName" | "founderEmail" | "startupName" | "stage"
>;

export type MentorAssignmentMentorRecord = Pick<
  OperatorWorkspaceMentor,
  "availability" | "createdAt" | "email" | "headline" | "mentorId" | "mentorName" | "tenantId" | "updatedAt"
>;

export type MentorAssignmentRecord = Pick<
  OperatorWorkspaceMentorAssignment,
  "createdAt" | "founderName" | "id" | "mentorId" | "mentorName" | "notes" | "portalId" | "startupName" | "tenantId" | "updatedAt"
>;

export type MentorAssignmentApiRecord = Pick<
  OperatorWorkspaceMentorAssignment,
  "createdAt" | "id" | "mentorId" | "notes" | "portalId" | "tenantId" | "updatedAt"
>;

type AssignmentRequest = {
  mentorId: string;
  notes?: string | null;
  portalId: string;
  tenantSlug?: string | null;
};

export type MentorAssignmentMutationResponse = {
  assignment?: MentorAssignmentApiRecord;
  mentorAccess?: AcceleratorMentorWorkspaceAccessSummary | null;
  mentorAccessError?: string | null;
  ok?: boolean;
};

type MentorAssignmentMutationSuccessResponse = MentorAssignmentMutationResponse & {
  assignment: MentorAssignmentApiRecord;
};

export function groupMentorAssignmentsByPortalId<T extends { portalId: string }>(
  assignments: readonly T[],
) {
  const next = new Map<string, T[]>();

  for (const assignment of assignments) {
    const bucket = next.get(assignment.portalId) ?? [];
    bucket.push(assignment);
    next.set(assignment.portalId, bucket);
  }

  return next;
}

export function sortMentorAssignments<T extends {
  id: string;
  mentorName: string;
  startupName: string;
}>(assignments: readonly T[]) {
  return [...assignments].sort((left, right) => (
    left.startupName.localeCompare(right.startupName)
    || left.mentorName.localeCompare(right.mentorName)
    || left.id.localeCompare(right.id)
  ));
}

export function buildMentorAssignmentRecord(args: {
  apiAssignment: MentorAssignmentApiRecord;
  founder: MentorAssignmentFounderRecord;
  mentor: MentorAssignmentMentorRecord;
}): MentorAssignmentRecord {
  return {
    createdAt: args.apiAssignment.createdAt,
    founderName: args.founder.founderName,
    id: args.apiAssignment.id,
    mentorId: args.apiAssignment.mentorId,
    mentorName: args.mentor.mentorName,
    notes: args.apiAssignment.notes,
    portalId: args.apiAssignment.portalId,
    startupName: args.founder.startupName,
    tenantId: args.apiAssignment.tenantId,
    updatedAt: args.apiAssignment.updatedAt,
  };
}

async function readJson(response: Response) {
  return response.json().catch(() => null) as Promise<(MentorAssignmentMutationResponse & { error?: string }) | null>;
}

export async function createMentorAssignmentRequest(
  args: AssignmentRequest,
): Promise<MentorAssignmentMutationSuccessResponse> {
  const response = await fetch("/api/accelerator/mentors/assignments", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
  });

  const payload = await readJson(response);
  if (!response.ok || !payload?.assignment) {
    throw new Error(payload?.error ?? "Failed to assign mentor.");
  }

  return {
    ...payload,
    assignment: payload.assignment,
  };
}

export async function deleteMentorAssignmentRequest(args: AssignmentRequest) {
  const response = await fetch("/api/accelerator/mentors/assignments", {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
  });

  const payload = await readJson(response);
  if (!response.ok) {
    throw new Error(payload?.error ?? "Failed to remove mentor assignment.");
  }

  return payload;
}
