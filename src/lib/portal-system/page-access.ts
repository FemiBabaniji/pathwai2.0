import {
  requireTenantPageRole,
  requireTenantSlugPageRole,
  type TenantMembershipContext,
  type TenantRole,
} from "@/lib/tenant/auth";

export const PORTAL_WORKSPACE_READ_ROLES: TenantRole[] = ["owner", "admin", "editor", "viewer"];
export const PORTAL_WORKSPACE_WRITE_ROLES: TenantRole[] = ["owner", "admin", "editor"];

type RequirePortalRoleArgs = {
  tenantSlug?: string | null;
  nextPath?: string;
};

function normalizeTenantSlug(value?: string | null) {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim().toLowerCase()
    : null;
}

async function requirePortalRole(
  allowedRoles: TenantRole[],
  args: RequirePortalRoleArgs | undefined,
  fallbackNextPath: string,
): Promise<TenantMembershipContext> {
  const tenantSlug = normalizeTenantSlug(args?.tenantSlug);
  const nextPath = args?.nextPath?.trim() || fallbackNextPath;

  if (tenantSlug) {
    return requireTenantSlugPageRole(tenantSlug, allowedRoles, { nextPath });
  }

  return requireTenantPageRole(allowedRoles, { nextPath });
}

export async function requirePortalWorkspaceReadPageRole(
  args?: RequirePortalRoleArgs,
) {
  return requirePortalRole(
    PORTAL_WORKSPACE_READ_ROLES,
    args,
    "/dashboard",
  );
}

export async function requirePortalSmartIntakesPageRole(
  args?: RequirePortalRoleArgs,
) {
  return requirePortalRole(
    PORTAL_WORKSPACE_READ_ROLES,
    args,
    "/dashboard/accelerator/smart-intakes",
  );
}
