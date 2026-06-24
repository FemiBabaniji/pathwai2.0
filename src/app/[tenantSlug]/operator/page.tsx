import { notFound } from "next/navigation";
import { GeneratedDirectoryOperatorWorkspace } from "@/components/accelerator/network/GeneratedDirectoryOperatorWorkspace";
import { requireAcceleratorWritePageRole } from "@/lib/accelerator/access";
import { buildDirectoryRootProps } from "@/lib/accelerator/network-directory/build-directory-root-props";
import { loadGeneratedDirectoryAppPageData } from "@/lib/accelerator/network-directory/generated-app-artifact";
import {
  parseAcceleratorDirectoryRequestParams,
  type AcceleratorDirectorySearchParams,
} from "@/lib/accelerator/network-directory/request-params";
import { loadAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-load";
import { getDemoAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export default async function GeneratedDirectoryOperatorPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenantSlug: string }>;
  searchParams: Promise<AcceleratorDirectorySearchParams>;
}) {
  const { tenantSlug } = await params;
  const auth = await requireAcceleratorWritePageRole({
    tenantSlug,
    nextPath: `/${tenantSlug}/operator`,
  });
  const db = getDemoAdminClient();
  if (!db) {
    throw new Error("Database not configured");
  }

  const productConfig = await loadAcceleratorTenantProductConfig({
    db,
    tenantId: auth.tenant.id,
  });
  if (!productConfig) {
    notFound();
  }

  const directoryParams = parseAcceleratorDirectoryRequestParams(await searchParams);
  const pageData = await loadGeneratedDirectoryAppPageData({
    db,
    params: directoryParams,
    productConfig,
    tenant: auth.tenant,
  });
  if (!pageData) {
    notFound();
  }

  const directoryBasePath = `/${auth.tenant.slug}/directory`;
  const operatorBasePath = `/${auth.tenant.slug}/operator`;

  return (
    <GeneratedDirectoryOperatorWorkspace
      directoryHref={directoryBasePath}
      directoryProps={buildDirectoryRootProps({
        accessPortalSlug: null,
        accessToken: null,
        accessiblePortalSlugs: null,
        backToPortalHref: null,
        basePath: operatorBasePath,
        campaignsHref: `/${auth.tenant.slug}/dashboard/campaigns`,
        clientData: pageData.clientData,
        deferInitialSmartResults: pageData.deferInitialSmartResults,
        initialMatches: pageData.initialMatches,
        initialQuery: directoryParams.query ?? "",
        initialScope: pageData.initialScope,
        initialScopeCounts: pageData.initialResultPage.scopeCounts,
        initialSearchMode: pageData.initialSearchMode,
        initialTotalMatches: pageData.initialResultPage.totalMatches,
        initialTotalPages: pageData.initialResultPage.totalPages,
        inviteToken: null,
        lockViewport: true,
        directoryDrilldownVariant: "founder_workspace",
        settingsHref: `/${auth.tenant.slug}/dashboard/settings`,
        showExportAction: true,
        showSurfaceNav: false,
        transport: {
          inferPath: "/api/accelerator/network-directory/infer",
        },
      })}
      generatedAt={pageData.generatedArtifact.generatedAt}
      profiles={pageData.profiles}
      tenantName={productConfig.brandName ?? auth.tenant.name}
      tenantSlug={auth.tenant.slug}
    />
  );
}
