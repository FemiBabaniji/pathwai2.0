import { SimplifiedCampaignAdminPage } from "@/components/dashboard/accelerator/campaigns/SimplifiedCampaignAdminPage";
import { buildCampaignWorkspaceUiConfig } from "@/components/dashboard/accelerator/campaigns/campaigns-ui";
import type { AcceleratorCampaignsWorkspacePageData } from "@/lib/accelerator/workspace-pages/campaigns-data";
import type { EnabledAcceleratorWorkspaceContext } from "@/lib/accelerator/workspace-page";
import { resolveEnabledAcceleratorWorkspacePageHref } from "@/lib/accelerator/workspace-pages";

export function AcceleratorCampaignsWorkspacePageView({
  data,
  workspace,
}: {
  data: AcceleratorCampaignsWorkspacePageData;
  workspace: EnabledAcceleratorWorkspaceContext;
}) {
  return (
    <SimplifiedCampaignAdminPage
      campaignsHref={workspace.workspacePaths.campaigns}
      directoryHref={resolveEnabledAcceleratorWorkspacePageHref({
        enabledPages: workspace.productConfig.enabledPages,
        pageKey: "directory",
        href: workspace.workspacePaths.directory,
      })}
      initialStatePromise={data.initialStatePromise}
      questionnaireAiHighlightColor={workspace.aiHighlightColor}
      questionnaireTemplatesPromise={data.questionnaireTemplatesPromise}
      questionnaireWorkspaceUiConfig={workspace.uiConfig}
      questionnairesHref={resolveEnabledAcceleratorWorkspacePageHref({
        enabledPages: workspace.productConfig.enabledPages,
        pageKey: "questionnaires",
        href: workspace.workspacePaths.questionnaires,
      })}
      requestsHref={resolveEnabledAcceleratorWorkspacePageHref({
        enabledPages: workspace.productConfig.enabledPages,
        pageKey: "requests",
        href: workspace.workspacePaths.requests,
      })}
      tenantSlug={workspace.tenant.slug}
      transport={{
        campaignBasePath: "/api/accelerator/founder-campaigns",
        templateBasePath: "/api/accelerator/founder-campaign-templates",
        tenantSlug: workspace.tenant.slug,
      }}
      uiConfig={buildCampaignWorkspaceUiConfig({
        workspaceLabel: workspace.uiConfig.workspaceLabel,
      })}
    />
  );
}
