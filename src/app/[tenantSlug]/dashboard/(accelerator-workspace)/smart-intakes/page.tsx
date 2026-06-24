import { TenantDashboardSuspenseBoundary } from "@/app/[tenantSlug]/dashboard/page-suspense";
import { TenantSmartIntakesPageContent } from "@/app/[tenantSlug]/dashboard/(accelerator-workspace)/_page-content/smart-intakes";

export default function TenantSmartIntakesPage({
  params,
}: {
  params: Promise<{ tenantSlug: string }>;
}) {
  return (
    <TenantDashboardSuspenseBoundary>
      <TenantSmartIntakesPageContent params={params} />
    </TenantDashboardSuspenseBoundary>
  );
}
