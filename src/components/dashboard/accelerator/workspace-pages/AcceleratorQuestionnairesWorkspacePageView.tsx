import { AcceleratorQuestionnairesWorkspace } from "@/components/dashboard/accelerator/questionnaires/AcceleratorQuestionnairesWorkspace";
import type { AcceleratorQuestionnairesWorkspacePageData } from "@/lib/accelerator/workspace-pages/questionnaires-data";
import type { EnabledAcceleratorWorkspaceContext } from "@/lib/accelerator/workspace-page";
import { resolveEnabledAcceleratorWorkspacePageHref } from "@/lib/accelerator/workspace-pages";

export function AcceleratorQuestionnairesWorkspacePageView({
  data,
  workspace,
}: {
  data: AcceleratorQuestionnairesWorkspacePageData;
  workspace: EnabledAcceleratorWorkspaceContext;
}) {
  return (
    <AcceleratorQuestionnairesWorkspace
      aiHighlightColor={workspace.aiHighlightColor}
      campaignsHref={resolveEnabledAcceleratorWorkspacePageHref({
        enabledPages: workspace.productConfig.enabledPages,
        pageKey: "campaigns",
        href: workspace.workspacePaths.campaigns,
      })}
      mode="deployedLibrary"
      tenantSlug={workspace.tenant.slug}
      templatesPromise={data.templatesPromise}
      transport={{
        templateApiBasePath: "/api/accelerator/questionnaires",
      }}
      uiConfig={workspace.uiConfig}
    />
  );
}
