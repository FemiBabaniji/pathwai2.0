import { AcceleratorAskPage } from "@/components/dashboard/accelerator/ask/AcceleratorAskPage";
import type { AcceleratorAskWorkspacePageData } from "@/lib/accelerator/workspace-pages/ask-data";
import type { EnabledAcceleratorWorkspaceContext } from "@/lib/accelerator/workspace-page";

export function AcceleratorAskWorkspacePageView({
  data,
  workspace,
}: {
  data: AcceleratorAskWorkspacePageData;
  workspace: EnabledAcceleratorWorkspaceContext;
}) {
  return (
    <AcceleratorAskPage
      aiHighlightColor={workspace.aiHighlightColor}
      tenantName={workspace.tenant.name}
      tenantSlug={workspace.tenant.slug}
      initialThreadsPromise={data.initialThreadsPromise}
      transport={{
        actionsPath: "/api/accelerator/ask/actions",
        queryStreamPath: "/api/accelerator/ask/query/stream",
        threadBasePath: "/api/accelerator/ask/threads",
      }}
      uiConfig={workspace.uiConfig}
    />
  );
}
