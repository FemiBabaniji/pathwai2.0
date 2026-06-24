import { AcceleratorSidebarSessionFooter } from "@/components/dashboard/accelerator/sidebar/AcceleratorSidebarSessionFooter";
import { AcceleratorSidebarTenantSubtitle } from "@/components/dashboard/accelerator/sidebar/AcceleratorSidebarTenantSubtitle";
import { ImmigrationSmartIntakesWorkspace } from "@/components/dashboard/immigration/smart-intakes/ImmigrationSmartIntakesWorkspace";
import { PortalWorkspaceShell } from "@/components/portal-system/PortalWorkspaceShell";
import type { AcceleratorSmartIntakesWorkspacePageData } from "@/lib/accelerator/workspace-pages/smart-intakes-data";

export function AcceleratorSmartIntakesWorkspacePageView({
  data,
}: {
  data: AcceleratorSmartIntakesWorkspacePageData;
}) {
  return (
    <PortalWorkspaceShell
      questionnairesHref={data.workspacePaths.questionnaires}
      smartIntakesHref={data.workspacePaths.smartIntakes}
      directoryHref={data.workspacePaths.directory}
      enabledPages={data.productConfig.enabledPages}
      lockViewport
      mobileTitle="Smart Intakes"
      sidebarFooter={(
        <AcceleratorSidebarSessionFooter
          sessionUserEmail={data.context.user.email ?? null}
          sessionUserName={data.sessionUserName}
        />
      )}
      tenantName={data.context.tenant.name}
      tenantSlug={data.context.tenant.slug}
      workspaceSubtitle={<AcceleratorSidebarTenantSubtitle tenantSlug={data.context.tenant.slug} />}
    >
      <ImmigrationSmartIntakesWorkspace bankPromise={data.bankPromise} />
    </PortalWorkspaceShell>
  );
}
