import { AcceleratorRequestsWorkspace } from "@/components/dashboard/accelerator/requests/AcceleratorRequestsWorkspace";
import type { AcceleratorRequestsWorkspacePageData } from "@/lib/accelerator/workspace-pages/requests-data";
import type { EnabledAcceleratorWorkspaceContext } from "@/lib/accelerator/workspace-page";
import { resolveEnabledAcceleratorWorkspacePageHref } from "@/lib/accelerator/workspace-pages";

export function AcceleratorRequestsWorkspacePageView({
  data,
  workspace,
}: {
  data: AcceleratorRequestsWorkspacePageData;
  workspace: EnabledAcceleratorWorkspaceContext;
}) {
  return (
    <AcceleratorRequestsWorkspace
      initialFocusCycleKey={data.initialFocusCycleKey}
      initialFocusRequestSlug={data.initialFocusRequestSlug}
      questionnairesHref={resolveEnabledAcceleratorWorkspacePageHref({
        enabledPages: workspace.productConfig.enabledPages,
        pageKey: "questionnaires",
        href: workspace.workspacePaths.questionnaires,
      })}
      requestWorkspacePromise={data.requestWorkspacePromise}
      referenceHtmlPromise={data.referenceHtmlPromise}
      transport={{
        requestBasePath: "/api/accelerator/requests",
      }}
      uiConfig={workspace.uiConfig}
    />
  );
}
