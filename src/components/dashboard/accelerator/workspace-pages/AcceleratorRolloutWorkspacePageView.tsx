import { AcceleratorRolloutControlCenter } from "@/components/dashboard/accelerator/rollout-controls/AcceleratorRolloutControlCenter";
import type { AcceleratorRolloutWorkspacePageData } from "@/lib/accelerator/workspace-pages/rollout-data";
import type { EnabledAcceleratorWorkspaceContext } from "@/lib/accelerator/workspace-page";
import { resolveEnabledAcceleratorWorkspacePageHref } from "@/lib/accelerator/workspace-pages";

export function AcceleratorRolloutWorkspacePageView({
  data,
  workspace,
}: {
  data: AcceleratorRolloutWorkspacePageData;
  workspace: EnabledAcceleratorWorkspaceContext;
}) {
  return (
    <AcceleratorRolloutControlCenter
      tenantName={workspace.tenant.name}
      rolloutSummaryPromise={data.rolloutSummaryPromise}
      dashboardHref={workspace.workspacePaths.dashboard}
      fleetHref={workspace.workspacePaths.fleet}
      campaignsHref={resolveEnabledAcceleratorWorkspacePageHref({
        enabledPages: workspace.productConfig.enabledPages,
        pageKey: "campaigns",
        href: workspace.workspacePaths.campaigns,
      })}
    />
  );
}
