import { notFound, redirect } from "next/navigation";
import {
  buildAcceleratorWorkspacePageHrefMap,
  isAcceleratorWorkspacePageEnabled,
  resolveFirstEnabledAcceleratorWorkspacePageHref,
} from "@/lib/accelerator/workspace-pages";
import {
  requireCurrentTenantAcceleratorWorkspaceContext,
} from "@/lib/accelerator/workspace-context";
import type { AcceleratorWorkspaceRouteSearchParams } from "@/lib/accelerator/workspace-page";
import { buildWorkspaceSearchParams } from "./search-params";

export async function redirectLegacyFounderBankRecordsPage(args: {
  params: Promise<{ tenantSlug: string }>;
  searchParams: Promise<AcceleratorWorkspaceRouteSearchParams>;
}): Promise<never> {
  const [{ tenantSlug }, query] = await Promise.all([args.params, args.searchParams]);
  const workspace = await requireCurrentTenantAcceleratorWorkspaceContext({
    access: "read",
    nextPath: `/${tenantSlug}/dashboard/records`,
    tenantSlug,
  });
  const productConfig = workspace.productConfig;
  if (!productConfig) {
    notFound();
  }

  const hrefByPageKey = buildAcceleratorWorkspacePageHrefMap(workspace.workspacePaths);
  const redirectHref = isAcceleratorWorkspacePageEnabled(productConfig.enabledPages, "records")
    ? workspace.workspacePaths.records
    : resolveFirstEnabledAcceleratorWorkspacePageHref({
        enabledPages: productConfig.enabledPages,
        hrefByPageKey,
      });

  if (!redirectHref) {
    notFound();
  }

  const search = buildWorkspaceSearchParams(query);
  redirect(search.size > 0 ? `${redirectHref}?${search.toString()}` : redirectHref);
}
