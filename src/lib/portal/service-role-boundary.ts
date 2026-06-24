import { asAdminDb, getDemoAdminClient } from "@/lib/supabase/admin";
import {
  resolvePublicPortalBoundaryBySlug,
  type PublicPortalBoundaryResolution,
} from "./public-boundary";

export type PortalServiceRoleDb = NonNullable<ReturnType<typeof getDemoAdminClient>>;

// Public portal routes still need a server-only service-role bridge for
// anonymous share links, but that bridge should be explicit and centralized.
export function getPortalServiceRoleDb(): PortalServiceRoleDb | null {
  return getDemoAdminClient();
}

export { asAdminDb };

export async function resolvePublicPortalBoundaryBySlugWithServiceRole(args: {
  slug: string;
  token?: string | null;
  inviteToken?: string | null;
  hostname?: string | null;
}): Promise<PublicPortalBoundaryResolution> {
  const db = getPortalServiceRoleDb();

  if (!db) {
    return {
      ok: false,
      status: 500,
      error: "Database not configured",
    };
  }

  return resolvePublicPortalBoundaryBySlug({
    db,
    slug: args.slug,
    token: args.token,
    inviteToken: args.inviteToken,
    hostname: args.hostname,
  });
}
