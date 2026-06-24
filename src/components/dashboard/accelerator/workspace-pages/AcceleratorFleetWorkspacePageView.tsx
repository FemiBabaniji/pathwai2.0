import { AcceleratorFleetWorkspace } from "@/components/dashboard/accelerator/fleet-workspace/AcceleratorFleetWorkspace";
import type { AcceleratorFleetWorkspacePageData } from "@/lib/accelerator/workspace-pages/fleet-data";
import type { EnabledAcceleratorWorkspaceContext } from "@/lib/accelerator/workspace-page";
import { resolveEnabledAcceleratorWorkspacePageHref } from "@/lib/accelerator/workspace-pages";

export function AcceleratorFleetWorkspacePageView({
  data,
  workspace,
}: {
  data: AcceleratorFleetWorkspacePageData;
  workspace: EnabledAcceleratorWorkspaceContext;
}) {
  return (
    <AcceleratorFleetWorkspace
      canManagePortals={workspace.canManageCampaigns}
      dataPromise={data.dataPromise}
      directoryHref={resolveEnabledAcceleratorWorkspacePageHref({
        enabledPages: workspace.productConfig.enabledPages,
        pageKey: "directory",
        href: workspace.workspacePaths.directory,
      })}
      tenantSlug={workspace.tenant.slug}
    />
  );
}
