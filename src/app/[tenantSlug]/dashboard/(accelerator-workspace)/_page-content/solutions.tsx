import { AcceleratorSolutionsWorkspacePageView } from "@/components/dashboard/accelerator/workspace-pages/AcceleratorSolutionsWorkspacePageView";
import { WorkspacePage } from "@/lib/accelerator/workspace-page";
import { loadAcceleratorSolutionsWorkspacePageData } from "@/lib/accelerator/workspace-pages/solutions-data";
import type { WorkspaceContentProps } from "./types";

export async function TenantSolutionsPageContent({
  acceleratorWorkspace,
  params,
}: WorkspaceContentProps) {
  return WorkspacePage({
    acceleratorWorkspace,
    flag: "solutions",
    loaders: ({ workspace }) => loadAcceleratorSolutionsWorkspacePageData({ workspace }),
    params,
    render: ({ data }) => (
      <AcceleratorSolutionsWorkspacePageView data={data} />
    ),
    slug: "solutions",
  });
}
