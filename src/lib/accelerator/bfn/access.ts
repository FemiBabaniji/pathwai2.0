import type { SupabaseClient, User } from "@supabase/supabase-js";
import {
  ACCELERATOR_CAMPAIGN_WRITE_ROLES,
  ACCELERATOR_READ_ROLES,
} from "@/lib/accelerator/access";
import { BFN_ACCELERATOR_TENANT_SLUG } from "@/lib/accelerator/bfn/defaults";
import { loadFounderPortalEditingSession } from "@/lib/accelerator/founder-portal-session";
import {
  requireTenantSlugPageRole,
  resolveTenantMembership,
  type TenantRole,
} from "@/lib/tenant/auth";
import type { TenantHostContext } from "@/lib/tenant/resolve";

export const BFN_DIRECTORY_READ_ROLES: TenantRole[] = ACCELERATOR_READ_ROLES;
export const BFN_DASHBOARD_READ_ROLES: TenantRole[] = ACCELERATOR_READ_ROLES;
export const BFN_CAMPAIGN_WRITE_ROLES: TenantRole[] = ACCELERATOR_CAMPAIGN_WRITE_ROLES;

export async function requireBfnDashboardPageRole(nextPath = `/${BFN_ACCELERATOR_TENANT_SLUG}/dashboard`) {
  return requireTenantSlugPageRole(BFN_ACCELERATOR_TENANT_SLUG, BFN_DASHBOARD_READ_ROLES, {
    nextPath,
  });
}

export async function requireBfnFleetPageRole(nextPath = `/${BFN_ACCELERATOR_TENANT_SLUG}/dashboard/fleet`) {
  return requireTenantSlugPageRole(BFN_ACCELERATOR_TENANT_SLUG, BFN_DASHBOARD_READ_ROLES, {
    nextPath,
  });
}

export async function requireBfnCampaignsPageRole(nextPath = `/${BFN_ACCELERATOR_TENANT_SLUG}/dashboard/campaigns`) {
  return requireTenantSlugPageRole(BFN_ACCELERATOR_TENANT_SLUG, BFN_CAMPAIGN_WRITE_ROLES, {
    nextPath,
  });
}

export async function requireBfnQuestionnairesPageRole(nextPath = `/${BFN_ACCELERATOR_TENANT_SLUG}/dashboard/questionnaires`) {
  return requireTenantSlugPageRole(BFN_ACCELERATOR_TENANT_SLUG, BFN_CAMPAIGN_WRITE_ROLES, {
    nextPath,
  });
}

export async function requireBfnSettingsPageRole(nextPath = `/${BFN_ACCELERATOR_TENANT_SLUG}/dashboard/settings`) {
  return requireTenantSlugPageRole(BFN_ACCELERATOR_TENANT_SLUG, BFN_CAMPAIGN_WRITE_ROLES, {
    nextPath,
  });
}

export async function requireBfnRolloutPageRole(nextPath = `/${BFN_ACCELERATOR_TENANT_SLUG}/dashboard/rollout`) {
  return requireTenantSlugPageRole(BFN_ACCELERATOR_TENANT_SLUG, BFN_DASHBOARD_READ_ROLES, {
    nextPath,
  });
}

export type BfnDirectoryAccessResult =
  | {
      ok: true;
      accessMode: "member" | "portal_holder";
      tenantRole: TenantRole | null;
    }
  | {
      ok: false;
      status: number;
      error: string;
    };

export async function resolveBfnDirectoryAccess(args: {
  db: SupabaseClient;
  tenant: TenantHostContext;
  user: User | null;
  accessPortalSlug?: string | null;
  token?: string | null;
  invite?: string | null;
  host?: string | null;
}) : Promise<BfnDirectoryAccessResult> {
  if (args.user?.id) {
    const membership = await resolveTenantMembership(args.user.id, args.tenant);
    if (membership && BFN_DIRECTORY_READ_ROLES.includes(membership.tenantRole)) {
      return {
        ok: true,
        accessMode: "member",
        tenantRole: membership.tenantRole,
      };
    }
  }

  if (args.accessPortalSlug && (args.token || args.invite)) {
    const sessionResult = await loadFounderPortalEditingSession({
      db: args.db,
      slug: args.accessPortalSlug,
      token: args.token ?? null,
      invite: args.invite ?? null,
      host: args.host ?? null,
      user: args.user,
    });

    if (!sessionResult.ok) {
      return {
        ok: false,
        status: sessionResult.status,
        error: sessionResult.error,
      };
    }

    if (sessionResult.session.context.portal.tenant_id !== args.tenant.id) {
      return {
        ok: false,
        status: 403,
        error: "This founder portal does not belong to the BFN directory tenant.",
      };
    }

    return {
      ok: true,
      accessMode: "portal_holder",
      tenantRole: null,
    };
  }

  if (args.user) {
    return {
      ok: false,
      status: 403,
      error: "You do not have permission to view this BFN directory.",
    };
  }

  return {
    ok: false,
    status: 401,
    error: "Sign in as a BFN member or open the directory from a valid founder portal link.",
  };
}
