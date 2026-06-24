import type { AcceleratorWidgetSetEntry } from "@/lib/accelerator/productization";
import type { AcceleratorPortfolioModuleSeed, AcceleratorPortfolioModuleVisibility } from "./types";

function buildEnabledByDefault(entry: AcceleratorWidgetSetEntry) {
  return entry.defaultVisibility === "visible";
}

function buildTenantToggleable(entry: AcceleratorWidgetSetEntry) {
  return !entry.isRequired;
}

export function buildAcceleratorPortfolioModuleVisibility(
  entry: AcceleratorWidgetSetEntry,
  seed: AcceleratorPortfolioModuleSeed,
) {
  return {
    isRequired: entry.isRequired,
    defaultVisibility: entry.defaultVisibility,
    enabledByDefault: buildEnabledByDefault(entry),
    tenantToggleable: buildTenantToggleable(entry),
    placementTargets: seed.visibility.placementTargets,
    publicDirectoryMode: seed.visibility.publicDirectoryMode,
  } satisfies AcceleratorPortfolioModuleVisibility;
}
