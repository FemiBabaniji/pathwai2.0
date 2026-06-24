import crypto from "node:crypto";
import type { User } from "@supabase/supabase-js";
import { getDefaultAccess, type ParticipantRole } from "@/types/participant";
import {
  normalizePortalInvitationAccessState,
  normalizePortalParticipantAccessState,
  normalizePortalParticipantRole,
} from "@/lib/public-runtime/contracts/participant-access-state";
import { resolveTenantByHostname } from "@/lib/tenant/resolve";
import type { PortalServiceRoleDb } from "./service-role-boundary";
import type {
  PortalAccessEngagementRow,
  PortalAccessResult,
  PortalInvitationRow,
  PortalParticipantAccessRow,
} from "./access-types";

type PortalAccessDb = PortalServiceRoleDb;
const PORTAL_ACCESS_ENGAGEMENT_SELECT = "id, slug, name, tenant_id, phase, value, currency, start_date, end_date, updated_at, theme, client_id, owner_id, share_token, share_token_expires_at, share_token_revoked_at";

export function isTokenExpired(expiresAt?: string | null) {
  if (!expiresAt) return false;
  const expiresAtMs = new Date(expiresAt).getTime();
  if (Number.isNaN(expiresAtMs)) return false;
  return expiresAtMs < Date.now();
}

export function emailsMatch(left?: string | null, right?: string | null) {
  if (!left || !right) return false;
  return left.trim().toLowerCase() === right.trim().toLowerCase();
}

export function secretsMatch(left?: string | null, right?: string | null) {
  if (!left || !right) return false;

  const leftBuffer = Buffer.from(left, "utf8");
  const rightBuffer = Buffer.from(right, "utf8");
  if (leftBuffer.length !== rightBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(leftBuffer, rightBuffer);
}

export function normalizeParticipantRole(value: unknown): ParticipantRole {
  return normalizePortalParticipantRole(value);
}

export async function resolvePortalAccessEngagementBySlug(args: {
  supabase: PortalAccessDb;
  slug: string;
  token?: string | null;
  inviteToken?: string | null;
  hostname?: string | null;
}): Promise<
  | { ok: true; engagement: PortalAccessEngagementRow }
  | { ok: false; status: number; error: string }
> {
  const tenant = await resolveTenantByHostname(args.hostname);
  let engagement: PortalAccessEngagementRow | null = null;
  let engagementError: { message?: string | null } | null = null;

  if (tenant?.id) {
    const result = await args.supabase
      .from("engagements")
      .select(PORTAL_ACCESS_ENGAGEMENT_SELECT)
      .eq("tenant_id", tenant.id)
      .eq("slug", args.slug)
      .maybeSingle();

    engagement = (result.data as PortalAccessEngagementRow | null) ?? null;
    engagementError = result.error;
  } else if (args.token) {
    const result = await args.supabase
      .from("engagements")
      .select(PORTAL_ACCESS_ENGAGEMENT_SELECT)
      .eq("slug", args.slug);

    if (result.error) {
      engagementError = result.error;
    } else {
      const matches = ((result.data ?? []) as PortalAccessEngagementRow[])
        .filter((candidate) => secretsMatch(candidate.share_token ?? null, args.token ?? null));

      if (matches.length > 1) {
        return {
          ok: false,
          status: 409,
          error: "Portal slug is ambiguous without a tenant host. Use the full portal domain or share link.",
        };
      }

      engagement = matches[0] ?? null;
    }
  } else if (args.inviteToken) {
    const { data: invitationLookup, error: invitationLookupError } = await args.supabase
      .from("participant_invitations")
      .select("engagement_id")
      .eq("token", args.inviteToken)
      .maybeSingle();

    if (invitationLookupError) {
      return { ok: false, status: 500, error: invitationLookupError.message || "Failed to resolve invitation" };
    }

    if (!invitationLookup?.engagement_id) {
      return { ok: false, status: 404, error: "Engagement not found" };
    }

    const result = await args.supabase
      .from("engagements")
      .select(PORTAL_ACCESS_ENGAGEMENT_SELECT)
      .eq("id", invitationLookup.engagement_id)
      .eq("slug", args.slug)
      .maybeSingle();

    engagement = (result.data as PortalAccessEngagementRow | null) ?? null;
    engagementError = result.error;
  } else {
    const { data, error } = await args.supabase
      .from("engagements")
      .select(PORTAL_ACCESS_ENGAGEMENT_SELECT)
      .eq("slug", args.slug)
      .limit(2);

    if (error) {
      engagementError = error;
    } else if (!data || data.length === 0) {
      engagement = null;
    } else if (data.length > 1) {
      return {
        ok: false,
        status: 409,
        error: "Portal slug is ambiguous without a tenant host. Use the full portal domain or share link.",
      };
    } else {
      engagement = data[0] as PortalAccessEngagementRow;
    }
  }

  if (engagementError || !engagement) {
    return { ok: false, status: 404, error: "Engagement not found" };
  }

  return {
    ok: true,
    engagement,
  };
}

export async function loadPortalAccessEngagementById(args: {
  supabase: PortalAccessDb;
  engagementId: string;
}): Promise<
  | { ok: true; engagement: PortalAccessEngagementRow }
  | { ok: false; status: number; error: string }
> {
  const { data, error } = await args.supabase
    .from("engagements")
    .select(PORTAL_ACCESS_ENGAGEMENT_SELECT)
    .eq("id", args.engagementId)
    .maybeSingle();

  if (error || !data) {
    return {
      ok: false,
      status: 404,
      error: "Engagement not found",
    };
  }

  return {
    ok: true,
    engagement: data as PortalAccessEngagementRow,
  };
}

export async function resolveAuthenticatedPortalParticipantAccess(args: {
  supabase: PortalAccessDb;
  engagement: PortalAccessEngagementRow;
  inviteToken?: string | null;
  user: Pick<User, "id" | "email">;
}): Promise<PortalAccessResult> {
  const invitation = args.inviteToken
    ? await args.supabase
        .from("participant_invitations")
        .select("id, engagement_id, email, name, role, invited_by, invited_at, expires_at, accepted_at, revoked_at")
        .eq("engagement_id", args.engagement.id)
        .eq("token", args.inviteToken)
        .maybeSingle()
    : null;

  const inviteRow = (invitation?.data as PortalInvitationRow | null) ?? null;
  const invitationState = normalizePortalInvitationAccessState({
    row: inviteRow,
    isExpired: isTokenExpired,
  });
  let participant: PortalParticipantAccessRow | null = null;

  const { data: directParticipant } = await args.supabase
    .from("engagement_participants")
    .select("id, name, user_id, email, role, joined_at, last_active_at, client_contact_id")
    .eq("engagement_id", args.engagement.id)
    .eq("user_id", args.user.id)
    .maybeSingle();

  participant = (directParticipant as PortalParticipantAccessRow | null) ?? null;

  if (!participant && args.user.email) {
    const { data: emailParticipant } = await args.supabase
      .from("engagement_participants")
      .select("id, name, user_id, email, role, joined_at, last_active_at, client_contact_id")
      .eq("engagement_id", args.engagement.id)
      .ilike("email", args.user.email)
      .maybeSingle();

    participant = (emailParticipant as PortalParticipantAccessRow | null) ?? null;
  }

  if (
    !participant
    && inviteRow
    && args.user.email
    && !inviteRow.accepted_at
    && !inviteRow.revoked_at
    && !isTokenExpired(inviteRow.expires_at)
    && emailsMatch(args.user.email, inviteRow.email)
  ) {
    const participantRole = normalizeParticipantRole(inviteRow.role);
    const { data: clientContact } = args.engagement.client_id
      ? await args.supabase
          .from("client_contacts")
          .select("id")
          .eq("client_id", args.engagement.client_id)
          .ilike("email", inviteRow.email)
          .maybeSingle()
      : { data: null };

    const { data: createdParticipant } = await args.supabase
      .from("engagement_participants")
      .insert({
        engagement_id: args.engagement.id,
        user_id: args.user.id,
        client_contact_id: clientContact?.id ?? null,
        name: inviteRow.name,
        email: inviteRow.email,
        role: participantRole,
        access: getDefaultAccess(participantRole),
        invited_by: inviteRow.invited_by ?? null,
        invited_at: inviteRow.invited_at,
        joined_at: new Date().toISOString(),
        last_active_at: new Date().toISOString(),
      })
      .select("id, name, user_id, email, role, joined_at, last_active_at, client_contact_id")
      .single();

    if (createdParticipant) {
      participant = createdParticipant as PortalParticipantAccessRow;
    }
  }

  if (!participant) {
    if (invitationState?.status === "revoked") {
      return { ok: false, status: 403, error: "This invite has been revoked. Please request a new invite." };
    }

    if (invitationState?.status === "expired") {
      return { ok: false, status: 403, error: "This invite has expired. Please request a new invite." };
    }

    if (invitationState && args.user.email && !emailsMatch(args.user.email, invitationState.email)) {
      return { ok: false, status: 403, error: "Sign in with the invited email address to access this room." };
    }

    return { ok: false, status: 403, error: "Access denied" };
  }

  const now = new Date().toISOString();
  const participantUpdates: Record<string, unknown> = {
    last_active_at: now,
  };

  if (!participant.user_id) {
    participantUpdates.user_id = args.user.id;
  }

  if (!participant.joined_at) {
    participantUpdates.joined_at = now;
  }

  await args.supabase
    .from("engagement_participants")
    .update(participantUpdates)
    .eq("id", participant.id);

  let acceptedInviteNow = false;

  if (
    invitationState?.status === "valid"
    && args.user.email
    && emailsMatch(args.user.email, invitationState.email)
  ) {
    await args.supabase
      .from("participant_invitations")
      .update({ accepted_at: now })
      .eq("id", invitationState.id);
    acceptedInviteNow = true;
  }

  const participantState = normalizePortalParticipantAccessState({
    ...participant,
    user_id: participant?.user_id ?? args.user.id,
    joined_at: participant?.joined_at ?? now,
    last_active_at: now,
  });

  if (acceptedInviteNow) {
    await args.supabase.rpc("insert_engagement_event", {
      p_engagement_id: args.engagement.id,
      p_event_type: "portal_invite_accepted",
      p_payload: {
        invitationId: invitationState?.id ?? null,
        participantId: participantState?.id ?? null,
        email: participantState?.email ?? null,
      },
      p_actor_id: args.user.id,
      p_actor_type: "user",
    });
  }

  return {
    ok: true,
    engagement: args.engagement,
    accessMode: "participant",
    tenantRole: null,
    participant: participantState,
  };
}
