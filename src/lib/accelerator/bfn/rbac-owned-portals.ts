import type { SupabaseClient } from "@supabase/supabase-js";

type ClaimedPortalOwnership = {
  portalSlug: string;
  joinedAt: string | null;
  lastActiveAt: string | null;
  portalUpdatedAt: string | null;
};

function readIsoTimestampMs(value: string | null | undefined) {
  if (!value) {
    return Number.NEGATIVE_INFINITY;
  }

  const timestamp = new Date(value).getTime();
  return Number.isFinite(timestamp) ? timestamp : Number.NEGATIVE_INFINITY;
}

export async function loadClaimedPortalOwnerships(args: {
  db: SupabaseClient;
  tenantId: string;
  userId: string;
  participantRole: string;
}) {
  const { data: participantRows, error: participantError } = await args.db
    .from("engagement_participants")
    .select("engagement_id, joined_at, last_active_at")
    .eq("user_id", args.userId)
    .eq("role", args.participantRole);

  if (participantError) {
    throw new Error(participantError.message || "Failed to load claimed portal ownerships");
  }

  const normalizedParticipants = (participantRows ?? [])
    .map((row) => ({
      engagementId: typeof row.engagement_id === "string" ? row.engagement_id : null,
      joinedAt: typeof row.joined_at === "string" ? row.joined_at : null,
      lastActiveAt: typeof row.last_active_at === "string" ? row.last_active_at : null,
    }))
    .filter((row): row is { engagementId: string; joinedAt: string | null; lastActiveAt: string | null } => Boolean(row.engagementId));

  if (normalizedParticipants.length === 0) {
    return [] satisfies ClaimedPortalOwnership[];
  }

  const { data: portalRows, error: portalError } = await args.db
    .from("engagements")
    .select("id, slug, updated_at, tenant_id")
    .eq("tenant_id", args.tenantId)
    .in("id", normalizedParticipants.map((row) => row.engagementId));

  if (portalError) {
    throw new Error(portalError.message || "Failed to load claimed portal slugs");
  }

  const portalById = new Map(
    (portalRows ?? [])
      .map((row) => ([
        typeof row.id === "string" ? row.id : "",
        {
          portalSlug: typeof row.slug === "string" ? row.slug : null,
          portalUpdatedAt: typeof row.updated_at === "string" ? row.updated_at : null,
        },
      ] as const))
      .filter(([id, value]) => id.length > 0 && value.portalSlug),
  );

  return normalizedParticipants
    .map((row) => {
      const portal = portalById.get(row.engagementId);
      if (!portal?.portalSlug) {
        return null;
      }

      return {
        portalSlug: portal.portalSlug,
        joinedAt: row.joinedAt,
        lastActiveAt: row.lastActiveAt,
        portalUpdatedAt: portal.portalUpdatedAt,
      } satisfies ClaimedPortalOwnership;
    })
    .filter((row): row is ClaimedPortalOwnership => Boolean(row))
    .sort((left, right) => (
      readIsoTimestampMs(right.lastActiveAt) - readIsoTimestampMs(left.lastActiveAt)
      || readIsoTimestampMs(right.joinedAt) - readIsoTimestampMs(left.joinedAt)
      || readIsoTimestampMs(right.portalUpdatedAt) - readIsoTimestampMs(left.portalUpdatedAt)
      || left.portalSlug.localeCompare(right.portalSlug)
    ));
}
