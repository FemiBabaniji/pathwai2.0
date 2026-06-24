import type { User, SupabaseClient } from "@supabase/supabase-js";
import {
  type ParticipantMatchRow,
  type TenantAccessRow,
  type TenantMembershipRow,
} from "./founder-portal-session-shared";

export async function loadParticipantMatch(args: {
  db: SupabaseClient;
  engagementId: string;
  user: User | null;
}) {
  if (!args.user?.id && !args.user?.email) return null;
  let query = args.db
    .from("engagement_participants")
    .select("id, user_id, email, role")
    .eq("engagement_id", args.engagementId)
    .eq("role", "client_contact")
    .limit(1);
  if (args.user?.id) query = query.eq("user_id", args.user.id);
  else if (args.user?.email) query = query.ilike("email", args.user.email);
  const { data, error } = await query.maybeSingle();
  if (error) throw new Error(error.message || "Failed to load founder portal participant");
  return (data as ParticipantMatchRow | null) ?? null;
}

function normalizeTenantRole(value: unknown) {
  switch (value) {
    case "admin":
    case "editor":
    case "viewer":
      return value;
    default:
      return "owner";
  }
}

function isTenantWriteRole(value: unknown) {
  const role = normalizeTenantRole(value);
  return role === "owner" || role === "admin" || role === "editor";
}

export async function loadOperatorCanEdit(args: {
  db: SupabaseClient;
  tenantId: string;
  userId: string | null | undefined;
}) {
  if (!args.userId) return false;
  const [{ data: tenantData, error: tenantError }, { data: platformAdminData, error: platformAdminError }, { data: memberData, error: memberError }] = await Promise.all([
    args.db.from("tenants").select("owner_user_id, status").eq("id", args.tenantId).maybeSingle(),
    args.db.from("platform_admins").select("user_id").eq("user_id", args.userId).maybeSingle(),
    args.db.from("tenant_members").select("role").eq("tenant_id", args.tenantId).eq("user_id", args.userId).maybeSingle(),
  ]);
  if (tenantError) {
    console.error("Founder portal tenant lookup error:", tenantError);
    return false;
  }
  if (platformAdminError) console.error("Founder portal platform admin lookup error:", platformAdminError);
  if (memberError) console.error("Founder portal tenant membership lookup error:", memberError);
  const tenant = (tenantData as TenantAccessRow | null) ?? null;
  if (!tenant || tenant.status === "suspended" || tenant.status === "archived") return false;
  if (platformAdminData || tenant.owner_user_id === args.userId) return true;
  const member = (memberData as TenantMembershipRow | null) ?? null;
  return Boolean(member && isTenantWriteRole(member.role));
}

export function buildEditingReason(args: {
  user: User | null;
  savedToAccount: boolean;
  emailMatchesFounder: boolean;
}) {
  if (!args.user) {
    return "Only the portal owner account can edit this profile. Sign in with the founder email that was used in intake.";
  }
  if (!args.savedToAccount) {
    return "Only the portal owner account can edit this profile. Save this portal to your account first.";
  }
  if (!args.emailMatchesFounder) {
    return "Only the portal owner account can edit this profile. Use the same email that was submitted during intake.";
  }
  return "Only the portal owner account can edit this profile.";
}
