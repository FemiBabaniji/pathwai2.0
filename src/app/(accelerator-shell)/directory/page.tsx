import {
  renderHostAcceleratorDirectoryRoute,
  type AcceleratorDirectoryRouteSearchParams,
} from "@/lib/accelerator/network-directory/route-entry";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { buildAcceleratorWorkspacePaths } from "@/lib/accelerator/workspace-routes";
import { loadOptionalTenantSlugPageSnapshot } from "@/lib/tenant/auth";
import { resolveTenantFromHeaderStores } from "@/lib/tenant/resolve";

export const dynamic = "force-dynamic";

export default async function DirectoryPage({
  searchParams,
}: {
  searchParams: Promise<AcceleratorDirectoryRouteSearchParams>;
}) {
  const [headerStore, cookieStore, resolvedSearchParams] = await Promise.all([
    headers(),
    cookies(),
    searchParams,
  ]);
  const tenant = await resolveTenantFromHeaderStores(headerStore, cookieStore);
  const tenantSnapshot = tenant
    ? await loadOptionalTenantSlugPageSnapshot(tenant.slug)
    : null;

  if (tenant && tenantSnapshot?.user && tenantSnapshot.membership) {
    const search = new URLSearchParams();
    for (const [key, rawValue] of Object.entries(resolvedSearchParams)) {
      if (Array.isArray(rawValue)) {
        for (const value of rawValue) {
          if (value) {
            search.append(key, value);
          }
        }
        continue;
      }

      if (rawValue) {
        search.set(key, rawValue);
      }
    }

    const canonicalDirectoryPath = buildAcceleratorWorkspacePaths(tenant.slug).directory;
    redirect(search.size > 0 ? `${canonicalDirectoryPath}?${search.toString()}` : canonicalDirectoryPath);
  }

  return renderHostAcceleratorDirectoryRoute({
    renderShell: false,
    searchParams: resolvedSearchParams,
  });
}
