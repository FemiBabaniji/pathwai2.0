import type { SupabaseClient } from "@supabase/supabase-js";

type QueryableDb = SupabaseClient;

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function normalizeEmail(value: string | null | undefined) {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim().toLowerCase()
    : null;
}

export function dedupeStrings(values: readonly string[]) {
  return [...new Set(values.filter((value) => value.trim().length > 0))];
}

export async function loadPortalSlugMap(args: {
  db: QueryableDb;
  tenantId: string;
  portalIds: readonly string[];
}) {
  if (args.portalIds.length === 0) {
    return new Map<string, string>();
  }

  const { data, error } = await args.db
    .from("engagements")
    .select("id, slug, tenant_id")
    .eq("tenant_id", args.tenantId)
    .in("id", [...args.portalIds]);

  if (error) {
    throw new Error(error.message || "Failed to load mentor access portal slugs.");
  }

  return new Map(
    ((data ?? []) as Array<Record<string, unknown>>)
      .map((row) => {
        const id = readString(row.id);
        const slug = readString(row.slug);
        if (!id || !slug) {
          return null;
        }

        return [id, slug] as const;
      })
      .filter((entry): entry is readonly [string, string] => Boolean(entry)),
  );
}

export function buildAssignmentsByMentorId(
  assignments: ReadonlyArray<{ mentorId: string; portalId: string }>,
) {
  const assignmentsByMentorId = new Map<string, string[]>();
  for (const assignment of assignments) {
    const bucket = assignmentsByMentorId.get(assignment.mentorId) ?? [];
    bucket.push(assignment.portalId);
    assignmentsByMentorId.set(assignment.mentorId, bucket);
  }

  return assignmentsByMentorId;
}

export function buildMemberUserIdByEmail(
  members: ReadonlyArray<{ email: string | null | undefined; userId: string }>,
) {
  return new Map(
    members
      .map((member) => {
        const email = normalizeEmail(member.email);
        if (!email) {
          return null;
        }

        return [email, member.userId] as const;
      })
      .filter((entry): entry is readonly [string, string] => Boolean(entry)),
  );
}

export function buildPendingInvitationIdByEmail(
  invitations: ReadonlyArray<{ email: string | null | undefined; id: string }>,
) {
  return new Map(
    invitations
      .map((invitation) => {
        const email = normalizeEmail(invitation.email);
        if (!email) {
          return null;
        }

        return [email, invitation.id] as const;
      })
      .filter((entry): entry is readonly [string, string] => Boolean(entry)),
  );
}

export function resolveMentorWorkspaceAccessStatus(args: {
  assignedPortalCount: number;
  mentorEmail: string | null;
  memberUserId: string | null;
  pendingInvitationId: string | null;
}) {
  if (args.assignedPortalCount === 0) {
    return "registry_only" as const;
  }

  if (!args.mentorEmail) {
    return "email_required" as const;
  }

  if (args.memberUserId) {
    return "active" as const;
  }

  if (args.pendingInvitationId) {
    return "invite_pending" as const;
  }

  return "invite_required" as const;
}

export function buildRegistryOnlyMentorWorkspaceAccessSummary(args: {
  mentorId: string;
  mentorEmail: string | null;
}) {
  return {
    mentorId: args.mentorId,
    mentorEmail: args.mentorEmail,
    memberUserId: null,
    pendingInvitationId: null,
    assignedPortalCount: 0,
    assignedPortalIds: [],
    assignedPortalSlugs: [],
    status: "registry_only" as const,
  };
}

export function buildMentorMissingEmailAccessSummary<T extends { assignedPortalCount: number }>(
  current: T,
) {
  return {
    ...current,
    mentorEmail: null,
    status: current.assignedPortalCount > 0 ? "email_required" as const : "registry_only" as const,
  };
}

export function buildMentorInvitationQueuedAccessSummary<T extends { assignedPortalCount: number }>(
  current: T,
  mentorEmail: string,
  pendingInvitationId: string,
) {
  return {
    ...current,
    mentorEmail,
    pendingInvitationId,
    status: current.assignedPortalCount > 0 ? "invite_pending" as const : "registry_only" as const,
  };
}
