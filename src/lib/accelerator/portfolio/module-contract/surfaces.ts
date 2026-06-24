import type { AcceleratorPortfolioModuleBehavior } from "../module-behavior";
import type { PortfolioWidgetSystemRegistration } from "../widget-system";
import type { AcceleratorPortfolioModuleAudienceSurface, AcceleratorPortfolioModuleSeed } from "./types";

function buildFounderSurface(
  registration: PortfolioWidgetSystemRegistration,
  behavior: AcceleratorPortfolioModuleBehavior,
) {
  return {
    audience: "founder",
    title: registration.definition.surfaces.drilldown.title,
    surface: behavior.workspaceRoute ? "workspace" : "drilldown",
    visible: true,
    editable: registration.backend.supportsEditing,
    description: "Founder-facing surface for reviewing the current story, draft fields, and provenance-backed edits.",
  } satisfies AcceleratorPortfolioModuleAudienceSurface;
}

function buildOperatorSurface(
  registration: PortfolioWidgetSystemRegistration,
  behavior: AcceleratorPortfolioModuleBehavior,
) {
  return {
    audience: "operator",
    title: behavior.workspaceRoute ? registration.definition.surfaces.drilldown.title : registration.definition.surfaces.dropdown.title,
    surface: behavior.workspaceRoute ? "workspace" : "drilldown",
    visible: true,
    editable: true,
    description: "Operator-facing surface for reading provenance, applying overrides, and deciding whether the module is share-ready.",
  } satisfies AcceleratorPortfolioModuleAudienceSurface;
}

function buildInvestorSurface(
  registration: PortfolioWidgetSystemRegistration,
) {
  return {
    audience: "investor",
    title: registration.definition.surfaces.dropdown.title,
    surface: registration.definition.surfaces.dropdown ? "dropdown" : "default",
    visible: true,
    editable: false,
    description: "Read-only investor surface that keeps the story concise while still allowing one level of expansion.",
  } satisfies AcceleratorPortfolioModuleAudienceSurface;
}

function buildPublicDirectorySurface(
  registration: PortfolioWidgetSystemRegistration,
  seed: AcceleratorPortfolioModuleSeed,
) {
  const visible = seed.visibility.publicDirectoryMode === "summary";

  return {
    audience: "public_directory",
    title: registration.definition.surfaces.default.title,
    surface: visible ? "default" : "hidden",
    visible,
    editable: false,
    description: visible
      ? "Summary-only public directory surface with no operator-only context."
      : "Not exposed on the public directory by default.",
  } satisfies AcceleratorPortfolioModuleAudienceSurface;
}

export function buildAcceleratorPortfolioModuleSurfaces(
  registration: PortfolioWidgetSystemRegistration,
  behavior: AcceleratorPortfolioModuleBehavior,
  seed: AcceleratorPortfolioModuleSeed,
) {
  return [
    buildFounderSurface(registration, behavior),
    buildOperatorSurface(registration, behavior),
    buildInvestorSurface(registration),
    buildPublicDirectorySurface(registration, seed),
  ] satisfies readonly AcceleratorPortfolioModuleAudienceSurface[];
}
