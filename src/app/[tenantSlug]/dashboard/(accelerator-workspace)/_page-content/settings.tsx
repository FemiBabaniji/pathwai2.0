import { AcceleratorSettingsWorkspacePageView } from "@/components/dashboard/accelerator/workspace-pages/AcceleratorSettingsWorkspacePageView";
import { WorkspacePage } from "@/lib/accelerator/workspace-page";
import { loadAcceleratorSettingsWorkspacePageData } from "@/lib/accelerator/workspace-pages/settings-data";
import type { WorkspaceContentProps } from "./types";

export async function TenantSettingsPageContent({
  acceleratorWorkspace,
  params,
}: WorkspaceContentProps) {
  return WorkspacePage({
    acceleratorWorkspace,
    flag: "settings",
    loaders: ({ workspace }) => loadAcceleratorSettingsWorkspacePageData({ workspace }),
    params,
    render: ({ data, workspace }) => (
      <AcceleratorSettingsWorkspacePageView data={data} workspace={workspace} />
    ),
    slug: "settings",
  });
}
