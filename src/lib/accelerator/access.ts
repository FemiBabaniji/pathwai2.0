import { NextRequest } from "next/server";
import {
  requireTenantPageRole,
  requireTenantRequestRole,
  requireTenantSlugPageRole,
  requireTenantSlugRequestRole,
  type TenantMembershipContext,
  type TenantRole,
} from "@/lib/tenant/auth";
import type { BfnCapabilities } from "@/lib/accelerator/bfn/rbac";

export const ACCELERATOR_READ_ROLES: TenantRole[] = ["owner", "admin", "editor", "viewer"];
export const ACCELERATOR_WRITE_ROLES: TenantRole[] = ["owner", "admin", "editor"];
export const ACCELERATOR_CAMPAIGN_WRITE_ROLES: TenantRole[] = ACCELERATOR_WRITE_ROLES;

type RequireAcceleratorRoleArgs = {
  tenantSlug?: string | null;
  nextPath?: string;
};

type RequireAcceleratorRequestRoleArgs = {
  request: NextRequest;
  allowedRoles: readonly TenantRole[];
  tenantSlug?: string | null;
  bfnCapability?: keyof BfnCapabilities;
};

function normalizeTenantSlug(value?: string | null) {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim().toLowerCase()
    : null;
}

async function requireAcceleratorRole(
  allowedRoles: TenantRole[],
  args: RequireAcceleratorRoleArgs | undefined,
  fallbackNextPath: string,
): Promise<TenantMembershipContext> {
  const tenantSlug = normalizeTenantSlug(args?.tenantSlug);
  const nextPath = args?.nextPath?.trim() || fallbackNextPath;

  if (tenantSlug) {
    return requireTenantSlugPageRole(tenantSlug, allowedRoles, {
      nextPath,
    });
  }

  return requireTenantPageRole(allowedRoles, {
    nextPath,
  });
}

export async function requireAcceleratorReadPageRole(
  args?: RequireAcceleratorRoleArgs,
) {
  return requireAcceleratorRole(
    ACCELERATOR_READ_ROLES,
    args,
    "/dashboard",
  );
}

export async function requireAcceleratorWritePageRole(
  args?: RequireAcceleratorRoleArgs,
) {
  return requireAcceleratorRole(
    ACCELERATOR_WRITE_ROLES,
    args,
    "/dashboard",
  );
}

export async function requireAcceleratorCampaignPageRole(
  args?: RequireAcceleratorRoleArgs,
) {
  return requireAcceleratorRole(
    ACCELERATOR_WRITE_ROLES,
    args,
    "/dashboard/accelerator/campaigns",
  );
}

export async function requireAcceleratorQuestionnairePageRole(
  args?: RequireAcceleratorRoleArgs,
) {
  return requireAcceleratorRole(
    ACCELERATOR_WRITE_ROLES,
    args,
    "/dashboard/accelerator/questionnaires",
  );
}

export async function requireAcceleratorRequestsPageRole(
  args?: RequireAcceleratorRoleArgs,
) {
  return requireAcceleratorRole(
    ACCELERATOR_WRITE_ROLES,
    args,
    "/dashboard/accelerator/requests",
  );
}

export async function requireAcceleratorSmartIntakesPageRole(
  args?: RequireAcceleratorRoleArgs,
) {
  return requireAcceleratorRole(
    ACCELERATOR_READ_ROLES,
    args,
    "/dashboard/accelerator/smart-intakes",
  );
}

export async function requireAcceleratorResultsPageRole(
  args?: RequireAcceleratorRoleArgs,
) {
  return requireAcceleratorRole(
    ACCELERATOR_READ_ROLES,
    args,
    "/dashboard/accelerator/results",
  );
}

export async function requireAcceleratorReadRequestRole(request: NextRequest) {
  return requireAcceleratorRequestRole({
    request,
    allowedRoles: ACCELERATOR_READ_ROLES,
  });
}

export async function requireAcceleratorWriteRequestRole(request: NextRequest) {
  return requireAcceleratorRequestRole({
    request,
    allowedRoles: ACCELERATOR_WRITE_ROLES,
  });
}

export async function requireAcceleratorCampaignRequestRole(request: NextRequest) {
  return requireAcceleratorRequestRole({
    request,
    allowedRoles: ACCELERATOR_CAMPAIGN_WRITE_ROLES,
  });
}

export async function requireAcceleratorCampaignSlugRequestRole(
  request: NextRequest,
  tenantSlug: string,
) {
  return requireAcceleratorRequestRole({
    request,
    tenantSlug,
    allowedRoles: ACCELERATOR_CAMPAIGN_WRITE_ROLES,
  });
}

export async function requireAcceleratorQuestionnaireRequestRole(request: NextRequest) {
  return requireAcceleratorRequestRole({
    request,
    allowedRoles: ACCELERATOR_WRITE_ROLES,
  });
}

export async function requireAcceleratorSettingsRequestRole(request: NextRequest) {
  return requireAcceleratorRequestRole({
    request,
    allowedRoles: ACCELERATOR_WRITE_ROLES,
  });
}

export async function requireAcceleratorConnectionsRequestRole(request: NextRequest) {
  return requireAcceleratorRequestRole({
    request,
    allowedRoles: ACCELERATOR_WRITE_ROLES,
  });
}

export async function requireAcceleratorRequestRole(args: RequireAcceleratorRequestRoleArgs) {
  const tenantSlug = normalizeTenantSlug(args.tenantSlug);

  if (tenantSlug) {
    return requireTenantSlugRequestRole(tenantSlug, [...args.allowedRoles]);
  }

  return requireTenantRequestRole(args.request, [...args.allowedRoles]);
}

export async function requireAcceleratorReadSlugRequestRole(
  request: NextRequest,
  tenantSlug: string,
) {
  return requireAcceleratorRequestRole({
    request,
    tenantSlug,
    allowedRoles: ACCELERATOR_READ_ROLES,
  });
}

export async function requireAcceleratorWriteSlugRequestRole(
  request: NextRequest,
  tenantSlug: string,
) {
  return requireAcceleratorRequestRole({
    request,
    tenantSlug,
    allowedRoles: ACCELERATOR_WRITE_ROLES,
  });
}

export async function requireAcceleratorAskSlugRequestRole(request: NextRequest, tenantSlug: string) {
  return requireAcceleratorRequestRole({
    request,
    tenantSlug,
    allowedRoles: ACCELERATOR_READ_ROLES,
  });
}
