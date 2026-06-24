import type { AcceleratorPortfolioModuleFounderRequirement, AcceleratorPortfolioModuleFreshnessPolicy, AcceleratorPortfolioModuleState } from "./types";

function buildRequirementSummary(requirements: readonly AcceleratorPortfolioModuleFounderRequirement[]) {
  const requiredLabels = requirements.filter((requirement) => requirement.required).map((requirement) => requirement.label);
  return requiredLabels.length > 0 ? requiredLabels.join(", ") : "system activity";
}

function buildStaleDescription(freshness: AcceleratorPortfolioModuleFreshnessPolicy) {
  return freshness.staleMessage;
}

export function buildAcceleratorPortfolioModuleStates(
  requirements: readonly AcceleratorPortfolioModuleFounderRequirement[],
  freshness: AcceleratorPortfolioModuleFreshnessPolicy,
) {
  const requirementSummary = buildRequirementSummary(requirements);

  return [
    {
      id: "empty",
      label: "Empty",
      shareGate: "blocked",
      description: `No meaningful module input is present yet. Start with ${requirementSummary}.`,
    },
    {
      id: "partial",
      label: "Partial",
      shareGate: "caution",
      description: `Some module inputs exist, but the story is still incomplete or uneven for operators.`,
    },
    {
      id: "complete",
      label: "Complete",
      shareGate: "ready",
      description: "Required inputs are present and the module can be trusted as a coherent surface.",
    },
    {
      id: "stale",
      label: "Stale",
      shareGate: "caution",
      description: buildStaleDescription(freshness),
    },
  ] satisfies readonly AcceleratorPortfolioModuleState[];
}
