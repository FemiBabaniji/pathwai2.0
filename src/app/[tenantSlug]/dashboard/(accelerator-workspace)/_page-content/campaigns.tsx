import { AcceleratorCampaignsWorkspacePageView } from "@/components/dashboard/accelerator/workspace-pages/AcceleratorCampaignsWorkspacePageView";
import { WorkspacePage } from "@/lib/accelerator/workspace-page";
import { loadAcceleratorCampaignsWorkspacePageData } from "@/lib/accelerator/workspace-pages/campaigns-data";
import type { OptionalSearchContentProps } from "./types";

export async function TenantCampaignsPageContent({
  acceleratorWorkspace,
  params,
  searchParams,
}: OptionalSearchContentProps) {
  return WorkspacePage({
    acceleratorWorkspace,
    flag: "campaigns",
    loaders: ({ searchParams: resolvedSearchParams, workspace }) => loadAcceleratorCampaignsWorkspacePageData({
      searchParams: resolvedSearchParams,
      workspace,
    }),
    params,
    render: ({ data, workspace }) => (
      <AcceleratorCampaignsWorkspacePageView data={data} workspace={workspace} />
    ),
    searchParams,
    slug: "campaigns",
  });
}
