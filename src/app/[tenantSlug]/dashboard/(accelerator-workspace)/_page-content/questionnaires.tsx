import { AcceleratorQuestionnairesWorkspacePageView } from "@/components/dashboard/accelerator/workspace-pages/AcceleratorQuestionnairesWorkspacePageView";
import { WorkspacePage } from "@/lib/accelerator/workspace-page";
import {
  loadAcceleratorQuestionnairesWorkspacePageData,
  resolveQuestionnairesWorkspaceTenantSlug,
} from "@/lib/accelerator/workspace-pages/questionnaires-data";
import type { WorkspaceContentProps } from "./types";

export async function TenantQuestionnairesPageContent({
  acceleratorWorkspace,
  params,
}: WorkspaceContentProps) {
  const tenantSlug = await resolveQuestionnairesWorkspaceTenantSlug({ params });

  return WorkspacePage({
    acceleratorWorkspace,
    flag: "questionnaires",
    loaders: ({ workspace }) => loadAcceleratorQuestionnairesWorkspacePageData({ workspace }),
    params: Promise.resolve({ tenantSlug }),
    render: ({ data, workspace }) => (
      <AcceleratorQuestionnairesWorkspacePageView data={data} workspace={workspace} />
    ),
    slug: "questionnaires",
  });
}
