import "server-only";

import { cache } from "react";
import { ACCELERATOR_WRITE_ROLES } from "@/lib/accelerator/access";
import { loadClaimedPortalOwnerships } from "@/lib/accelerator/bfn/rbac-owned-portals";
import { buildTenantPortalPath } from "@/lib/accelerator/portal-routes";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import { loadOptionalTenantSlugPageSnapshot } from "@/lib/tenant/auth";

export const resolveFounderOnlyTenantWorkspaceRedirect = cache(async (tenantSlug: string) => {
  const snapshot = await loadOptionalTenantSlugPageSnapshot(tenantSlug);
  if (!snapshot?.user) {
    return null;
  }

  if (snapshot.membership && ACCELERATOR_WRITE_ROLES.includes(snapshot.membership.tenantRole)) {
    return null;
  }

  const db = getDemoAdminClient();
  if (!db) {
    return null;
  }

  const claimedPortals = await loadClaimedPortalOwnerships({
    db,
    tenantId: snapshot.tenant.id,
    userId: snapshot.user.id,
    participantRole: "client_contact",
  });
  const primaryPortalSlug = claimedPortals[0]?.portalSlug ?? null;

  return primaryPortalSlug
    ? buildTenantPortalPath({ slug: primaryPortalSlug })
    : null;
});
