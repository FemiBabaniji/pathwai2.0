import { TenantDashboardSuspenseBoundary } from "@/app/[tenantSlug]/dashboard/page-suspense";
import { TenantSettingsPageContent } from "@/app/[tenantSlug]/dashboard/(accelerator-workspace)/_page-content/settings";
import type { AcceleratorWorkspacePageProps } from "@/lib/accelerator/workspace-context";

type TenantSettingsPageProps = {
  params: Promise<{ tenantSlug: string }>;
};

export default function TenantSettingsPage(props: TenantSettingsPageProps) {
  const { params } = props;
  const { acceleratorWorkspace } = props as TenantSettingsPageProps & AcceleratorWorkspacePageProps;

  return (
    <TenantDashboardSuspenseBoundary>
      <TenantSettingsPageContent acceleratorWorkspace={acceleratorWorkspace} params={params} />
    </TenantDashboardSuspenseBoundary>
  );
}
