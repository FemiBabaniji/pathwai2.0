import { AcceleratorResultsWorkspacePageView } from "@/components/dashboard/accelerator/workspace-pages/AcceleratorResultsWorkspacePageView";
import { WorkspacePage } from "@/lib/accelerator/workspace-page";
import { loadAcceleratorResultsWorkspacePageData } from "@/lib/accelerator/workspace-pages/results-data";
import type { WorkspaceContentProps } from "./types";

export async function TenantResultsPageContent({
  acceleratorWorkspace,
  params,
}: WorkspaceContentProps) {
  return WorkspacePage({
    acceleratorWorkspace,
    flag: "results",
    loaders: ({ workspace }) => loadAcceleratorResultsWorkspacePageData({ workspace }),
    params,
    render: ({ data, workspace }) => (
      <AcceleratorResultsWorkspacePageView data={data} workspace={workspace} />
    ),
    slug: "results",
  });
}
