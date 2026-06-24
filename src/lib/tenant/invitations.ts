import crypto from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { sendManagedEmail } from "@/lib/email/client";
import { getDemoAdminClient } from "@/lib/supabase/admin";

type InvitationDb = SupabaseClient;

export type TenantInvitationRole = "admin" | "editor" | "viewer";
export type TenantInvitationStatus = "pending" | "accepted" | "revoked" | "expired";
export type TenantManagementRole = "owner" | "admin" | "editor" | "viewer";

const TOKEN_BYTES = 32;
const DEFAULT_EXPIRY_HOURS = 7 * 24;

export type TenantInvitationRow = {
  id: string;
  tenantId: string;
  email: string;
  role: TenantInvitationRole;
  status: TenantInvitationStatus;
  expiresAt: string;
  invitedBy: string | null;
  acceptedAt: string | null;
  acceptedBy: string | null;
  revokedAt: string | null;
  revokedBy: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
};

export type TenantMemberRow = {
  tenantId: string;
  userId: string;
  role: TenantManagementRole;
  invitedBy: string | null;
  joinedAt: string | null;
  createdAt: string;
  updatedAt: string;
  email: string | null;
  fullName: string | null;
};

export type TenantMembershipAuditEvent = {
  id: string;
  tenantId: string;
  actorUserId: string | null;
  subjectUserId: string | null;
  subjectEmail: string | null;
  eventKind:
    | "invitation_sent"
    | "invitation_revoked"
    | "invitation_resent"
    | "invitation_accepted"
    | "invitation_expired"
    | "member_joined"
    | "member_portal_access_granted"
    | "member_role_changed"
    | "member_removed";
  beforeRole: TenantManagementRole | null;
  afterRole: TenantManagementRole | null;
  metadata: Record<string, unknown>;
  createdAt: string;
};

function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

// Precedence guard: an actor may only mutate a target whose role is strictly
// below their own. `owner` outranks all; `admin` may mutate `editor`/`viewer`
// but never another `admin` or `owner`. Granting a role higher than the actor's
// rank is also forbidden (admin cannot grant admin).
const ROLE_RANK: Record<TenantManagementRole, number> = {
  owner: 3,
  admin: 2,
  editor: 1,
  viewer: 0,
};

export function assertCanMutateMember(args: {
  actorRole: TenantManagementRole;
  targetRole: TenantManagementRole;
  grantedRole?: TenantManagementRole | null;
}): void {
  if (ROLE_RANK[args.actorRole] <= ROLE_RANK[args.targetRole]) {
    throw new Error(
      args.targetRole === "owner"
        ? "The workspace owner role cannot be changed from this surface"
        : "Admins cannot modify other admins; only the workspace owner can",
    );
  }
  if (args.grantedRole && ROLE_RANK[args.grantedRole] >= ROLE_RANK[args.actorRole]) {
    throw new Error("Cannot grant a role at or above your own");
  }
}

function generateInvitationToken() {
  return crypto.randomBytes(TOKEN_BYTES).toString("base64url");
}

export function isInvitationExpired(invitation: Pick<TenantInvitationRow, "status" | "expiresAt">): boolean {
  if (invitation.status === "expired") return true;
  return new Date(invitation.expiresAt).getTime() <= Date.now();
}

export function hashInvitationToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function asInvitationRole(value: unknown): TenantInvitationRole | null {
  return value === "admin" || value === "editor" || value === "viewer" ? value : null;
}

function asInvitationStatus(value: unknown): TenantInvitationStatus {
  switch (value) {
    case "pending":
    case "accepted":
    case "revoked":
    case "expired":
      return value;
    default:
      return "pending";
  }
}

function asMemberRole(value: unknown): TenantManagementRole {
  switch (value) {
    case "owner":
    case "admin":
    case "editor":
    case "viewer":
      return value;
    default:
      return "viewer";
  }
}

function mapInvitationRow(row: Record<string, unknown>): TenantInvitationRow {
  return {
    id: String(row.id),
    tenantId: String(row.tenant_id),
    email: String(row.email),
    role: (asInvitationRole(row.role) ?? "viewer") as TenantInvitationRole,
    status: asInvitationStatus(row.status),
    expiresAt: String(row.expires_at),
    invitedBy: typeof row.invited_by === "string" ? row.invited_by : null,
    acceptedAt: typeof row.accepted_at === "string" ? row.accepted_at : null,
    acceptedBy: typeof row.accepted_by === "string" ? row.accepted_by : null,
    revokedAt: typeof row.revoked_at === "string" ? row.revoked_at : null,
    revokedBy: typeof row.revoked_by === "string" ? row.revoked_by : null,
    metadata: row.metadata && typeof row.metadata === "object" && !Array.isArray(row.metadata)
      ? row.metadata as Record<string, unknown>
      : {},
    createdAt: String(row.created_at ?? new Date(0).toISOString()),
    updatedAt: String(row.updated_at ?? new Date(0).toISOString()),
  };
}

function mapMemberRow(row: Record<string, unknown>): TenantMemberRow {
  const profile = row.profile && typeof row.profile === "object" && !Array.isArray(row.profile)
    ? row.profile as Record<string, unknown>
    : null;
  return {
    tenantId: String(row.tenant_id),
    userId: String(row.user_id),
    role: asMemberRole(row.role),
    invitedBy: typeof row.invited_by === "string" ? row.invited_by : null,
    joinedAt: typeof row.joined_at === "string" ? row.joined_at : null,
    createdAt: String(row.created_at ?? new Date(0).toISOString()),
    updatedAt: String(row.updated_at ?? new Date(0).toISOString()),
    email: profile && typeof profile.email === "string" ? profile.email : null,
    fullName: profile && typeof profile.full_name === "string" ? profile.full_name : null,
  };
}

function mapAuditRow(row: Record<string, unknown>): TenantMembershipAuditEvent {
  return {
    id: String(row.id),
    tenantId: String(row.tenant_id),
    actorUserId: typeof row.actor_user_id === "string" ? row.actor_user_id : null,
    subjectUserId: typeof row.subject_user_id === "string" ? row.subject_user_id : null,
    subjectEmail: typeof row.subject_email === "string" ? row.subject_email : null,
    eventKind: String(row.event_kind) as TenantMembershipAuditEvent["eventKind"],
    beforeRole: row.before_role ? asMemberRole(row.before_role) : null,
    afterRole: row.after_role ? asMemberRole(row.after_role) : null,
    metadata: row.metadata && typeof row.metadata === "object" && !Array.isArray(row.metadata)
      ? row.metadata as Record<string, unknown>
      : {},
    createdAt: String(row.created_at ?? new Date(0).toISOString()),
  };
}

export function getInvitationsAdminDb(): InvitationDb | null {
  return getDemoAdminClient() ?? null;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

async function emitMembershipAudit(db: InvitationDb, args: {
  tenantId: string;
  actorUserId: string | null;
  subjectUserId?: string | null;
  subjectEmail?: string | null;
  eventKind: TenantMembershipAuditEvent["eventKind"];
  beforeRole?: TenantManagementRole | null;
  afterRole?: TenantManagementRole | null;
  metadata?: Record<string, unknown>;
}) {
  const { error } = await db.from("tenant_membership_audit_events").insert({
    tenant_id: args.tenantId,
    actor_user_id: args.actorUserId,
    subject_user_id: args.subjectUserId ?? null,
    subject_email: args.subjectEmail ?? null,
    event_kind: args.eventKind,
    before_role: args.beforeRole ?? null,
    after_role: args.afterRole ?? null,
    metadata: args.metadata ?? {},
  });
  if (error) {
    throw new Error(error.message || "Failed to record tenant membership audit event");
  }
}

export async function listTenantInvitations(
  db: InvitationDb,
  args: { tenantId: string; includeHistorical?: boolean; limit?: number },
): Promise<TenantInvitationRow[]> {
  let query = db
    .from("tenant_invitations")
    .select("*")
    .eq("tenant_id", args.tenantId)
    .order("created_at", { ascending: false })
    .limit(Math.min(args.limit ?? 100, 200));

  if (!args.includeHistorical) {
    query = query.eq("status", "pending");
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(error.message || "Failed to list tenant invitations");
  }
  return ((data ?? []) as Record<string, unknown>[]).map(mapInvitationRow);
}

export async function listTenantMembers(
  db: InvitationDb,
  args: { tenantId: string },
): Promise<TenantMemberRow[]> {
  const { data, error } = await db
    .from("tenant_members")
    .select("tenant_id, user_id, role, invited_by, joined_at, created_at, updated_at")
    .eq("tenant_id", args.tenantId)
    .order("role", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) {
    throw new Error(error.message || "Failed to list tenant members");
  }

  const rows = ((data ?? []) as Record<string, unknown>[]).map(mapMemberRow);
  if (rows.length === 0) return rows;

  const userIds = rows.map((row) => row.userId);
  const { data: profilesData } = await db
    .from("profiles")
    .select("user_id, email, full_name")
    .in("user_id", userIds);

  const profiles = new Map<string, { email: string | null; fullName: string | null }>();
  for (const profile of (profilesData ?? []) as Record<string, unknown>[]) {
    const id = profile.user_id as string;
    profiles.set(id, {
      email: typeof profile.email === "string" ? profile.email : null,
      fullName: typeof profile.full_name === "string" ? profile.full_name : null,
    });
  }

  return rows.map((row) => ({
    ...row,
    email: profiles.get(row.userId)?.email ?? row.email,
    fullName: profiles.get(row.userId)?.fullName ?? row.fullName,
  }));
}

export async function listTenantMembershipAudit(
  db: InvitationDb,
  args: { tenantId: string; limit?: number },
): Promise<TenantMembershipAuditEvent[]> {
  const { data, error } = await db
    .from("tenant_membership_audit_events")
    .select("*")
    .eq("tenant_id", args.tenantId)
    .order("created_at", { ascending: false })
    .limit(Math.min(args.limit ?? 50, 200));
  if (error) {
    throw new Error(error.message || "Failed to load tenant membership audit");
  }
  return ((data ?? []) as Record<string, unknown>[]).map(mapAuditRow);
}

export async function createTenantInvitation(
  db: InvitationDb,
  args: {
    tenantId: string;
    tenantName: string;
    email: string;
    role: TenantInvitationRole;
    invitedByUserId: string | null;
    inviterEmail: string | null;
    metadata?: Record<string, unknown>;
    expiresInHours?: number;
    acceptUrlBase: string;
  },
): Promise<{ invitation: TenantInvitationRow; tokenIssued: string; emailDelivery: { success: boolean; error?: string } }> {
  const email = normalizeEmail(args.email);
  if (!email || email.indexOf("@") < 1) {
    throw new Error("A valid email address is required");
  }

  const role = asInvitationRole(args.role);
  if (!role) {
    throw new Error("Invitation role must be admin, editor, or viewer");
  }

  const ownerCheck = await db
    .from("tenants")
    .select("id, owner_user_id")
    .eq("id", args.tenantId)
    .maybeSingle();
  const ownerEmail = await db
    .from("profiles")
    .select("email")
    .eq("user_id", (ownerCheck.data as { owner_user_id?: string } | null)?.owner_user_id ?? "00000000-0000-0000-0000-000000000000")
    .maybeSingle();
  if (typeof ownerEmail.data === "object" && ownerEmail.data && (ownerEmail.data as { email?: string }).email
      && normalizeEmail((ownerEmail.data as { email?: string }).email!) === email) {
    throw new Error("The workspace owner is already a member; no invitation needed");
  }

  const memberCheck = await db
    .from("tenant_members")
    .select("user_id")
    .eq("tenant_id", args.tenantId)
    .limit(1);
  const memberUserIds = ((memberCheck.data ?? []) as { user_id?: string }[])
    .map((row) => row.user_id)
    .filter((value): value is string => typeof value === "string");
  if (memberUserIds.length > 0) {
    const profileMatch = await db
      .from("profiles")
      .select("user_id")
      .ilike("email", email)
      .in("user_id", memberUserIds)
      .maybeSingle();
    if (profileMatch.data) {
      throw new Error("That email is already a workspace member");
    }
  }

  const token = generateInvitationToken();
  const tokenHash = hashInvitationToken(token);
  const expiresAt = new Date(Date.now() + (args.expiresInHours ?? DEFAULT_EXPIRY_HOURS) * 3_600_000).toISOString();

  const { data, error } = await db
    .from("tenant_invitations")
    .insert({
      tenant_id: args.tenantId,
      email,
      role,
      token_hash: tokenHash,
      expires_at: expiresAt,
      invited_by: args.invitedByUserId,
      metadata: {
        inviter_email: args.inviterEmail,
        ...(args.metadata ?? {}),
      },
    })
    .select("*")
    .single();

  if (error || !data) {
    if (error?.code === "23505") {
      throw new Error("A pending invitation already exists for that email");
    }
    throw new Error(error?.message || "Failed to create invitation");
  }

  const invitation = mapInvitationRow(data as Record<string, unknown>);

  await emitMembershipAudit(db, {
    tenantId: args.tenantId,
    actorUserId: args.invitedByUserId,
    subjectEmail: email,
    eventKind: "invitation_sent",
    afterRole: role,
    metadata: { invitation_id: invitation.id, role },
  });

  const acceptUrl = buildAcceptUrl(args.acceptUrlBase, token);
  const expiresLabel = new Date(expiresAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const inviterDisplay = args.inviterEmail ?? "your workspace owner";
  const send = await sendManagedEmail({
    tenantId: args.tenantId,
    to: email,
    fromName: `${args.tenantName} Workspace`,
    subject: `${inviterDisplay} invited you to ${args.tenantName} on CoArray`,
    tags: [{ name: "category", value: "team-invitation" }],
    html: `
      <div style="font-family: system-ui, sans-serif; max-width: 540px; margin: 0 auto; padding: 32px;">
        <p style="color: #64748b; font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; margin: 0 0 24px;">${args.tenantName}</p>
        <h1 style="margin: 0 0 16px; font-size: 26px; line-height: 1.2; color: #0f172a;">You've been invited to ${args.tenantName}</h1>
        <p style="margin: 0 0 14px; color: #334155; line-height: 1.7;">${inviterDisplay} added you as a <strong>${role}</strong> on the ${args.tenantName} workspace.</p>
        <p style="margin: 0 0 24px; color: #334155; line-height: 1.7;">Accept the invitation to join. The link expires on ${expiresLabel}.</p>
        <a href="${acceptUrl}" style="display: inline-block; background: #0f172a; color: #fff; text-decoration: none; padding: 12px 18px; border-radius: 10px; font-weight: 600;">Accept invitation</a>
        <p style="margin: 24px 0 0; color: #94a3b8; font-size: 12px; line-height: 1.6;">If you weren't expecting this email, you can ignore it.</p>
      </div>
    `,
  });

  return {
    invitation,
    tokenIssued: token,
    emailDelivery: send.success ? { success: true } : { success: false, error: send.error },
  };
}

export function buildAcceptUrl(base: string, token: string) {
  const trimmed = base.replace(/\/$/, "");
  return `${trimmed}/invite/${encodeURIComponent(token)}`;
}

export async function revokeTenantInvitation(
  db: InvitationDb,
  args: { tenantId: string; invitationId: string; actorUserId: string },
): Promise<TenantInvitationRow> {
  const lookup = await db
    .from("tenant_invitations")
    .select("*")
    .eq("id", args.invitationId)
    .eq("tenant_id", args.tenantId)
    .maybeSingle();

  if (lookup.error || !lookup.data) {
    throw new Error(lookup.error?.message || "Invitation not found");
  }

  const existing = mapInvitationRow(lookup.data as Record<string, unknown>);
  if (existing.status !== "pending") {
    return existing;
  }

  const { data, error } = await db
    .from("tenant_invitations")
    .update({
      status: "revoked",
      revoked_at: new Date().toISOString(),
      revoked_by: args.actorUserId,
    })
    .eq("id", args.invitationId)
    .eq("tenant_id", args.tenantId)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to revoke invitation");
  }

  await emitMembershipAudit(db, {
    tenantId: args.tenantId,
    actorUserId: args.actorUserId,
    subjectEmail: existing.email,
    eventKind: "invitation_revoked",
    beforeRole: existing.role,
    metadata: { invitation_id: existing.id },
  });

  return mapInvitationRow(data as Record<string, unknown>);
}

export async function findInvitationByToken(
  db: InvitationDb,
  args: { token: string },
): Promise<TenantInvitationRow | null> {
  const tokenHash = hashInvitationToken(args.token);
  const { data, error } = await db
    .from("tenant_invitations")
    .select("*")
    .eq("token_hash", tokenHash)
    .maybeSingle();
  if (error) {
    throw new Error(error.message || "Failed to load invitation by token");
  }
  return data ? mapInvitationRow(data as Record<string, unknown>) : null;
}

export async function acceptTenantInvitation(
  db: InvitationDb,
  args: { token: string; userId: string; userEmail: string | null },
): Promise<{ invitation: TenantInvitationRow; alreadyMember: boolean }> {
  const { data, error } = await db.rpc("tenant_invitations_accept", {
    p_token_hash: hashInvitationToken(args.token),
    p_user_id: args.userId,
    p_user_email: args.userEmail ? normalizeEmail(args.userEmail) : null,
  });
  if (error) {
    throw new Error(error.message || "Failed to accept invitation");
  }

  const result = asRecord(data);
  const invitation = asRecord(result?.invitation);
  if (!result || !invitation) {
    throw new Error("Failed to accept invitation");
  }

  return {
    alreadyMember: result.already_member === true,
    invitation: mapInvitationRow(invitation),
  };
}

export async function expirePendingInvitations(
  db: InvitationDb,
  args: { now?: Date } = {},
): Promise<{ expired: number }> {
  const now = (args.now ?? new Date()).toISOString();
  const { data, error } = await db
    .from("tenant_invitations")
    .update({ status: "expired" })
    .eq("status", "pending")
    .lt("expires_at", now)
    .select("id, tenant_id, email, role");
  if (error) {
    throw new Error(error.message || "Failed to expire pending invitations");
  }
  const expired = (data ?? []) as Array<{ id: string; tenant_id: string; email: string; role: TenantInvitationRole }>;
  for (const row of expired) {
    await emitMembershipAudit(db, {
      tenantId: row.tenant_id,
      actorUserId: null,
      subjectEmail: row.email,
      eventKind: "invitation_expired",
      afterRole: row.role,
      metadata: { invitation_id: row.id },
    });
  }
  return { expired: expired.length };
}

export async function changeTenantMemberRole(
  db: InvitationDb,
  args: {
    tenantId: string;
    userId: string;
    nextRole: TenantInvitationRole;
    actorUserId: string;
    actorRole: TenantManagementRole;
  },
): Promise<TenantMemberRow> {
  const before = await db
    .from("tenant_members")
    .select("role")
    .eq("tenant_id", args.tenantId)
    .eq("user_id", args.userId)
    .maybeSingle();

  if (before.error || !before.data) {
    throw new Error(before.error?.message || "Member not found");
  }

  const beforeRole = asMemberRole((before.data as { role?: string }).role);
  assertCanMutateMember({
    actorRole: args.actorRole,
    targetRole: beforeRole,
    grantedRole: args.nextRole,
  });

  const { data, error } = await db
    .from("tenant_members")
    .update({ role: args.nextRole })
    .eq("tenant_id", args.tenantId)
    .eq("user_id", args.userId)
    .select("tenant_id, user_id, role, invited_by, joined_at, created_at, updated_at")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to update member role");
  }

  await emitMembershipAudit(db, {
    tenantId: args.tenantId,
    actorUserId: args.actorUserId,
    subjectUserId: args.userId,
    eventKind: "member_role_changed",
    beforeRole,
    afterRole: args.nextRole,
  });

  return mapMemberRow(data as Record<string, unknown>);
}

export async function removeTenantMember(
  db: InvitationDb,
  args: {
    tenantId: string;
    userId: string;
    actorUserId: string;
    actorRole: TenantManagementRole;
  },
): Promise<void> {
  const before = await db
    .from("tenant_members")
    .select("role")
    .eq("tenant_id", args.tenantId)
    .eq("user_id", args.userId)
    .maybeSingle();

  if (before.error || !before.data) {
    throw new Error(before.error?.message || "Member not found");
  }

  const beforeRole = asMemberRole((before.data as { role?: string }).role);
  assertCanMutateMember({ actorRole: args.actorRole, targetRole: beforeRole });

  const { error } = await db
    .from("tenant_members")
    .delete()
    .eq("tenant_id", args.tenantId)
    .eq("user_id", args.userId);

  if (error) {
    throw new Error(error.message || "Failed to remove member");
  }

  await emitMembershipAudit(db, {
    tenantId: args.tenantId,
    actorUserId: args.actorUserId,
    subjectUserId: args.userId,
    eventKind: "member_removed",
    beforeRole,
  });
}
