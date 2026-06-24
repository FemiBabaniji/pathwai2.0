import {
  renderTenantAcceleratorDirectoryRoute,
  type AcceleratorDirectoryRouteSearchParams,
} from "@/lib/accelerator/network-directory/route-entry";

export default async function TenantDirectoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenantSlug: string }>;
  searchParams: Promise<AcceleratorDirectoryRouteSearchParams>;
}) {
  const { tenantSlug } = await params;
  return renderTenantAcceleratorDirectoryRoute({
    renderShell: false,
    tenantSlug,
    searchParams,
  });
}
