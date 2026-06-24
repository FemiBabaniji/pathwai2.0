import { AcceleratorRolloutWorkspacePageView } from "@/components/dashboard/accelerator/workspace-pages/AcceleratorRolloutWorkspacePageView";
import { WorkspacePage } from "@/lib/accelerator/workspace-page";
import { loadAcceleratorRolloutWorkspacePageData } from "@/lib/accelerator/workspace-pages/rollout-data";
import type { WorkspaceContentProps } from "./types";

export async function TenantRolloutPageContent({
  acceleratorWorkspace,
  params,
}: WorkspaceContentProps) {
  return WorkspacePage({
    acceleratorWorkspace,
    flag: "rollout",
    loaders: ({ workspace }) => loadAcceleratorRolloutWorkspacePageData({ workspace }),
    params,
    render: ({ data, workspace }) => (
      <AcceleratorRolloutWorkspacePageView data={data} workspace={workspace} />
    ),
    slug: "rollout",
  });
}
