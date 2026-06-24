import { SuperAdminSolutionsDashboard } from "@/components/dashboard/accelerator/solutions-builder/SuperAdminSolutionsDashboard";
import type { AcceleratorSolutionsWorkspacePageData } from "@/lib/accelerator/workspace-pages/solutions-client-contracts";

export function AcceleratorSolutionsWorkspacePageView({
  data,
}: {
  data: AcceleratorSolutionsWorkspacePageData;
}) {
  return <SuperAdminSolutionsDashboard data={data} />;
}
