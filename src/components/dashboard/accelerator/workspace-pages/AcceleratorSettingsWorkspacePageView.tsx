import { AcceleratorAdminSettingsPage } from "@/components/dashboard/accelerator/settings/AcceleratorAdminSettingsPage";
import { isFounderGatedFieldsAuditEnabledForTenant } from "@/lib/accelerator/gated-fields-rollout";
import type { AcceleratorSettingsWorkspacePageData } from "@/lib/accelerator/workspace-pages/settings-data";
import type { EnabledAcceleratorWorkspaceContext } from "@/lib/accelerator/workspace-page";
import { resolveEnabledAcceleratorWorkspacePageHref } from "@/lib/accelerator/workspace-pages";

export function AcceleratorSettingsWorkspacePageView({
  data,
  workspace,
}: {
  data: AcceleratorSettingsWorkspacePageData;
  workspace: EnabledAcceleratorWorkspaceContext;
}) {
  const canAdministerTenant = workspace.tenantRole === "owner" || workspace.tenantRole === "admin";

  return (
    <AcceleratorAdminSettingsPage
      defaultAiHighlightColor={workspace.productConfig.defaultAiHighlightColor}
      discordInspectorPromise={data.discordInspectorPromise}
      tenantName={workspace.tenant.name}
      tenantSlug={workspace.tenant.slug}
      directoryHref={resolveEnabledAcceleratorWorkspacePageHref({
        enabledPages: workspace.productConfig.enabledPages,
        pageKey: "directory",
        href: workspace.workspacePaths.directory,
      })}
      gatedFieldsHref={
        isFounderGatedFieldsAuditEnabledForTenant(workspace.tenant.slug) && canAdministerTenant
          ? `/${workspace.tenant.slug}/admin/gated-fields`
          : null
      }
      rolloutHref={resolveEnabledAcceleratorWorkspacePageHref({
        enabledPages: workspace.productConfig.enabledPages,
        pageKey: "rollout",
        href: workspace.workspacePaths.rollout,
      })}
      teamHref={canAdministerTenant ? `/${workspace.tenant.slug}/dashboard/team` : null}
      operatorCanControlReviewDecisions={canAdministerTenant}
      pageDataPromise={data.pageDataPromise}
    />
  );
}
