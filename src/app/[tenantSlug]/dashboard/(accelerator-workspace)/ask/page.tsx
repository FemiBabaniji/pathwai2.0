import { TenantDashboardSuspenseBoundary } from "@/app/[tenantSlug]/dashboard/page-suspense";
import { TenantAskPageContent } from "@/app/[tenantSlug]/dashboard/(accelerator-workspace)/_page-content/ask";
import {
  type AcceleratorWorkspacePageProps,
} from "@/lib/accelerator/workspace-context";

type TenantAskPageProps = {
  params: Promise<{ tenantSlug: string }>;
};

export default function TenantAskPage(props: TenantAskPageProps) {
  const { params } = props;
  const { acceleratorWorkspace } = props as TenantAskPageProps & AcceleratorWorkspacePageProps;

  return (
    <TenantDashboardSuspenseBoundary>
      <TenantAskPageContent acceleratorWorkspace={acceleratorWorkspace} params={params} />
    </TenantDashboardSuspenseBoundary>
  );
}
