import { TenantDashboardSuspenseBoundary } from "@/app/[tenantSlug]/dashboard/page-suspense";
import { TenantRecordsPageContent } from "@/app/[tenantSlug]/dashboard/(accelerator-workspace)/_page-content/records";
import type { AcceleratorWorkspacePageProps } from "@/lib/accelerator/workspace-context";
import type { AcceleratorWorkspaceRouteSearchParams } from "@/lib/accelerator/workspace-page";

type TenantRecordsPageProps = {
  params: Promise<{ tenantSlug: string }>;
  searchParams: Promise<AcceleratorWorkspaceRouteSearchParams>;
};

export default function TenantRecordsPage(props: TenantRecordsPageProps) {
  const { params, searchParams } = props;
  const { acceleratorWorkspace } = props as TenantRecordsPageProps & AcceleratorWorkspacePageProps;

  return (
    <TenantDashboardSuspenseBoundary>
      <TenantRecordsPageContent
        acceleratorWorkspace={acceleratorWorkspace}
        params={params}
        searchParams={searchParams}
      />
    </TenantDashboardSuspenseBoundary>
  );
}
