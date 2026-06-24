import { TenantDashboardSuspenseBoundary } from "@/app/[tenantSlug]/dashboard/page-suspense";
import { TenantResultsPageContent } from "@/app/[tenantSlug]/dashboard/(accelerator-workspace)/_page-content/results";
import {
  type AcceleratorWorkspacePageProps,
} from "@/lib/accelerator/workspace-context";

type TenantResultsPageProps = {
  params: Promise<{ tenantSlug: string }>;
};

export default function TenantResultsPage(props: TenantResultsPageProps) {
  const { params } = props;
  const { acceleratorWorkspace } = props as TenantResultsPageProps & AcceleratorWorkspacePageProps;

  return (
    <TenantDashboardSuspenseBoundary>
      <TenantResultsPageContent acceleratorWorkspace={acceleratorWorkspace} params={params} />
    </TenantDashboardSuspenseBoundary>
  );
}
