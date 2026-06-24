import { TenantDashboardSuspenseBoundary } from "@/app/[tenantSlug]/dashboard/page-suspense";
import { LegacyTenantRecordsPageContent } from "@/app/[tenantSlug]/dashboard/(accelerator-workspace)/_page-content/founder-bank";
import type { AcceleratorWorkspaceRouteSearchParams } from "@/lib/accelerator/workspace-page";

export default function LegacyTenantRecordsPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenantSlug: string }>;
  searchParams: Promise<AcceleratorWorkspaceRouteSearchParams>;
}) {
  return (
    <TenantDashboardSuspenseBoundary>
      <LegacyTenantRecordsPageContent params={params} searchParams={searchParams} />
    </TenantDashboardSuspenseBoundary>
  );
}
