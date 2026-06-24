import "server-only";
import { notFound, redirect } from "next/navigation";
import { WorkspaceDirectoryRoot } from "@/components/accelerator/network/WorkspaceDirectoryRoot";
import { AcceleratorSidebarSavedSearchesSection } from "@/components/dashboard/accelerator/sidebar/AcceleratorSidebarSavedSearchesSection";
import { AcceleratorSidebarSessionFooter } from "@/components/dashboard/accelerator/sidebar/AcceleratorSidebarSessionFooter";
import { AcceleratorWorkspaceShell } from "@/components/dashboard/accelerator/sidebar/AcceleratorWorkspaceShell";
import { resolveAcceleratorDirectoryAccess } from "@/lib/accelerator/directory-access";
import { resolveFounderPortalSurfaceContract } from "@/lib/accelerator/productization/founder-surface-contract";
import { buildAcceleratorDirectoryHref } from "@/lib/accelerator/productization/selectors";
import { loadServerUserContext } from "@/lib/auth/server-user";
import { buildPortalPagePath } from "@/lib/portal/runtime-family";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import { readSessionUserName } from "../workspace-frame-props";
import { resolveEnabledAcceleratorWorkspacePageHref } from "../workspace-pages";
import { buildAcceleratorWorkspacePaths } from "../workspace-routes";
import { buildAcceleratorWorkspaceSubtitle } from "../workspace-subtitle";
import { buildDirectoryRootProps } from "./build-directory-root-props";
import { loadAcceleratorDirectoryPageData } from "./directory-page-data";
import {
  parseAcceleratorDirectoryRequestParams,
} from "./request-params";
import {
  canManageCampaigns,
  type RenderWorkspaceAcceleratorDirectoryPageArgs,
} from "./render-workspace-directory-page-helpers";

export async function renderWorkspaceAcceleratorDirectoryPage(
  args: RenderWorkspaceAcceleratorDirectoryPageArgs,
) {
  const resolvedSearchParams = await args.searchParams;
  const params = parseAcceleratorDirectoryRequestParams(resolvedSearchParams);
  const nextPath = buildAcceleratorDirectoryHref({
    directoryBasePath: args.basePath,
    accessPortalSlug: params.accessPortalSlug,
    fromSlug: params.fromSlug,
    token: params.token,
    invite: params.invite,
    query: params.query,
    scope: params.scope,
    searchMode: params.searchMode,
  });

  const db = getDemoAdminClient();
  if (!db) {
    throw new Error("Database not configured");
  }

  let user = args.prefetchedMemberAuth?.user ?? null;
  let tenantRole = args.prefetchedMemberAuth?.tenantRole ?? null;

  if (!user || !tenantRole) {
    const serverUserContext = await loadServerUserContext(args.requestHost ?? null);
    user = serverUserContext.user ?? null;

    const access = await resolveAcceleratorDirectoryAccess({
      db,
      tenant: args.tenant,
      productConfig: args.productConfig,
      user,
      accessPortalSlug: params.accessPortalSlug,
      token: params.token,
      invite: params.invite,
      host: args.requestHost ?? null,
    });

    if (!access.ok) {
      if (access.status === 401) {
        redirect(`/auth/login?next=${encodeURIComponent(nextPath)}`);
      }
      notFound();
    }

    if (access.accessMode !== "member" || !access.tenantRole || !user) {
      notFound();
    }

    tenantRole = access.tenantRole;
  }

  const operatorCanManageCampaigns = canManageCampaigns(tenantRole);
  const bfnAccess = !operatorCanManageCampaigns && user
    ? await (async () => {
        const { resolveBfnAccessContext } = await import("@/lib/accelerator/bfn/rbac");
        return resolveBfnAccessContext({
          db,
          tenant: args.tenant,
          productConfig: args.productConfig,
          user,
        });
      })()
    : null;
  const useDashboardShell = args.productConfig.directoryAccessPolicy === "tenant_members_only"
    ? true
    : operatorCanManageCampaigns;
  const renderWorkspaceShell = useDashboardShell && args.renderShell !== false;
  const workspacePaths = buildAcceleratorWorkspacePaths(args.tenant.slug);
  const campaignsHref = operatorCanManageCampaigns
    ? resolveEnabledAcceleratorWorkspacePageHref({
        enabledPages: args.productConfig.enabledPages,
        pageKey: "campaigns",
        href: workspacePaths.campaigns,
      })
    : null;
  const questionnairesHref = operatorCanManageCampaigns
    ? resolveEnabledAcceleratorWorkspacePageHref({
        enabledPages: args.productConfig.enabledPages,
        pageKey: "questionnaires",
        href: workspacePaths.questionnaires,
      })
    : null;
  const settingsHref = operatorCanManageCampaigns
    ? resolveEnabledAcceleratorWorkspacePageHref({
        enabledPages: args.productConfig.enabledPages,
        pageKey: "settings",
        href: workspacePaths.settings,
      })
    : null;
  const accessiblePortalSlugs = operatorCanManageCampaigns
    ? null
    : (bfnAccess?.capabilities.accessiblePortalSlugs.length ?? 0) > 0
      ? bfnAccess?.capabilities.accessiblePortalSlugs ?? []
      : tenantRole === "viewer"
        ? []
        : null;
  const primaryAccessiblePortalSlug = operatorCanManageCampaigns
    ? null
    : bfnAccess?.capabilities.primaryPortalSlug ?? null;
  const founderPortalHref = primaryAccessiblePortalSlug
    ? buildPortalPagePath({
        runtimeFamily: resolveFounderPortalSurfaceContract(args.productConfig).runtimeFamily,
        slug: primaryAccessiblePortalSlug,
      })
    : null;
  const pageData = await loadAcceleratorDirectoryPageData({
    db,
    tenant: args.tenant,
    productConfig: args.productConfig,
    params,
  });
  const directoryDrilldownVariant = "generatedArtifact" in pageData
    ? "founder_workspace"
    : "profile_drawer";
  const operatorHref = "generatedArtifact" in pageData && operatorCanManageCampaigns
    ? pageData.generatedArtifact.operatorRoutePath
    : null;

  const directoryContent = (
    <WorkspaceDirectoryRoot
      {...buildDirectoryRootProps({
        accessPortalSlug: null,
        accessToken: null,
        accessiblePortalSlugs,
        backToPortalHref: founderPortalHref,
        basePath: args.basePath,
        campaignsHref,
        clientData: pageData.clientData,
        deferInitialSmartResults: pageData.deferInitialSmartResults,
        initialMatches: pageData.initialMatches,
        initialQuery: params.query ?? "",
        initialScope: pageData.initialScope,
        initialScopeCounts: pageData.initialResultPage.scopeCounts,
        initialSearchMode: pageData.initialSearchMode,
        initialTotalMatches: pageData.initialResultPage.totalMatches,
        initialTotalPages: pageData.initialResultPage.totalPages,
        inviteToken: null,
        lockViewport: useDashboardShell,
        directoryDrilldownVariant,
        operatorHref,
        settingsHref,
        showExportAction: useDashboardShell,
        showSurfaceNav: !useDashboardShell,
        transport: {
          inferPath: "/api/accelerator/network-directory/infer",
        },
      })}
    />
  );

  if (!useDashboardShell || !renderWorkspaceShell) {
    return directoryContent;
  }

  return (
    <AcceleratorWorkspaceShell
      campaignsHref={campaignsHref}
      questionnairesHref={questionnairesHref}
      counts={{
        directory: pageData.clientData.stats.totalProfiles,
      }}
      directoryHref={workspacePaths.directory}
      enabledPages={args.productConfig.enabledPages}
      lockViewport
      mobileTitle="Directory"
      sidebarFooter={(
        <AcceleratorSidebarSessionFooter
          sessionUserEmail={user?.email ?? null}
          sessionUserName={readSessionUserName({ user })}
        />
      )}
      sidebarSections={(
        <AcceleratorSidebarSavedSearchesSection tenantSlug={args.tenant.slug} />
      )}
      settingsHref={settingsHref}
      showMobileNavTriggerBar={false}
      tenantName={args.tenant.name}
      tenantSlug={args.tenant.slug}
      workspaceSubtitle={buildAcceleratorWorkspaceSubtitle({
        tenantSlug: args.tenant.slug,
        terminologyProfileKey: args.productConfig.terminologyProfileKey ?? null,
      })}
    >
      {directoryContent}
    </AcceleratorWorkspaceShell>
  );
}
