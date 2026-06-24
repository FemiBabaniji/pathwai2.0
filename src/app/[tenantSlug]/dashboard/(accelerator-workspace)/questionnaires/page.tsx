import { TenantDashboardSuspenseBoundary } from "@/app/[tenantSlug]/dashboard/page-suspense";
import { TenantQuestionnairesPageContent } from "@/app/[tenantSlug]/dashboard/(accelerator-workspace)/_page-content/questionnaires";
import type { AcceleratorWorkspacePageProps } from "@/lib/accelerator/workspace-context";

type TenantQuestionnairesPageProps = {
  params: Promise<{ tenantSlug: string }>;
};

export default function TenantQuestionnairesPage(props: TenantQuestionnairesPageProps) {
  const { params } = props;
  const { acceleratorWorkspace } = props as TenantQuestionnairesPageProps & AcceleratorWorkspacePageProps;

  return (
    <TenantDashboardSuspenseBoundary>
      <TenantQuestionnairesPageContent acceleratorWorkspace={acceleratorWorkspace} params={params} />
    </TenantDashboardSuspenseBoundary>
  );
}
