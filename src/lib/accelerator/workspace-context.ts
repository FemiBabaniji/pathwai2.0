import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { notFound } from "next/navigation";
import { cache } from "react";
import {
  ACCELERATOR_CAMPAIGN_WRITE_ROLES,
} from "@/lib/accelerator/access";
import { loadAcceleratorAdminSettingsForTenant } from "@/lib/accelerator/admin-settings";
import { resolveAcceleratorTenantAiHighlightColor } from "@/lib/accelerator/ai-highlight";
import { loadAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-load";
import type { AcceleratorWorkspacePaths } from "@/lib/accelerator/workspace-routes";
import { buildAcceleratorWorkspacePaths } from "@/lib/accelerator/workspace-routes";
import type { AcceleratorTenantWorkspaceUiConfig } from "@/lib/accelerator/workspace-ui";
import { buildAcceleratorTenantWorkspaceUiConfig } from "@/lib/accelerator/workspace-ui";
import { createClient } from "@/lib/supabase/server";
import {
  loadOptionalTenantSlugPageSnapshot,
  type TenantMembershipContext,
} from "@/lib/tenant/auth";
import { getTenantCrudDb } from "@/lib/tenant/crud";
import { loadTenantVertical } from "@/lib/tenant/load-tenant-vertical";
import { readSessionUserName } from "@/lib/accelerator/workspace-session";
import {
  buildAcceleratorWorkspaceShell,
  hasAcceleratorWorkspaceAccess,
  requireAcceleratorWorkspaceIdentity,
  type AcceleratorWorkspaceShell,
} from "./workspace-context-helpers";

export type AcceleratorWorkspaceAccess =
  | "read"
  | "campaign"
  | "questionnaire"
  | "requests"
  | "results";

type WorkspaceIdentityContext = Pick<TenantMembershipContext, "tenant" | "tenantRole"> & {
  isPlatformAdmin?: boolean;
  user?: Pick<TenantMembershipContext["user"], "email" | "user_metadata"> | null;
};

type AcceleratorWorkspaceVertical = Awaited<ReturnType<typeof loadTenantVertical>>;
type AcceleratorWorkspaceProductConfig = Awaited<ReturnType<typeof loadAcceleratorTenantProductConfig>>;
type AcceleratorWorkspaceSettings = Awaited<ReturnType<typeof loadAcceleratorAdminSettingsForTenant>>;

export type AcceleratorWorkspaceContext = {
  aiHighlightColor: ReturnType<typeof resolveAcceleratorTenantAiHighlightColor>;
  canManageCampaigns: boolean;
  db: SupabaseClient;
  isPlatformAdmin: boolean;
  productConfig: AcceleratorWorkspaceProductConfig;
  settings: AcceleratorWorkspaceSettings;
  sessionUserEmail: string | null;
  sessionUserName: string | null;
  shell: AcceleratorWorkspaceShell;
  tenant: TenantMembershipContext["tenant"];
  tenantRole: TenantMembershipContext["tenantRole"];
  uiConfig: AcceleratorTenantWorkspaceUiConfig;
  user: WorkspaceIdentityContext["user"] | null;
  vertical: AcceleratorWorkspaceVertical;
  workspacePaths: AcceleratorWorkspacePaths;
};

export type AcceleratorWorkspacePresentationContext = AcceleratorWorkspaceContext;
export type OptionalAcceleratorWorkspaceContext = Awaited<ReturnType<typeof loadOptionalAcceleratorWorkspaceContext>>;
export type AcceleratorWorkspaceSeed = OptionalAcceleratorWorkspaceContext | Promise<OptionalAcceleratorWorkspaceContext>;
export type AcceleratorWorkspacePageProps = {
  acceleratorWorkspace?: AcceleratorWorkspaceSeed;
};

const loadAcceleratorWorkspaceSharedData = cache(async (
  tenantId: string,
  tenantName: string,
  tenantSlug: string,
) => {
  const db = getTenantCrudDb() ?? await createClient();
  const [vertical, productConfig, settings] = await Promise.all([
    loadTenantVertical(db, tenantId),
    loadAcceleratorTenantProductConfig({
      db,
      tenantId,
    }),
    loadAcceleratorAdminSettingsForTenant({
      db,
      tenantId,
      tenantName,
    }),
  ]);

  return {
    aiHighlightColor: resolveAcceleratorTenantAiHighlightColor({
      configuredColor: settings.branding.aiHighlightColor,
      defaultColor: productConfig?.defaultAiHighlightColor ?? null,
    }),
    db,
    productConfig,
    settings,
    uiConfig: buildAcceleratorTenantWorkspaceUiConfig({
      productConfig,
      tenantName,
      tenantSlug,
    }),
    vertical,
    workspacePaths: buildAcceleratorWorkspacePaths(tenantSlug),
  };
});

export async function loadAcceleratorWorkspaceContextFromContext(
  context: WorkspaceIdentityContext,
): Promise<AcceleratorWorkspaceContext> {
  const shared = await loadAcceleratorWorkspaceSharedData(
    context.tenant.id,
    context.tenant.name,
    context.tenant.slug,
  );
  const canManageCampaigns = ACCELERATOR_CAMPAIGN_WRITE_ROLES.includes(context.tenantRole);
  const sessionUserEmail = context.user?.email ?? null;
  const sessionUserName = readSessionUserName(context);

  return {
    ...shared,
    canManageCampaigns,
    isPlatformAdmin: context.isPlatformAdmin ?? false,
    sessionUserEmail,
    sessionUserName,
    shell: buildAcceleratorWorkspaceShell({
      canManageCampaigns,
      productConfig: shared.productConfig,
      sessionUserEmail,
      sessionUserName,
      tenant: context.tenant,
      workspacePaths: shared.workspacePaths,
    }),
    tenant: context.tenant,
    tenantRole: context.tenantRole,
    user: context.user ?? null,
  };
}

export const loadOptionalAcceleratorWorkspaceContext = cache(async (
  tenantSlug: string,
) => {
  const snapshot = await loadOptionalTenantSlugPageSnapshot(tenantSlug);
  if (!snapshot?.user || !snapshot.membership) {
    return null;
  }

  const workspace = await loadAcceleratorWorkspaceContextFromContext({
    isPlatformAdmin: snapshot.membership.isPlatformAdmin,
    tenant: snapshot.tenant,
    tenantRole: snapshot.membership.tenantRole,
    user: snapshot.user,
  });

  return workspace.vertical === "accelerator" ? workspace : null;
});

export function preloadOptionalAcceleratorWorkspaceContext(tenantSlug: string) {
  // Route components await the same cached promise and surface any access failures.
  void loadOptionalAcceleratorWorkspaceContext(tenantSlug).catch(() => {});
}

export async function requireAcceleratorWorkspaceContext(args: {
  access: AcceleratorWorkspaceAccess;
  nextPath: string;
  tenantSlug: string;
}) {
  const context = await requireAcceleratorWorkspaceIdentity(args);
  return loadAcceleratorWorkspaceContextFromContext(context);
}

export async function requireResolvedAcceleratorWorkspaceContext(args: {
  access: AcceleratorWorkspaceAccess;
  nextPath: string;
  tenantSlug: string;
}) {
  const workspace = await requireAcceleratorWorkspaceContext(args);
  if (workspace.vertical !== "accelerator") {
    notFound();
  }

  return workspace;
}

export async function requireSeededAcceleratorWorkspaceContext(args: {
  access: AcceleratorWorkspaceAccess;
  acceleratorWorkspace?: AcceleratorWorkspaceSeed;
  tenantSlug: string;
}) {
  const seededWorkspace = await args.acceleratorWorkspace;

  if (!seededWorkspace || seededWorkspace.tenant.slug !== args.tenantSlug) {
    notFound();
  }

  if (!hasAcceleratorWorkspaceAccess(args.access, seededWorkspace.tenantRole)) {
    notFound();
  }

  return seededWorkspace;
}

export async function requirePageAcceleratorWorkspaceContext(args: {
  access: AcceleratorWorkspaceAccess;
  acceleratorWorkspace?: AcceleratorWorkspaceSeed;
  nextPath: string;
  tenantSlug: string;
}) {
  const seededWorkspace = await args.acceleratorWorkspace;

  if (seededWorkspace?.tenant.slug === args.tenantSlug) {
    return requireSeededAcceleratorWorkspaceContext({
      access: args.access,
      acceleratorWorkspace: seededWorkspace,
      tenantSlug: args.tenantSlug,
    });
  }

  return requireResolvedAcceleratorWorkspaceContext({
    access: args.access,
    nextPath: args.nextPath,
    tenantSlug: args.tenantSlug,
  });
}

export async function requireCurrentTenantAcceleratorWorkspaceContext(args: {
  access: AcceleratorWorkspaceAccess;
  nextPath: string;
  tenantSlug: string;
}) {
  return requirePageAcceleratorWorkspaceContext({
    ...args,
    acceleratorWorkspace: loadOptionalAcceleratorWorkspaceContext(args.tenantSlug),
  });
}

export async function loadAcceleratorWorkspacePresentationContext(
  workspace: AcceleratorWorkspaceContext,
): Promise<AcceleratorWorkspacePresentationContext> {
  return workspace;
}
