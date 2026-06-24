import { AcceleratorResultsWorkspace } from "@/components/dashboard/accelerator/results/AcceleratorResultsWorkspace";
import { buildResultsWorkspaceUiConfig } from "@/components/dashboard/accelerator/results/results-ui";
import type { AcceleratorResultsWorkspacePageData } from "@/lib/accelerator/workspace-pages/results-data";
import type { EnabledAcceleratorWorkspaceContext } from "@/lib/accelerator/workspace-page";

export function AcceleratorResultsWorkspacePageView({
  data,
  workspace,
}: {
  data: AcceleratorResultsWorkspacePageData;
  workspace: EnabledAcceleratorWorkspaceContext;
}) {
  return (
    <AcceleratorResultsWorkspace
      exportRuntimeConfig={data.exportRuntimeConfig}
      workspacePromise={data.workspacePromise}
      uiConfig={buildResultsWorkspaceUiConfig({
        workspaceLabel: workspace.uiConfig.workspaceLabel,
      })}
    />
  );
}
