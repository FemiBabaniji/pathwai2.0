import { solutionsBuilderSampleModel } from "@/lib/accelerator/solutions-builder";
import { SolutionBuilderDesignSurface } from "./SolutionBuilderDesignSurface";
import { SolutionBuilderReleaseSurface } from "./SolutionBuilderReleaseSurface";
import { SolutionBuilderRuntimeSurface } from "./SolutionBuilderRuntimeSurface";
import { SolutionsBuilderIndexSurface } from "./SolutionsBuilderIndexSurface";

export function SolutionsBuilderPrimitiveWalkthrough() {
  return (
    <div className="space-y-2" style={{ background: "var(--color-bfn-bg)" }}>
      <SolutionsBuilderIndexSurface model={solutionsBuilderSampleModel} />
      <SolutionBuilderDesignSurface model={solutionsBuilderSampleModel} />
      <SolutionBuilderReleaseSurface model={solutionsBuilderSampleModel} />
      <SolutionBuilderRuntimeSurface model={solutionsBuilderSampleModel} />
    </div>
  );
}
