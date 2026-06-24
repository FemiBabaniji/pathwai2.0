import { TenantDashboardSuspenseBoundary } from "@/app/[tenantSlug]/dashboard/page-suspense";
import { TenantCampaignsPageContent } from "@/app/[tenantSlug]/dashboard/(accelerator-workspace)/_page-content/campaigns";
import type { AcceleratorWorkspacePageProps } from "@/lib/accelerator/workspace-context";
import type { AcceleratorWorkspaceRouteSearchParams } from "@/lib/accelerator/workspace-page";

type TenantCampaignsPageProps = {
  params: Promise<{ tenantSlug: string }>;
  searchParams?: Promise<AcceleratorWorkspaceRouteSearchParams>;
};

export default function TenantCampaignsPage(props: TenantCampaignsPageProps) {
  const { params, searchParams } = props;
  const { acceleratorWorkspace } = props as TenantCampaignsPageProps & AcceleratorWorkspacePageProps;

  return (
    <TenantDashboardSuspenseBoundary>
      <TenantCampaignsPageContent
        acceleratorWorkspace={acceleratorWorkspace}
        params={params}
        searchParams={searchParams}
      />
    </TenantDashboardSuspenseBoundary>
  );
}
