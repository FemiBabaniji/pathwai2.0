import type { SupabaseClient, User } from "@supabase/supabase-js";
import {
  ACCELERATOR_CAMPAIGN_WRITE_ROLES,
  ACCELERATOR_READ_ROLES,
} from "@/lib/accelerator/access";
import {
  resolveFounderPortalSurfaceContract,
} from "@/lib/accelerator/productization/founder-surface-contract";
import type { ResolvedAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/schema";
import {
  resolveTenantMembership,
  type TenantRole,
} from "@/lib/tenant/auth";
import type { TenantHostContext } from "@/lib/tenant/resolve";

export type AcceleratorDirectoryAccessResult =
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

function allowsPortalHolderAccess(config: Pick<ResolvedAcceleratorTenantProductConfig, "directoryAccessPolicy">) {
  return config.directoryAccessPolicy === "member_or_portal_holder";
}

function resolveDirectoryPortalRuntimeFamily(
  config: Pick<ResolvedAcceleratorTenantProductConfig, "presetKey" | "widgetSetKey" | "workspaceStructureKey">,
) {
  return resolveFounderPortalSurfaceContract(config).runtimeFamily;
}

export async function resolveAcceleratorDirectoryAccess(args: {
  db: SupabaseClient;
  tenant: TenantHostContext;
  productConfig: Pick<
    ResolvedAcceleratorTenantProductConfig,
    "brandName" | "directoryAccessPolicy" | "presetKey" | "rbac" | "widgetSetKey" | "workspaceStructureKey"
  >;
  user: User | null;
  accessPortalSlug?: string | null;
  token?: string | null;
  invite?: string | null;
  host?: string | null;
}) : Promise<AcceleratorDirectoryAccessResult> {
  const membership = args.user?.id
    ? await resolveTenantMembership(args.user.id, args.tenant)
    : null;

  if (membership && ACCELERATOR_CAMPAIGN_WRITE_ROLES.includes(membership.tenantRole)) {
    return {
      ok: true,
      accessMode: "member",
      tenantRole: membership.tenantRole,
    };
  }

  if (
    allowsPortalHolderAccess(args.productConfig)
    && args.accessPortalSlug
    && (args.token || args.invite)
  ) {
    const { resolveAcceleratorPortalAccessBySlug } = await import("@/lib/portal/accelerator-access");
    const accessResult = await resolveAcceleratorPortalAccessBySlug({
      slug: args.accessPortalSlug,
      token: args.token ?? null,
      inviteToken: args.invite ?? null,
      hostname: args.host ?? null,
      expectedRuntimeFamily: resolveDirectoryPortalRuntimeFamily(args.productConfig),
    });

    if (!accessResult.ok) {
      return {
        ok: false,
        status: accessResult.status,
        error: accessResult.error,
      };
    }

    if (accessResult.engagement.tenant_id !== args.tenant.id) {
      return {
        ok: false,
        status: 403,
        error: "This founder portal does not belong to this directory tenant.",
      };
    }

    return {
      ok: true,
      accessMode: "portal_holder",
      tenantRole: null,
    };
  }

  if (membership && ACCELERATOR_READ_ROLES.includes(membership.tenantRole)) {
    return {
      ok: true,
      accessMode: "member",
      tenantRole: membership.tenantRole,
    };
  }

  if (args.user) {
    return {
      ok: false,
      status: 403,
      error: `You do not have permission to view the ${args.productConfig.brandName} directory.`,
    };
  }

  return {
    ok: false,
    status: 401,
    error: allowsPortalHolderAccess(args.productConfig)
      ? "Sign in as a tenant member or open the directory from a valid founder portal link."
      : "Sign in as a tenant member to view this directory.",
  };
}
