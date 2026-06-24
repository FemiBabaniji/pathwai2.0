import { AcceleratorRequestsWorkspacePageView } from "@/components/dashboard/accelerator/workspace-pages/AcceleratorRequestsWorkspacePageView";
import { WorkspacePage } from "@/lib/accelerator/workspace-page";
import { loadAcceleratorRequestsWorkspacePageData } from "@/lib/accelerator/workspace-pages/requests-data";
import type { OptionalSearchContentProps } from "./types";

export async function TenantRequestsPageContent({
  acceleratorWorkspace,
  params,
  searchParams,
}: OptionalSearchContentProps) {
  return WorkspacePage({
    acceleratorWorkspace,
    flag: "requests",
    loaders: ({ searchParams: resolvedSearchParams, workspace }) => loadAcceleratorRequestsWorkspacePageData({
      searchParams: resolvedSearchParams,
      workspace,
    }),
    params,
    render: ({ data, workspace }) => (
      <AcceleratorRequestsWorkspacePageView data={data} workspace={workspace} />
    ),
    searchParams,
    slug: "requests",
  });
}
