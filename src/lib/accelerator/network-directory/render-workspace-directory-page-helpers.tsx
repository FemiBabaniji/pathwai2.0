import type { User } from "@supabase/supabase-js";
import { ACCELERATOR_CAMPAIGN_WRITE_ROLES } from "@/lib/accelerator/access";
import type { ResolvedAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/schema";
import type { TenantRole } from "@/lib/tenant/auth";
import type { TenantHostContext } from "@/lib/tenant/resolve";
import type { AcceleratorDirectorySearchParams } from "./request-params";

export function canManageCampaigns(tenantRole: TenantRole | null) {
  return tenantRole !== null && ACCELERATOR_CAMPAIGN_WRITE_ROLES.includes(tenantRole);
}

export type RenderWorkspaceAcceleratorDirectoryPageArgs = {
  tenant: TenantHostContext;
  productConfig: ResolvedAcceleratorTenantProductConfig;
  searchParams: Promise<AcceleratorDirectorySearchParams> | AcceleratorDirectorySearchParams;
  basePath: string;
  renderShell?: boolean;
  requestHost?: string | null;
  prefetchedMemberAuth?: {
    tenantRole: TenantRole;
    user: User;
  } | null;
};
