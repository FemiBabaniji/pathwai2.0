import { AcceleratorSolutionDesignWorkspacePageView } from "@/components/dashboard/accelerator/workspace-pages/AcceleratorSolutionDesignWorkspacePageView";
import { WorkspacePage } from "@/lib/accelerator/workspace-page";
import { loadAcceleratorSolutionDesignWorkspacePageData } from "@/lib/accelerator/workspace-pages/solution-design-data";
import type { AcceleratorWorkspacePageProps } from "@/lib/accelerator/workspace-context";

type SolutionDesignParams = Promise<{
  solutionSlug: string;
  tenantSlug: string;
}>;

export async function TenantSolutionDesignPageContent({
  acceleratorWorkspace,
  params,
}: {
  params: SolutionDesignParams;
} & AcceleratorWorkspacePageProps) {
  const resolvedParams = await params;
  return WorkspacePage({
    acceleratorWorkspace,
    flag: "solutions",
    loaders: ({ workspace }) => loadAcceleratorSolutionDesignWorkspacePageData({
      solutionSlug: resolvedParams.solutionSlug,
      workspace,
    }),
    params: Promise.resolve({ tenantSlug: resolvedParams.tenantSlug }),
    render: ({ data }) => <AcceleratorSolutionDesignWorkspacePageView data={data} />,
    slug: `solutions/${resolvedParams.solutionSlug}`,
  });
}
