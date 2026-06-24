import { AcceleratorWorkspaceBuilderUnavailable } from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import { SolutionDesignWorkspaceClient } from "@/components/dashboard/accelerator/solutions-builder/SolutionDesignWorkspaceClient";
import { SolutionMetricContractsWorkspace } from "@/components/dashboard/accelerator/solutions-builder/SolutionMetricContractsWorkspace";
import { SolutionReleaseReviewWorkspace } from "@/components/dashboard/accelerator/solutions-builder/SolutionReleaseReviewWorkspace";
import type { AcceleratorSolutionDesignWorkspacePageData } from "@/lib/accelerator/workspace-pages/solutions-client-contracts";

export function AcceleratorSolutionDesignWorkspacePageView({
  data,
}: {
  data: AcceleratorSolutionDesignWorkspacePageData;
}) {
  if (!data.solution || !data.builder) {
    return <AcceleratorWorkspaceBuilderUnavailable message={data.error ?? "Solution draft is unavailable."} />;
  }

  const readyData = { ...data, builder: data.builder, solution: data.solution };

  if (data.stage === "contracts") return <SolutionMetricContractsWorkspace data={readyData} />;
  if (data.stage === "release") return <SolutionReleaseReviewWorkspace data={readyData} />;

  return <SolutionDesignWorkspaceClient data={readyData} />;
}
