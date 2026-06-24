import { notFound } from "next/navigation";
import { loadAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-load";
import { readSessionUserName } from "@/lib/accelerator/workspace-session";
import { isAcceleratorWorkspacePageEnabled } from "@/lib/accelerator/workspace-pages";
import { loadSmartIntakeBankWorkspace } from "@/lib/immigration/smart-intakes/bank-service";
import { requirePortalSmartIntakesPageRole } from "@/lib/portal-system/page-access";
import { buildPortalWorkspacePaths } from "@/lib/portal-system/workspace-routes";
import { createClient } from "@/lib/supabase/server";
import { getTenantCrudDb } from "@/lib/tenant/crud";

export async function loadAcceleratorSmartIntakesWorkspacePageData(args: {
  params: Promise<{ tenantSlug: string }>;
}) {
  const { tenantSlug } = await args.params;
  const context = await requirePortalSmartIntakesPageRole({
    tenantSlug,
    nextPath: `/${tenantSlug}/dashboard/smart-intakes`,
  });
  const db = getTenantCrudDb() ?? await createClient();
  const productConfig = await loadAcceleratorTenantProductConfig({
    db,
    tenantId: context.tenant.id,
  });
  if (!productConfig || !isAcceleratorWorkspacePageEnabled(productConfig.enabledPages, "smartIntakes")) {
    notFound();
  }

  return {
    bankPromise: loadSmartIntakeBankWorkspace({
      db,
      tenantId: context.tenant.id,
    }),
    context,
    productConfig,
    sessionUserName: readSessionUserName(context),
    workspacePaths: buildPortalWorkspacePaths(context.tenant.slug),
  };
}

export type AcceleratorSmartIntakesWorkspacePageData = Awaited<ReturnType<typeof loadAcceleratorSmartIntakesWorkspacePageData>>;
