import { cache } from "react";
import { isFounderGatedFieldsAuditEnabledForTenant } from "@/lib/accelerator/gated-fields-rollout";
import { loadAcceleratorSidebarCounts } from "@/lib/accelerator/sidebar-counts";
import type { AcceleratorSidebarCountMetric } from "@/lib/accelerator/sidebar-counts";
import {
  ACCELERATOR_WORKSPACE_SHELL_NEXT_CACHE_REVALIDATE_SECONDS,
  type CachedAcceleratorWorkspaceShellSnapshot,
  type AcceleratorWorkspaceShellSnapshot,
} from "@/lib/accelerator/workspace-shell";
import {
  loadAcceleratorWorkspaceContextFromContext,
  loadOptionalAcceleratorWorkspaceContext,
  requireResolvedAcceleratorWorkspaceContext,
  type AcceleratorWorkspaceContext,
} from "@/lib/accelerator/workspace-context";
import { readSessionUserName } from "@/lib/accelerator/workspace-session";
import {
  buildAcceleratorTenantWorkspaceShellCacheTag,
  readThroughNextDataCache,
} from "@/lib/server/next-data-cache";
import type { TenantMembershipContext } from "@/lib/tenant/auth";

const DEFAULT_WORKSPACE_FRAME_COUNT_METRICS = [
  "ask",
  "campaigns",
  "directory",
  "gated",
  "questionnaires",
  "requests",
] satisfies readonly AcceleratorSidebarCountMetric[];

function resolveDefaultWorkspaceFrameCountMetrics(
  workspace: AcceleratorWorkspaceContext,
) {
  const enabledPages = new Set(workspace.productConfig?.enabledPages ?? []);

  return DEFAULT_WORKSPACE_FRAME_COUNT_METRICS.filter((metric) => {
    switch (metric) {
      case "campaigns":
        return workspace.canManageCampaigns && enabledPages.has("campaigns");
      case "questionnaires":
        return workspace.canManageCampaigns && enabledPages.has("questionnaires");
      case "ask":
        return enabledPages.has("ask");
      case "directory":
        return enabledPages.has("directory");
      case "gated":
        return isFounderGatedFieldsAuditEnabledForTenant(workspace.tenant.slug)
          && (workspace.tenantRole === "owner" || workspace.tenantRole === "admin");
      case "requests":
        return enabledPages.has("requests");
      default:
        return true;
    }
  });
}

function buildWorkspaceFramePropsIncludeCountsCacheKey(
  includeCounts?: readonly AcceleratorSidebarCountMetric[],
) {
  return includeCounts ? [...includeCounts].sort().join(",") : "default";
}

async function buildAcceleratorWorkspaceFrameProps(
  workspace: AcceleratorWorkspaceContext,
  options?: {
    includeCounts?: readonly AcceleratorSidebarCountMetric[];
  },
): Promise<AcceleratorWorkspaceShellSnapshot | null> {
  if (workspace.vertical !== "accelerator" || !workspace.productConfig) {
    return null;
  }

  const includeCounts = options?.includeCounts ?? resolveDefaultWorkspaceFrameCountMetrics(workspace);
  const counts = includeCounts.length > 0
    ? await loadAcceleratorSidebarCounts({
        db: workspace.db,
        include: includeCounts,
        productConfig: workspace.productConfig,
        settings: workspace.settings,
        tenantId: workspace.tenant.id,
        tenantName: workspace.tenant.name,
        tenantSlug: workspace.tenant.slug,
      })
    : {};

  return {
    askHref: workspace.workspacePaths.ask,
    campaignsHref: workspace.canManageCampaigns ? workspace.workspacePaths.campaigns : null,
    counts: {
      ask: counts.ask ?? 0,
      campaigns: counts.campaigns ?? 0,
      directory: counts.directory ?? 0,
      gated: counts.gated ?? 0,
      questionnaires: counts.questionnaires ?? 0,
      requests: counts.requests ?? 0,
    },
    directoryHref: workspace.workspacePaths.directory,
    enabledPages: workspace.productConfig.enabledPages,
    solutionsHref: workspace.canManageCampaigns ? workspace.workspacePaths.solutions ?? `${workspace.workspacePaths.dashboard}/solutions` : null,
    questionnairesHref: workspace.canManageCampaigns ? workspace.workspacePaths.questionnaires : null,
    requestsHref: workspace.workspacePaths.requests,
    resultsHref: workspace.workspacePaths.results,
    sessionUserEmail: workspace.sessionUserEmail,
    sessionUserName: workspace.sessionUserName,
    settingsHref: workspace.canManageCampaigns ? workspace.workspacePaths.settings : null,
    tenantName: workspace.tenant.name,
    tenantSlug: workspace.tenant.slug,
    workspaceSubtitle: workspace.uiConfig.workspaceSublabel,
  };
}

export { readSessionUserName };

export const loadAcceleratorWorkspaceFrameProps = cache(async (tenantSlug: string) => {
  const workspace = await requireResolvedAcceleratorWorkspaceContext({
    access: "read",
    nextPath: `/${tenantSlug}/dashboard`,
    tenantSlug,
  });

  return buildAcceleratorWorkspaceFrameProps(workspace);
});

export async function loadAcceleratorWorkspaceFramePropsFromContext(
  context: Pick<TenantMembershipContext, "tenant" | "tenantRole"> & {
    isPlatformAdmin?: boolean;
    user?: Pick<TenantMembershipContext["user"], "email" | "id" | "user_metadata"> | null;
  },
  options?: {
    includeCounts?: readonly AcceleratorSidebarCountMetric[];
  },
) {
  const workspace = await loadAcceleratorWorkspaceContextFromContext({
    isPlatformAdmin: context.isPlatformAdmin,
    tenant: context.tenant,
    tenantRole: context.tenantRole,
    user: context.user,
  });

  return buildAcceleratorWorkspaceFrameProps(workspace, options);
}

export async function loadCachedAcceleratorWorkspaceFramePropsFromContext(
  context: Pick<TenantMembershipContext, "tenant" | "tenantRole"> & {
    isPlatformAdmin?: boolean;
    user?: Pick<TenantMembershipContext["user"], "email" | "id" | "user_metadata"> | null;
  },
  options?: {
    includeCounts?: readonly AcceleratorSidebarCountMetric[];
  },
) {
  const userCacheKey = context.user?.id ?? context.user?.email ?? "anonymous";

  return readThroughNextDataCache({
    keyParts: [
      "accelerator-workspace-shell",
      context.tenant.id,
      context.tenant.slug,
      context.tenantRole,
      context.isPlatformAdmin ? "platform-admin" : "tenant-member",
      userCacheKey,
      buildWorkspaceFramePropsIncludeCountsCacheKey(options?.includeCounts),
    ],
    revalidate: ACCELERATOR_WORKSPACE_SHELL_NEXT_CACHE_REVALIDATE_SECONDS,
    tags: [buildAcceleratorTenantWorkspaceShellCacheTag(context.tenant.id)],
    load: async () => loadAcceleratorWorkspaceFramePropsFromContext(context, options),
  });
}

export const loadOptionalAcceleratorWorkspaceFrameProps = cache(async (
  tenantSlug: string,
  _host: string | null = null,
  options?: {
    includeCounts?: readonly AcceleratorSidebarCountMetric[];
  },
) => {
  void _host;
  const workspace = await loadOptionalAcceleratorWorkspaceContext(tenantSlug);
  if (!workspace) {
    return null;
  }

  return buildAcceleratorWorkspaceFrameProps(workspace, options);
});

export const loadOptionalAcceleratorWorkspaceShellSeed = cache(async (
  tenantSlug: string,
  options?: {
    includeCounts?: readonly AcceleratorSidebarCountMetric[];
  },
): Promise<CachedAcceleratorWorkspaceShellSnapshot | undefined> => {
  const shell = await loadOptionalAcceleratorWorkspaceFrameProps(
    tenantSlug,
    null,
    options,
  );

  if (!shell) {
    return undefined;
  }

  return {
    fetchedAt: Date.now(),
    shell,
  };
});
