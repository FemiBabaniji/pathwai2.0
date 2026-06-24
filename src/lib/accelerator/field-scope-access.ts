import type { SupabaseClient } from "@supabase/supabase-js";
import {
  mergePortfolioFieldScopes,
  normalizePortfolioFieldScope,
  PORTFOLIO_FIELD_SCOPES,
  readPortfolioFieldScopeArray,
  type PortfolioFieldScope,
} from "@/lib/accelerator/portfolio/field-scopes";
import type { ResolvedAcceleratorTenantProductConfig } from "@/lib/accelerator/productization";
import type { TenantRole } from "@/lib/tenant/auth";

type AcceleratorUserFieldScopeGrantRow = {
  scope?: string | null;
};

function resolveTenantRoleFieldScopeMap(
  productConfig: Pick<ResolvedAcceleratorTenantProductConfig, "rbac"> | null | undefined,
) {
  return productConfig?.rbac?.fieldScopesByTenantRole ?? null;
}

export function resolveDefaultPortfolioFieldScopesForTenantRole(args: {
  tenantRole?: TenantRole | null;
  productConfig: Pick<ResolvedAcceleratorTenantProductConfig, "rbac"> | null | undefined;
}) {
  const role = args.tenantRole ?? null;
  if (!role) {
    return [];
  }

  const scopeMap = resolveTenantRoleFieldScopeMap(args.productConfig);
  return readPortfolioFieldScopeArray(scopeMap?.[role]);
}

export async function loadAcceleratorUserFieldScopeGrants(args: {
  db: SupabaseClient;
  tenantId: string;
  userId: string | null | undefined;
}) : Promise<PortfolioFieldScope[]> {
  if (!args.userId) {
    return [];
  }

  const { data, error } = await args.db
    .from("accelerator_user_field_scope_grants")
    .select("scope")
    .eq("tenant_id", args.tenantId)
    .eq("user_id", args.userId);

  if (error) {
    throw new Error(error.message || "Failed to load accelerator field-scope grants");
  }

  return mergePortfolioFieldScopes(
    ((data as AcceleratorUserFieldScopeGrantRow[] | null) ?? [])
      .map((row) => row.scope ?? null)
      .map((scope) => normalizePortfolioFieldScope(scope)),
  );
}

export async function resolveAcceleratorUserFieldScopes(args: {
  db: SupabaseClient;
  tenantId: string;
  userId: string | null | undefined;
  tenantRole?: TenantRole | null;
  productConfig: Pick<ResolvedAcceleratorTenantProductConfig, "rbac"> | null | undefined;
  includeAllScopes?: boolean;
}) : Promise<PortfolioFieldScope[]> {
  if (args.includeAllScopes) {
    return [...PORTFOLIO_FIELD_SCOPES];
  }

  const [defaultScopes, grantedScopes] = await Promise.all([
    Promise.resolve(resolveDefaultPortfolioFieldScopesForTenantRole({
      tenantRole: args.tenantRole ?? null,
      productConfig: args.productConfig,
    })),
    loadAcceleratorUserFieldScopeGrants({
      db: args.db,
      tenantId: args.tenantId,
      userId: args.userId,
    }),
  ]);

  return mergePortfolioFieldScopes([...defaultScopes, ...grantedScopes]);
}
