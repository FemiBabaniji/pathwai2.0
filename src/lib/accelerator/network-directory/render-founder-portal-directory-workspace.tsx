import "server-only";

import { WorkspaceDirectoryRoot } from "@/components/accelerator/network/WorkspaceDirectoryRoot";
import { buildTenantPortalPath } from "@/lib/accelerator/portal-routes";
import { resolveFounderPortalSurfaceContract } from "@/lib/accelerator/productization/founder-surface-contract";
import type { ResolvedAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/schema";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import type { TenantHostContext } from "@/lib/tenant/resolve";
import { buildDirectoryRootProps } from "./build-directory-root-props";
import { loadAcceleratorDirectoryPageData } from "./directory-page-data";
import type { ParsedAcceleratorDirectoryParams } from "./request-params";

export async function renderFounderPortalAcceleratorDirectoryWorkspace(args: {
  tenant: TenantHostContext;
  productConfig: ResolvedAcceleratorTenantProductConfig;
  params: ParsedAcceleratorDirectoryParams;
  basePath: string;
}) {
  const db = getDemoAdminClient();
  if (!db) {
    throw new Error("Database not configured");
  }

  const pageData = await loadAcceleratorDirectoryPageData({
    db,
    tenant: args.tenant,
    productConfig: args.productConfig,
    params: args.params,
  });
  const originPortalSlug = args.params.fromSlug ?? args.params.accessPortalSlug;
  const backToPortalHref = originPortalSlug
    ? buildTenantPortalPath({
        runtimeFamily: resolveFounderPortalSurfaceContract(args.productConfig).runtimeFamily,
        slug: originPortalSlug,
        token: originPortalSlug === args.params.accessPortalSlug ? args.params.token : null,
        invite: originPortalSlug === args.params.accessPortalSlug ? args.params.invite : null,
      })
    : null;

  return (
    <WorkspaceDirectoryRoot
      {...buildDirectoryRootProps({
        accessPortalSlug: args.params.accessPortalSlug,
        accessToken: args.params.token,
        accessiblePortalSlugs: null,
        allowCrossPortalNavigation: true,
        backToPortalHref,
        basePath: args.basePath,
        campaignsHref: null,
        clientData: pageData.clientData,
        deferInitialSmartResults: pageData.deferInitialSmartResults,
        initialMatches: pageData.initialMatches,
        initialQuery: args.params.query ?? "",
        initialScope: pageData.initialScope,
        initialScopeCounts: pageData.initialResultPage.scopeCounts,
        initialSearchMode: pageData.initialSearchMode,
        initialTotalMatches: pageData.initialResultPage.totalMatches,
        initialTotalPages: pageData.initialResultPage.totalPages,
        inviteToken: args.params.invite,
        lockViewport: false,
        settingsHref: null,
        showExportAction: false,
        showSurfaceNav: true,
        transport: {
          inferPath: "/api/accelerator/network-directory/infer",
        },
      })}
    />
  );
}
