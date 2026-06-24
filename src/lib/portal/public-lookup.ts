import crypto from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { resolveTenantByHostname } from "@/lib/tenant/resolve";

type PortalLookupRow = {
  id: string;
  slug: string;
  tenant_id?: string | null;
  share_token?: string | null;
};

export type PublicPortalEngagementLookupResult =
  | {
      ok: true;
      engagement: {
        id: string;
        slug: string;
        tenantId: string | null;
      };
    }
  | {
      ok: false;
      status: number;
      error: string;
    };

function secretsMatch(left?: string | null, right?: string | null) {
  if (!left || !right) return false;

  const leftBuffer = Buffer.from(left, "utf8");
  const rightBuffer = Buffer.from(right, "utf8");
  if (leftBuffer.length !== rightBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(leftBuffer, rightBuffer);
}

function normalizeLookupRow(row: PortalLookupRow) {
  return {
    id: row.id,
    slug: row.slug,
    tenantId: typeof row.tenant_id === "string" ? row.tenant_id : null,
  };
}

export async function resolvePublicPortalEngagementBySlug(args: {
  db: SupabaseClient;
  slug: string;
  token?: string | null;
  inviteToken?: string | null;
  hostname?: string | null;
}): Promise<PublicPortalEngagementLookupResult> {
  const tenant = await resolveTenantByHostname(args.hostname);

  if (tenant?.id) {
    const { data, error } = await args.db
      .from("engagements")
      .select("id, slug, tenant_id")
      .eq("tenant_id", tenant.id)
      .eq("slug", args.slug)
      .maybeSingle();

    if (error || !data) {
      return { ok: false, status: 404, error: "Portal not found" };
    }

    return {
      ok: true,
      engagement: normalizeLookupRow(data as PortalLookupRow),
    };
  }

  if (args.inviteToken) {
    const { data: invitation, error: invitationError } = await args.db
      .from("participant_invitations")
      .select("engagement_id")
      .eq("token", args.inviteToken)
      .maybeSingle();

    if (invitationError || !invitation?.engagement_id) {
      return { ok: false, status: 404, error: "Portal not found" };
    }

    const { data, error } = await args.db
      .from("engagements")
      .select("id, slug, tenant_id")
      .eq("id", invitation.engagement_id)
      .eq("slug", args.slug)
      .maybeSingle();

    if (error || !data) {
      return { ok: false, status: 404, error: "Portal not found" };
    }

    return {
      ok: true,
      engagement: normalizeLookupRow(data as PortalLookupRow),
    };
  }

  if (args.token) {
    const { data, error } = await args.db
      .from("engagements")
      .select("id, slug, tenant_id, share_token")
      .eq("slug", args.slug);

    if (error) {
      return { ok: false, status: 404, error: "Portal not found" };
    }

    const matches = ((data ?? []) as PortalLookupRow[])
      .filter((candidate) => secretsMatch(candidate.share_token ?? null, args.token));

    if (matches.length > 1) {
      return {
        ok: false,
        status: 409,
        error: "Portal slug is ambiguous without a tenant host. Use the full portal domain or share link.",
      };
    }

    if (!matches[0]) {
      return { ok: false, status: 404, error: "Portal not found" };
    }

    return {
      ok: true,
      engagement: normalizeLookupRow(matches[0]),
    };
  }

  const { data, error } = await args.db
    .from("engagements")
    .select("id, slug, tenant_id")
    .eq("slug", args.slug)
    .limit(2);

  if (error || !data?.length) {
    return { ok: false, status: 404, error: "Portal not found" };
  }

  if (data.length > 1) {
    return {
      ok: false,
      status: 409,
      error: "Portal slug is ambiguous without a tenant host. Use the full portal domain or share link.",
    };
  }

  return {
    ok: true,
    engagement: normalizeLookupRow(data[0] as PortalLookupRow),
  };
}
