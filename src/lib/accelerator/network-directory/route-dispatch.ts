import "server-only";
import type { User } from "@supabase/supabase-js";
import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import { loadAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-load";
import type { ResolvedAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/schema";
import { resolveBfnDemoAdminPageContext } from "@/lib/accelerator/bfn/demo-admin-access";
import { loadServerUserContext } from "@/lib/auth/server-user";
import { loadTenantVertical } from "@/lib/tenant/load-tenant-vertical";
import type { TenantRole } from "@/lib/tenant/auth";
import { resolveTenantMembership } from "@/lib/tenant/auth";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import { isAcceleratorWorkspacePageEnabled } from "@/lib/accelerator/workspace-pages";
import { resolveTenantBySlug, resolveTenantFromHeaderStores } from "@/lib/tenant/resolve";
import type { TenantHostContext } from "@/lib/tenant/resolve";
import {
  readSearchValue,
  type AcceleratorDirectoryRouteSearchParams,
} from "./route-dispatch-shared";

export type { AcceleratorDirectoryRouteSearchParams } from "./route-dispatch-shared";

const DIRECTORY_MEMBER_ROLES: TenantRole[] = ["owner", "admin", "editor", "viewer"];

async function loadAcceleratorDirectoryRouteContext(args: {
  allowHostTenant: boolean;
  searchParams: AcceleratorDirectoryRouteSearchParams;
  tenantSlug?: string | null;
}) {
  const explicitTenantSlug = args.tenantSlug?.trim().toLowerCase()
    ?? readSearchValue(args.searchParams.tenant)?.trim().toLowerCase()
    ?? null;
  const headerStore = await headers();
  const cookieStore = args.allowHostTenant && !explicitTenantSlug
    ? await cookies()
    : null;
  const tenant = explicitTenantSlug
    ? await resolveTenantBySlug(explicitTenantSlug)
    : headerStore && cookieStore
      ? await resolveTenantFromHeaderStores(headerStore, cookieStore)
      : null;
  const db = getDemoAdminClient();

  if (!tenant || !db) {
    notFound();
  }

  const [vertical, productConfig] = await Promise.all([
    loadTenantVertical(db, tenant.id),
    loadAcceleratorTenantProductConfig({
      db,
      tenantId: tenant.id,
    }),
  ]);

  if (
    vertical !== "accelerator"
    || !productConfig
    || !isAcceleratorWorkspacePageEnabled(productConfig.enabledPages, "directory")
  ) {
    notFound();
  }

  return {
    explicitTenantSlug,
    productConfig,
    requestHost: headerStore.get("x-forwarded-host") ?? headerStore.get("host"),
    tenant,
  } satisfies {
    explicitTenantSlug: string | null;
    productConfig: ResolvedAcceleratorTenantProductConfig;
    requestHost: string | null;
    tenant: TenantHostContext;
  };
}

async function loadAcceleratorDirectoryDispatchAuth(args: {
  productConfig: ResolvedAcceleratorTenantProductConfig;
  requestHost: string | null;
  tenant: TenantHostContext;
}) {
  const demoContext = await resolveBfnDemoAdminPageContext({
    allowedRoles: DIRECTORY_MEMBER_ROLES,
    tenant: args.tenant,
  });
  if (demoContext) {
    return {
      memberAuth: {
        tenantRole: demoContext.tenantRole,
        user: demoContext.user,
      },
      user: demoContext.user,
    } satisfies {
      memberAuth: { tenantRole: TenantRole; user: User } | null;
      user: User | null;
    };
  }

  if (args.productConfig.directoryAccessPolicy !== "member_or_portal_holder") {
    return {
      memberAuth: null,
      user: null,
    } satisfies {
      memberAuth: { tenantRole: TenantRole; user: User } | null;
      user: User | null;
    };
  }

  const { user } = await loadServerUserContext(args.requestHost);
  if (!user) {
    return {
      memberAuth: null,
      user: null,
    } satisfies {
      memberAuth: { tenantRole: TenantRole; user: User } | null;
      user: User | null;
    };
  }

  const membership = await resolveTenantMembership(user.id, args.tenant);

  return {
    memberAuth: membership
      ? {
          tenantRole: membership.tenantRole,
          user,
        }
      : null,
    user,
  } satisfies {
    memberAuth: { tenantRole: TenantRole; user: User } | null;
    user: User | null;
  };
}

async function renderAcceleratorDirectoryRoute(args: {
  tenant: TenantHostContext;
  productConfig: ResolvedAcceleratorTenantProductConfig;
  searchParams: AcceleratorDirectoryRouteSearchParams;
  basePath: string;
  renderShell?: boolean;
  requestHost: string | null;
}) {
  const dispatchAuth = await loadAcceleratorDirectoryDispatchAuth({
    productConfig: args.productConfig,
    requestHost: args.requestHost,
    tenant: args.tenant,
  });

  if (dispatchAuth.memberAuth || args.productConfig.directoryAccessPolicy === "tenant_members_only") {
    const { renderWorkspaceAcceleratorDirectoryPage } = await import("./render-workspace-directory-page");
    return renderWorkspaceAcceleratorDirectoryPage({
      tenant: args.tenant,
      productConfig: args.productConfig,
      searchParams: args.searchParams,
      basePath: args.basePath,
      renderShell: args.renderShell,
      requestHost: args.requestHost,
      prefetchedMemberAuth: dispatchAuth.memberAuth,
    });
  }

  const { renderPublicAcceleratorDirectoryPage } = await import("./render-public-directory-page");
  return renderPublicAcceleratorDirectoryPage({
    tenant: args.tenant,
    productConfig: args.productConfig,
    searchParams: args.searchParams,
    basePath: args.basePath,
    requestHost: args.requestHost,
    prefetchedUser: dispatchAuth.user,
  });
}

export async function renderTenantAcceleratorDirectoryRoute(args: {
  tenantSlug: string;
  searchParams: Promise<AcceleratorDirectoryRouteSearchParams> | AcceleratorDirectoryRouteSearchParams;
  renderShell?: boolean;
}) {
  const resolvedSearchParams = await args.searchParams;
  const { tenant, productConfig, requestHost } = await loadAcceleratorDirectoryRouteContext({
    allowHostTenant: false,
    searchParams: resolvedSearchParams,
    tenantSlug: args.tenantSlug,
  });

  return renderAcceleratorDirectoryRoute({
    tenant,
    productConfig,
    searchParams: resolvedSearchParams,
    basePath: `/${tenant.slug}/directory`,
    renderShell: args.renderShell,
    requestHost,
  });
}

export async function renderHostAcceleratorDirectoryRoute(args: {
  searchParams: Promise<AcceleratorDirectoryRouteSearchParams> | AcceleratorDirectoryRouteSearchParams;
  renderShell?: boolean;
}) {
  const resolvedSearchParams = await args.searchParams;
  const { explicitTenantSlug, tenant, productConfig, requestHost } = await loadAcceleratorDirectoryRouteContext({
    allowHostTenant: true,
    searchParams: resolvedSearchParams,
  });

  if (!explicitTenantSlug && productConfig.publicRouteStyle !== "default_host") {
    notFound();
  }

  const basePath = explicitTenantSlug
    ? `/directory?tenant=${encodeURIComponent(tenant.slug)}`
    : productConfig.paths.directory;

  return renderAcceleratorDirectoryRoute({
    tenant,
    productConfig,
    searchParams: resolvedSearchParams,
    basePath,
    renderShell: args.renderShell,
    requestHost,
  });
}
