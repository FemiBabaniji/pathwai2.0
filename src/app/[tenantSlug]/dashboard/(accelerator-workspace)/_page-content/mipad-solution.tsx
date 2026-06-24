import { AcceleratorMipadWorkspacePageView } from "@/components/dashboard/accelerator/workspace-pages/AcceleratorMipadWorkspacePageView";
import { WorkspacePage } from "@/lib/accelerator/workspace-page";
import { loadAcceleratorMipadWorkspacePageData } from "@/lib/accelerator/workspace-pages/mipad-data";
import type { AcceleratorWorkspacePageProps } from "@/lib/accelerator/workspace-context";

type MipadSolutionParams = Promise<{
  tenantSlug: string;
  solutionSlug: string;
}>;

export async function TenantMipadSolutionPageContent({
  acceleratorWorkspace,
  params,
}: {
  params: MipadSolutionParams;
} & AcceleratorWorkspacePageProps) {
  const resolvedParams = await params;
  return WorkspacePage({
    acceleratorWorkspace,
    flag: "solutions",
    loaders: ({ workspace }) => loadAcceleratorMipadWorkspacePageData({
      solutionSlug: resolvedParams.solutionSlug,
      workspace,
    }),
    params: Promise.resolve({ tenantSlug: resolvedParams.tenantSlug }),
    render: ({ data }) => (
      <AcceleratorMipadWorkspacePageView data={data} />
    ),
    slug: `solutions/${resolvedParams.solutionSlug}`,
  });
}
