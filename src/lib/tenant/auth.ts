import { cache } from "react";
import { cookies, headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { notFound, redirect } from "next/navigation";
import type { AuthContext } from "@/lib/auth/requireAuth";
import { requireAuth } from "@/lib/auth/requireAuth";
import { loadServerUserContext } from "@/lib/auth/server-user";
import {
  buildBfnDemoAdminLoginPath,
  resolveBfnDemoAdminPageContext,
  resolveBfnDemoAdminPageSnapshot,
  resolveBfnDemoAdminRequestContext,
  resolveBfnDemoAdminRequestTenant,
} from "@/lib/accelerator/bfn/demo-admin-access";
import { buildRuntimeCacheKey, readThroughRuntimeCache } from "@/lib/server/runtime-cache";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import { resolveTenantFromHeaderStores, resolveTenantFromRequest, resolveTenantBySlug, type TenantHostContext } from "./resolve";

export type TenantRole = "owner" | "admin" | "editor" | "viewer";

export type TenantMembershipContext = AuthContext & {
  tenant: TenantHostContext;
  tenantRole: TenantRole;
  isPlatformAdmin: boolean;
};

export type OptionalTenantSlugPageSnapshot = { membership: Pick<TenantMembershipContext, "tenantRole" | "isPlatformAdmin"> | null; supabase: AuthContext["supabase"]; tenant: TenantHostContext; user: AuthContext["user"] | null };

type TenantMembershipRow = {
  role?: string | null;
};

const TENANT_MEMBERSHIP_TTL_MS = 30 * 1000;

function normalizeTenantRole(value: unknown): TenantRole {
  switch (value) {
    case "admin":
    case "editor":
    case "viewer":
      return value;
    default:
      return "owner";
  }
}

export async function resolveTenantMembership(
  userId: string,
  tenant: TenantHostContext,
): Promise<Pick<TenantMembershipContext, "tenantRole" | "isPlatformAdmin"> | null> {
  return readThroughRuntimeCache(
    buildRuntimeCacheKey(["tenant-membership", tenant.id, userId]),
    TENANT_MEMBERSHIP_TTL_MS,
    async () => {
      const db = getDemoAdminClient();
      if (!db) return null;

      const [{ data: platformAdmin }, { data: memberData, error: memberError }] = await Promise.all([
        db.from("platform_admins").select("user_id").eq("user_id", userId).maybeSingle(),
        db.from("tenant_members").select("role").eq("tenant_id", tenant.id).eq("user_id", userId).maybeSingle(),
      ]);

      if (memberError) {
        console.error("Tenant membership lookup error:", memberError);
      }

      if (platformAdmin || tenant.ownerUserId === userId) {
        return {
          tenantRole: "owner",
          isPlatformAdmin: Boolean(platformAdmin),
        };
      }

      const member = memberData as TenantMembershipRow | null;
      if (!member) return null;

      return {
        tenantRole: normalizeTenantRole(member.role),
        isPlatformAdmin: false,
      };
    },
  );
}

export const loadOptionalTenantSlugPageSnapshot = cache(async (tenantSlug: string): Promise<OptionalTenantSlugPageSnapshot | null> => {
  const tenant = await resolveTenantBySlug(tenantSlug);
  if (!tenant) {
    return null;
  }

  const { supabase, user } = await loadServerUserContext();
  const demoContext = await resolveBfnDemoAdminPageSnapshot({ supabase, tenant });
  const membership = demoContext
    ? {
        tenantRole: demoContext.tenantRole,
        isPlatformAdmin: demoContext.isPlatformAdmin,
      }
    : user
      ? await resolveTenantMembership(user.id, tenant)
      : null;

  return {
    membership,
    supabase,
    tenant,
    user: demoContext?.user ?? user,
  };
});

async function requireResolvedTenantPageRole(
  tenant: TenantHostContext,
  allowedRoles: TenantRole[],
  nextPath: string,
): Promise<TenantMembershipContext> {
  const { supabase, user } = await loadServerUserContext();
  const demoContext = await resolveBfnDemoAdminPageContext({
    allowedRoles,
    supabase,
    tenant,
  });
  if (demoContext) {
    return demoContext;
  }

  if (!user) {
    const demoLoginPath = buildBfnDemoAdminLoginPath(tenant, nextPath);
    if (demoLoginPath) {
      redirect(demoLoginPath);
    }
    redirect(`/auth/login?next=${encodeURIComponent(nextPath)}`);
  }

  const membership = await resolveTenantMembership(user.id, tenant);
  if (!membership || !allowedRoles.includes(membership.tenantRole)) {
    notFound();
  }

  return {
    user,
    supabase,
    tenant,
    tenantRole: membership.tenantRole,
    isPlatformAdmin: membership.isPlatformAdmin,
  };
}

export async function requireTenantPageRole(
  allowedRoles: TenantRole[],
  options?: { nextPath?: string },
): Promise<TenantMembershipContext> {
  const [headerStore, cookieStore] = await Promise.all([headers(), cookies()]);
  const tenant = await resolveTenantFromHeaderStores(headerStore, cookieStore);
  if (!tenant) notFound();

  return requireResolvedTenantPageRole(
    tenant,
    allowedRoles,
    options?.nextPath ?? "/dashboard",
  );
}

export async function requireTenantSlugPageRole(
  tenantSlug: string,
  allowedRoles: TenantRole[],
  options?: { nextPath?: string },
): Promise<TenantMembershipContext> {
  const snapshot = await loadOptionalTenantSlugPageSnapshot(tenantSlug);
  if (!snapshot) {
    notFound();
  }

  if (!snapshot.user) {
    const nextPath = options?.nextPath ?? `/${snapshot.tenant.slug}`;
    const demoLoginPath = buildBfnDemoAdminLoginPath(snapshot.tenant, nextPath);
    if (demoLoginPath) {
      redirect(demoLoginPath);
    }
    redirect(`/auth/login?next=${encodeURIComponent(nextPath)}`);
  }

  if (!snapshot.membership || !allowedRoles.includes(snapshot.membership.tenantRole)) {
    notFound();
  }

  return {
    user: snapshot.user,
    supabase: snapshot.supabase,
    tenant: snapshot.tenant,
    tenantRole: snapshot.membership.tenantRole,
    isPlatformAdmin: snapshot.membership.isPlatformAdmin,
  };
}

export async function requireTenantRequestRole(
  request: NextRequest,
  allowedRoles: TenantRole[],
): Promise<{ success: true; context: TenantMembershipContext } | { success: false; response: NextResponse }> {
  const demoTenant = await resolveBfnDemoAdminRequestTenant(request);
  if (demoTenant) {
    const demoContext = await resolveBfnDemoAdminRequestContext({
      allowedRoles,
      request,
      tenant: demoTenant,
    });
    if (demoContext) {
      return {
        success: true,
        context: demoContext,
      };
    }
  }

  const auth = await requireAuth();
  if (!auth.success) return auth;

  const tenant = await resolveTenantFromRequest(request) ?? demoTenant;
  if (!tenant) {
    return {
      success: false,
      response: NextResponse.json(
        { error: "Tenant not found", message: "No tenant is configured for this host" },
        { status: 404 },
      ),
    };
  }

  const membership = await resolveTenantMembership(auth.context.user.id, tenant);
  if (!membership || !allowedRoles.includes(membership.tenantRole)) {
    return {
      success: false,
      response: NextResponse.json(
        { error: "Forbidden", message: "You do not have permission for this tenant action" },
        { status: 403 },
      ),
    };
  }

  return {
    success: true,
    context: {
      ...auth.context,
      tenant,
      tenantRole: membership.tenantRole,
      isPlatformAdmin: membership.isPlatformAdmin,
    },
  };
}

export async function requireTenantSlugRequestRole(
  tenantSlug: string,
  allowedRoles: TenantRole[],
): Promise<{ success: true; context: TenantMembershipContext } | { success: false; response: NextResponse }> {
  const tenant = await resolveTenantBySlug(tenantSlug);
  if (!tenant) {
    return {
      success: false,
      response: NextResponse.json(
        { error: "Tenant not found", message: "No tenant exists for that tenant slug" },
        { status: 404 },
      ),
    };
  }

  const demoContext = await resolveBfnDemoAdminPageContext({
    allowedRoles,
    tenant,
  });
  if (demoContext) {
    return {
      success: true,
      context: demoContext,
    };
  }

  const auth = await requireAuth();
  if (!auth.success) return auth;

  const membership = await resolveTenantMembership(auth.context.user.id, tenant);
  if (!membership || !allowedRoles.includes(membership.tenantRole)) {
    return {
      success: false,
      response: NextResponse.json(
        { error: "Forbidden", message: "You do not have permission for this tenant action" },
        { status: 403 },
      ),
    };
  }

  return {
    success: true,
    context: {
      ...auth.context,
      tenant,
      tenantRole: membership.tenantRole,
      isPlatformAdmin: membership.isPlatformAdmin,
    },
  };
}
