import { TenantDashboardSuspenseBoundary } from "@/app/[tenantSlug]/dashboard/page-suspense";
import { TenantFleetPageContent } from "@/app/[tenantSlug]/dashboard/(accelerator-workspace)/_page-content/fleet";
import {
  type AcceleratorWorkspacePageProps,
} from "@/lib/accelerator/workspace-context";

type TenantFleetPageProps = {
  params: Promise<{ tenantSlug: string }>;
};

export default function TenantFleetPage(props: TenantFleetPageProps) {
  const { params } = props;
  const { acceleratorWorkspace } = props as TenantFleetPageProps & AcceleratorWorkspacePageProps;

  return (
    <TenantDashboardSuspenseBoundary>
      <TenantFleetPageContent acceleratorWorkspace={acceleratorWorkspace} params={params} />
    </TenantDashboardSuspenseBoundary>
  );
}
