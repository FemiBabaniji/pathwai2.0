import { AcceleratorRecordsWorkspacePageView } from "@/components/dashboard/accelerator/workspace-pages/AcceleratorRecordsWorkspacePageView";
import { WorkspacePage } from "@/lib/accelerator/workspace-page";
import { loadAcceleratorRecordsWorkspacePageData } from "@/lib/accelerator/workspace-pages/records-data";
import type { SearchContentProps } from "./types";

export async function TenantRecordsPageContent({
  acceleratorWorkspace,
  params,
  searchParams,
}: SearchContentProps) {
  return WorkspacePage({
    acceleratorWorkspace,
    flag: "records",
    loaders: ({ searchParams: query, workspace }) => loadAcceleratorRecordsWorkspacePageData({
      searchParams: query,
      workspace,
    }),
    params,
    render: ({ data, tenantSlug, workspace }) => (
      <AcceleratorRecordsWorkspacePageView
        data={data}
        tenantSlug={tenantSlug}
        workspace={workspace}
      />
    ),
    searchParams,
    slug: "records",
  });
}
