import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createTenantInvitation,
  listTenantInvitations,
  listTenantMembers,
} from "@/lib/tenant/invitations";
import type {
  AcceleratorMentorRecord,
  AcceleratorMentorRegistry,
} from "./service";
import {
  buildAssignmentsByMentorId,
  buildMentorInvitationQueuedAccessSummary,
  buildMentorMissingEmailAccessSummary,
  buildRegistryOnlyMentorWorkspaceAccessSummary,
  buildMemberUserIdByEmail,
  buildPendingInvitationIdByEmail,
  dedupeStrings,
  loadPortalSlugMap,
  normalizeEmail,
  resolveMentorWorkspaceAccessStatus,
} from "./access-helpers";
import { loadTenantMentorRegistry } from "./service";

type QueryableDb = SupabaseClient;

export type AcceleratorMentorWorkspaceAccessStatus =
  | "active"
  | "email_required"
  | "invite_pending"
  | "invite_required"
  | "registry_only";

export type AcceleratorMentorWorkspaceAccessSummary = {
  mentorId: string;
  mentorEmail: string | null;
  memberUserId: string | null;
  pendingInvitationId: string | null;
  assignedPortalCount: number;
  assignedPortalIds: string[];
  assignedPortalSlugs: string[];
  status: AcceleratorMentorWorkspaceAccessStatus;
};

export async function loadAcceleratorMentorAssignedPortalSlugsForUser(args: {
  db: QueryableDb;
  tenantId: string;
  userEmail: string | null | undefined;
}) {
  const normalizedEmail = normalizeEmail(args.userEmail);
  if (!normalizedEmail) return [] as string[];

  const { data: mentorRows, error: mentorError } = await args.db
    .from("accelerator_tenant_mentors")
    .select("id")
    .eq("tenant_id", args.tenantId)
    .ilike("email", normalizedEmail);

  if (mentorError) {
    throw new Error(mentorError.message || "Failed to load mentor access registry rows.");
  }

  const mentorIds = ((mentorRows ?? []) as Array<Record<string, unknown>>)
    .map((row) => (
      typeof row.id === "string" && row.id.trim().length > 0
        ? row.id.trim()
        : null
    ))
    .filter((value): value is string => Boolean(value));
  if (mentorIds.length === 0) return [] as string[];

  const { data: assignmentRows, error: assignmentError } = await args.db
    .from("accelerator_tenant_mentor_assignments")
    .select("portal_id")
    .eq("tenant_id", args.tenantId)
    .in("mentor_id", mentorIds);

  if (assignmentError) {
    throw new Error(assignmentError.message || "Failed to load mentor access assignments.");
  }

  const portalIds = dedupeStrings(
    ((assignmentRows ?? []) as Array<Record<string, unknown>>)
      .map((row) => (
        typeof row.portal_id === "string" && row.portal_id.trim().length > 0
          ? row.portal_id.trim()
          : null
      ))
      .filter((value): value is string => Boolean(value)),
  );

  const portalSlugMap = await loadPortalSlugMap({
    db: args.db,
    tenantId: args.tenantId,
    portalIds,
  });

  return [...new Set(portalIds
    .map((portalId) => portalSlugMap.get(portalId) ?? null)
    .filter((value): value is string => Boolean(value)))]
    .sort((left, right) => left.localeCompare(right));
}

export async function loadAcceleratorMentorWorkspaceAccessSummaries(args: {
  db: QueryableDb;
  tenantId: string;
  registry?: AcceleratorMentorRegistry;
}) : Promise<AcceleratorMentorWorkspaceAccessSummary[]> {
  const registry = args.registry ?? await loadTenantMentorRegistry({
    db: args.db,
    tenantId: args.tenantId,
  });

  if (registry.mentors.length === 0) {
    return [];
  }

  const [members, invitations] = await Promise.all([
    listTenantMembers(args.db, {
      tenantId: args.tenantId,
    }),
    listTenantInvitations(args.db, {
      tenantId: args.tenantId,
    }),
  ]);

  const assignmentsByMentorId = buildAssignmentsByMentorId(registry.assignments);

  const portalIds = dedupeStrings(registry.assignments.map((assignment) => assignment.portalId));
  const portalSlugMap = await loadPortalSlugMap({
    db: args.db,
    tenantId: args.tenantId,
    portalIds,
  });

  const memberUserIdByEmail = buildMemberUserIdByEmail(members);
  const pendingInvitationIdByEmail = buildPendingInvitationIdByEmail(invitations);

  return registry.mentors
    .map((mentor) => {
      const mentorEmail = normalizeEmail(mentor.email);
      const assignedPortalIds = dedupeStrings(assignmentsByMentorId.get(mentor.id) ?? []);
      const assignedPortalSlugs = dedupeStrings(
        assignedPortalIds
          .map((portalId) => portalSlugMap.get(portalId) ?? null)
          .filter((value): value is string => Boolean(value)),
      ).sort((left, right) => left.localeCompare(right));
      const assignedPortalCount = assignedPortalIds.length;
      const memberUserId = mentorEmail ? memberUserIdByEmail.get(mentorEmail) ?? null : null;
      const pendingInvitationId = mentorEmail ? pendingInvitationIdByEmail.get(mentorEmail) ?? null : null;
      const status = resolveMentorWorkspaceAccessStatus({
        assignedPortalCount,
        mentorEmail,
        memberUserId,
        pendingInvitationId,
      });

      return {
        mentorId: mentor.id,
        mentorEmail,
        memberUserId,
        pendingInvitationId,
        assignedPortalCount,
        assignedPortalIds,
        assignedPortalSlugs,
        status,
      } satisfies AcceleratorMentorWorkspaceAccessSummary;
    })
    .sort((left, right) => left.mentorId.localeCompare(right.mentorId));
}

export async function ensureAcceleratorMentorWorkspaceAccess(args: {
  db: QueryableDb;
  tenantId: string;
  tenantName: string;
  acceptUrlBase: string;
  invitedByUserId: string;
  inviterEmail: string | null;
  mentor: Pick<AcceleratorMentorRecord, "id" | "email">;
  registry?: AcceleratorMentorRegistry;
}) : Promise<AcceleratorMentorWorkspaceAccessSummary> {
  const registry = args.registry ?? await loadTenantMentorRegistry({
    db: args.db,
    tenantId: args.tenantId,
  });
  const summaries = await loadAcceleratorMentorWorkspaceAccessSummaries({
    db: args.db,
    tenantId: args.tenantId,
    registry,
  });
  const current = summaries.find((entry) => entry.mentorId === args.mentor.id);

  if (!current) {
    return buildRegistryOnlyMentorWorkspaceAccessSummary({
      mentorId: args.mentor.id,
      mentorEmail: normalizeEmail(args.mentor.email),
    });
  }

  if (current.status !== "invite_required") {
    return current;
  }

  const mentorRow = registry.mentors.find((mentor) => mentor.id === args.mentor.id) ?? null;
  const mentorEmail = normalizeEmail(mentorRow?.email ?? args.mentor.email);
  if (!mentorEmail) {
    return buildMentorMissingEmailAccessSummary(current);
  }

  try {
    const result = await createTenantInvitation(args.db, {
      tenantId: args.tenantId,
      tenantName: args.tenantName,
      email: mentorEmail,
      role: "viewer",
      invitedByUserId: args.invitedByUserId,
      inviterEmail: args.inviterEmail,
      acceptUrlBase: args.acceptUrlBase,
      metadata: {
        mentor_id: args.mentor.id,
        portal_ids: current.assignedPortalIds,
        portal_slugs: current.assignedPortalSlugs,
        source: "accelerator_mentor_assignment",
      },
    });

    return buildMentorInvitationQueuedAccessSummary(current, mentorEmail, result.invitation.id);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create mentor workspace invitation.";
    if (
      /already a workspace member/i.test(message)
      || /already exists/i.test(message)
    ) {
      const refreshed = await loadAcceleratorMentorWorkspaceAccessSummaries({
        db: args.db,
        tenantId: args.tenantId,
        registry,
      });
      const next = refreshed.find((entry) => entry.mentorId === args.mentor.id);
      if (next) {
        return next;
      }
    }

    throw new Error(message);
  }
}
