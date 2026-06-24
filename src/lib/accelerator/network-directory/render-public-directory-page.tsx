import "server-only";
import type { User } from "@supabase/supabase-js";
import { notFound, redirect } from "next/navigation";
import { PublicDirectoryRoot } from "@/components/accelerator/network/PublicDirectoryRoot";
import { resolveAcceleratorDirectoryAccess } from "@/lib/accelerator/directory-access";
import { buildAcceleratorDirectoryHref } from "@/lib/accelerator/productization/selectors";
import { resolveFounderPortalSurfaceContract } from "@/lib/accelerator/productization/founder-surface-contract";
import type { ResolvedAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/schema";
import { loadServerUserContext } from "@/lib/auth/server-user";
import { buildPortalPagePath } from "@/lib/portal/runtime-family";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import type { TenantHostContext } from "@/lib/tenant/resolve";
import { buildDirectoryRootProps } from "./build-directory-root-props";
import { loadAcceleratorDirectoryPageData } from "./directory-page-data";
import {
  parseAcceleratorDirectoryRequestParams,
  type AcceleratorDirectorySearchParams,
} from "./request-params";

export async function renderPublicAcceleratorDirectoryPage(args: {
  tenant: TenantHostContext;
  productConfig: ResolvedAcceleratorTenantProductConfig;
  searchParams: Promise<AcceleratorDirectorySearchParams> | AcceleratorDirectorySearchParams;
  basePath: string;
  requestHost?: string | null;
  prefetchedUser?: User | null;
}) {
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

  const user = args.prefetchedUser !== undefined
    ? args.prefetchedUser
    : (await loadServerUserContext(args.requestHost ?? null)).user ?? null;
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

  if (access.accessMode !== "portal_holder" || !params.accessPortalSlug) {
    notFound();
  }

  const pageData = await loadAcceleratorDirectoryPageData({
    db,
    tenant: args.tenant,
    productConfig: args.productConfig,
    params,
  });
  const directoryDrilldownVariant = "generatedArtifact" in pageData
    ? "founder_workspace"
    : "profile_drawer";
  const founderPortalHref = buildPortalPagePath({
    runtimeFamily: resolveFounderPortalSurfaceContract(args.productConfig).runtimeFamily,
    slug: params.accessPortalSlug,
    token: params.token,
    invite: params.invite,
  });

  return (
    <PublicDirectoryRoot
      {...buildDirectoryRootProps({
        accessPortalSlug: params.accessPortalSlug,
        accessToken: params.token,
        accessiblePortalSlugs: [params.accessPortalSlug],
        backToPortalHref: founderPortalHref,
        basePath: args.basePath,
        campaignsHref: null,
        clientData: pageData.clientData,
        deferInitialSmartResults: pageData.deferInitialSmartResults,
        initialMatches: pageData.initialMatches,
        initialQuery: params.query ?? "",
        initialScope: pageData.initialScope,
        initialScopeCounts: pageData.initialResultPage.scopeCounts,
        initialSearchMode: pageData.initialSearchMode,
        initialTotalMatches: pageData.initialResultPage.totalMatches,
        initialTotalPages: pageData.initialResultPage.totalPages,
        inviteToken: params.invite,
        lockViewport: false,
        directoryDrilldownVariant,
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
