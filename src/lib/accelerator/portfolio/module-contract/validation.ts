import type { AcceleratorPortfolioModuleContract } from "./types";

function validateFounderRequirements(contract: AcceleratorPortfolioModuleContract) {
  return contract.founderAsk.requirements
    .filter((requirement) => !contract.io.inputs.some((binding) => binding.binding === requirement.binding)
      && !contract.io.outputs.some((binding) => binding.binding === requirement.binding))
    .map((requirement) => `${contract.identity.name}: missing binding for founder requirement ${requirement.key}.`);
}

function validateRequiredVisibility(contract: AcceleratorPortfolioModuleContract) {
  if (contract.visibility.isRequired && !contract.visibility.enabledByDefault) {
    return [`${contract.identity.name}: required modules must be enabled by default.`];
  }

  return [];
}

function validatePlacements(contract: AcceleratorPortfolioModuleContract) {
  return contract.visibility.placementTargets.length > 0
    ? []
    : [`${contract.identity.name}: at least one placement target is required.`];
}

function validateVersioning(contract: AcceleratorPortfolioModuleContract) {
  return contract.versioning.instanceVersion <= 0 || contract.versioning.templateVersion <= 0
    ? [`${contract.identity.name}: template and instance versions must be positive.`]
    : [];
}

function validateWorkspacePlacement(contract: AcceleratorPortfolioModuleContract) {
  const hasWorkspaceSurface = contract.surfaces.some((surface) => surface.surface === "workspace" && surface.visible);
  const hasWorkspacePlacement = contract.visibility.placementTargets.includes("program_internal_workspace");

  return hasWorkspaceSurface && !hasWorkspacePlacement
    ? [`${contract.identity.name}: workspace surfaces must declare a program-internal placement.`]
    : [];
}

function validateSurfaceCoverage(contract: AcceleratorPortfolioModuleContract) {
  return contract.surfaces.length >= 4
    ? []
    : [`${contract.identity.name}: founder, operator, investor, and public-directory surfaces must all be declared.`];
}

export function validateAcceleratorPortfolioModuleContract(
  contract: AcceleratorPortfolioModuleContract,
) {
  return [
    ...validateFounderRequirements(contract),
    ...validateRequiredVisibility(contract),
    ...validatePlacements(contract),
    ...validateVersioning(contract),
    ...validateWorkspacePlacement(contract),
    ...validateSurfaceCoverage(contract),
  ];
}
