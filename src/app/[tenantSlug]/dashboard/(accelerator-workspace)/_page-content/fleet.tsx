import { AcceleratorFleetWorkspacePageView } from "@/components/dashboard/accelerator/workspace-pages/AcceleratorFleetWorkspacePageView";
import { WorkspacePage } from "@/lib/accelerator/workspace-page";
import { loadAcceleratorFleetWorkspacePageData } from "@/lib/accelerator/workspace-pages/fleet-data";
import type { WorkspaceContentProps } from "./types";

export async function TenantFleetPageContent({
  acceleratorWorkspace,
  params,
}: WorkspaceContentProps) {
  return WorkspacePage({
    acceleratorWorkspace,
    flag: "fleet",
    loaders: ({ workspace }) => loadAcceleratorFleetWorkspacePageData({ workspace }),
    params,
    render: ({ data, workspace }) => (
      <AcceleratorFleetWorkspacePageView data={data} workspace={workspace} />
    ),
    slug: "fleet",
  });
}
