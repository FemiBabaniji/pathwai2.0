import { AcceleratorAskWorkspacePageView } from "@/components/dashboard/accelerator/workspace-pages/AcceleratorAskWorkspacePageView";
import { WorkspacePage } from "@/lib/accelerator/workspace-page";
import { loadAcceleratorAskWorkspacePageData } from "@/lib/accelerator/workspace-pages/ask-data";
import type { WorkspaceContentProps } from "./types";

export async function TenantAskPageContent({
  acceleratorWorkspace,
  params,
}: WorkspaceContentProps) {
  return WorkspacePage({
    acceleratorWorkspace,
    flag: "ask",
    loaders: ({ workspace }) => loadAcceleratorAskWorkspacePageData({ workspace }),
    params,
    render: ({ data, workspace }) => (
      <AcceleratorAskWorkspacePageView data={data} workspace={workspace} />
    ),
    slug: "ask",
  });
}
