import { TenantDashboardSuspenseBoundary } from "@/app/[tenantSlug]/dashboard/page-suspense";
import { TenantRequestsPageContent } from "@/app/[tenantSlug]/dashboard/(accelerator-workspace)/_page-content/requests";
import type { AcceleratorWorkspacePageProps } from "@/lib/accelerator/workspace-context";
import type { AcceleratorWorkspaceRouteSearchParams } from "@/lib/accelerator/workspace-page";

type TenantRequestsPageProps = {
  params: Promise<{ tenantSlug: string }>;
  searchParams?: Promise<AcceleratorWorkspaceRouteSearchParams>;
};

export default function TenantRequestsPage(props: TenantRequestsPageProps) {
  const { params, searchParams } = props;
  const { acceleratorWorkspace } = props as TenantRequestsPageProps & AcceleratorWorkspacePageProps;

  return (
    <TenantDashboardSuspenseBoundary>
      <TenantRequestsPageContent
        acceleratorWorkspace={acceleratorWorkspace}
        params={params}
        searchParams={searchParams}
      />
    </TenantDashboardSuspenseBoundary>
  );
}
