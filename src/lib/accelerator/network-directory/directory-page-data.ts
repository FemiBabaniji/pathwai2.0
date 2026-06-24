import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { notFound } from "next/navigation";
import { projectAcceleratorNetworkDirectoryDataForClient, projectAcceleratorNetworkDirectoryMatchForClient } from "@/lib/accelerator/network-directory/client-payload";
import { buildAcceleratorNetworkDirectoryRuleMatches } from "@/lib/accelerator/network-directory/build-surface-matches";
import { loadAcceleratorNetworkDirectoryContext } from "@/lib/accelerator/network-directory/load";
import { loadCachedAcceleratorNetworkDirectoryProfiles } from "@/lib/accelerator/network-directory/load-cached-profiles";
import { loadGeneratedDirectoryAppPageData } from "@/lib/accelerator/network-directory/generated-app-artifact";
import { buildDefaultDirectoryBrowsePageFromRecords, buildDirectoryResultPage, DEFAULT_DIRECTORY_PAGE_SIZE } from "@/lib/accelerator/network-directory/results";
import type { ResolvedAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/schema";
import type { TenantHostContext } from "@/lib/tenant/resolve";
import type { ParsedAcceleratorDirectoryParams } from "./request-params";

export async function loadAcceleratorDirectoryPageData(args: {
  db: SupabaseClient;
  tenant: TenantHostContext;
  productConfig: ResolvedAcceleratorTenantProductConfig;
  params: ParsedAcceleratorDirectoryParams;
}) {
  const generatedPageData = await loadGeneratedDirectoryAppPageData({
    db: args.db,
    params: args.params,
    productConfig: args.productConfig,
    tenant: args.tenant,
  });
  if (generatedPageData) {
    return generatedPageData;
  }

  const context = await loadAcceleratorNetworkDirectoryContext({
    db: args.db,
    tenantSlug: args.tenant.slug,
    fromSlug: args.params.fromSlug,
    tenant: args.tenant,
    productConfig: args.productConfig,
    profileHydration: "lazy",
  });

  if (!context) {
    notFound();
  }

  const hasInitialDirectoryContext = (args.params.query?.trim().length ?? 0) > 0 || Boolean(context.data.sourceProfile);
  const initialSearchMode = args.params.searchMode ?? "ai";
  const initialScope = args.params.scope ?? (hasInitialDirectoryContext ? "smart" : "all");
  const hydratedProfiles = hasInitialDirectoryContext
    ? await loadCachedAcceleratorNetworkDirectoryProfiles({
        tenantSlug: args.tenant.slug,
        fromSlug: args.params.fromSlug,
        records: context.visibleRecords,
      })
    : [];
  const initialResultPage = hasInitialDirectoryContext
    ? buildDirectoryResultPage({
        matches: buildAcceleratorNetworkDirectoryRuleMatches({
          index: context.index,
          profiles: hydratedProfiles,
          query: args.params.query ?? "",
          sourceProfile: context.data.sourceProfile,
          settings: context.settings,
        }),
        scope: initialScope,
        page: 1,
        pageSize: DEFAULT_DIRECTORY_PAGE_SIZE,
      })
    : buildDefaultDirectoryBrowsePageFromRecords({
        records: context.visibleRecords,
        scope: initialScope,
        page: 1,
        pageSize: DEFAULT_DIRECTORY_PAGE_SIZE,
      });

  return {
    clientData: projectAcceleratorNetworkDirectoryDataForClient(context.data, {
      includeProfiles: false,
    }),
    context,
    deferInitialSmartResults: hasInitialDirectoryContext,
    initialMatches: initialResultPage.matches.map((match) => projectAcceleratorNetworkDirectoryMatchForClient(match)),
    initialResultPage,
    initialScope,
    initialSearchMode,
  };
}
