import type { TenantRole } from "@/lib/tenant/auth";
import type { PortalRuntimeFamily } from "@/lib/portal/runtime-family";

export type PortalParticipantRole =
  | "lead_consultant"
  | "consultant"
  | "client_contact"
  | "client_observer"
  | "observer";

export type PortalAccessMode =
  | "token"
  | "participant"
  | "tenant_member"
  | "cross_portal_founder_readonly";

export type PortalParticipantAccessState = {
  id: string;
  name: string | null;
  userId: string | null;
  email: string | null;
  role: PortalParticipantRole;
  joinedAt: string | null;
  lastActiveAt: string | null;
  clientContactId: string | null;
};

export type PortalInvitationAccessStatus = "valid" | "accepted" | "revoked" | "expired";

export type PortalInvitationAccessState = {
  id: string;
  engagementId: string;
  email: string;
  name: string;
  role: PortalParticipantRole;
  invitedBy: string | null;
  invitedAt: string;
  expiresAt: string;
  acceptedAt: string | null;
  revokedAt: string | null;
  status: PortalInvitationAccessStatus;
};

export type PortalAccessFailure = {
  ok: false;
  status: number;
  error: string;
  code?: "wrong_runtime_family" | "not_found" | "gone";
  runtimeFamily?: PortalRuntimeFamily | null;
  canonicalPagePath?: string | null;
  canonicalApiPath?: string | null;
};

export type PortalAccessSuccess<TEngagement> = {
  ok: true;
  engagement: TEngagement;
  accessMode: PortalAccessMode;
  participant: PortalParticipantAccessState | null;
  tenantRole: TenantRole | null;
};

type ParticipantAccessStateLike = {
  id: string;
  name?: string | null;
  user_id?: string | null;
  email?: string | null;
  role?: string | null;
  joined_at?: string | null;
  last_active_at?: string | null;
  client_contact_id?: string | null;
};

type InvitationAccessStateLike = {
  id: string;
  engagement_id: string;
  email: string;
  name: string;
  role: string;
  invited_by?: string | null;
  invited_at: string;
  expires_at: string;
  accepted_at?: string | null;
  revoked_at?: string | null;
};

function readOptionalString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function normalizePortalParticipantRole(value: unknown): PortalParticipantRole {
  switch (value) {
    case "lead_consultant":
    case "consultant":
    case "client_contact":
    case "client_observer":
    case "observer":
      return value;
    default:
      return "client_contact";
  }
}

export function normalizePortalParticipantAccessState(
  row: ParticipantAccessStateLike | null | undefined,
): PortalParticipantAccessState | null {
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    name: readOptionalString(row.name),
    userId: readOptionalString(row.user_id),
    email: readOptionalString(row.email),
    role: normalizePortalParticipantRole(row.role),
    joinedAt: readOptionalString(row.joined_at),
    lastActiveAt: readOptionalString(row.last_active_at),
    clientContactId: readOptionalString(row.client_contact_id),
  };
}

export function normalizePortalInvitationAccessState(args: {
  row: InvitationAccessStateLike | null | undefined;
  isExpired: (expiresAt?: string | null) => boolean;
}): PortalInvitationAccessState | null {
  const row = args.row;
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    engagementId: row.engagement_id,
    email: row.email,
    name: row.name,
    role: normalizePortalParticipantRole(row.role),
    invitedBy: readOptionalString(row.invited_by),
    invitedAt: row.invited_at,
    expiresAt: row.expires_at,
    acceptedAt: readOptionalString(row.accepted_at),
    revokedAt: readOptionalString(row.revoked_at),
    status: row.revoked_at
      ? "revoked"
      : row.accepted_at
        ? "accepted"
        : args.isExpired(row.expires_at)
          ? "expired"
          : "valid",
  };
}
