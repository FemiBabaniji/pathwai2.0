import { TenantDashboardSuspenseBoundary } from "@/app/[tenantSlug]/dashboard/page-suspense";
import { TenantRolloutPageContent } from "@/app/[tenantSlug]/dashboard/(accelerator-workspace)/_page-content/rollout";
import {
  type AcceleratorWorkspacePageProps,
} from "@/lib/accelerator/workspace-context";

type TenantRolloutPageProps = {
  params: Promise<{ tenantSlug: string }>;
};

export default function TenantRolloutPage(props: TenantRolloutPageProps) {
  const { params } = props;
  const { acceleratorWorkspace } = props as TenantRolloutPageProps & AcceleratorWorkspacePageProps;

  return (
    <TenantDashboardSuspenseBoundary>
      <TenantRolloutPageContent acceleratorWorkspace={acceleratorWorkspace} params={params} />
    </TenantDashboardSuspenseBoundary>
  );
}
