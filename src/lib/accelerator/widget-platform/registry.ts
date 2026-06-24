import {
  getAcceleratorWidgetAppManifest,
  listAcceleratorWidgetAppManifests,
  type AcceleratorWidgetAppManifest,
} from "@/lib/accelerator/portfolio/widget-app-manifest";
import {
  getAcceleratorWidgetProjectionContract,
  listAcceleratorWidgetProjectionContracts,
  type AcceleratorWidgetProjectionContract,
} from "@/lib/accelerator/portfolio/widget-projection-contracts";
import {
  getPortalBuilderBlock,
  listPortalBuilderBlocks,
  type PortalBuilderBlock,
} from "@/lib/accelerator/portal-builder/blocks";
import type { PortfolioWidgetId } from "@/lib/accelerator/portfolio/schema-core";

export type AcceleratorWidgetPlatformRegistryEntry = {
  widgetId: PortfolioWidgetId;
  appManifest: AcceleratorWidgetAppManifest;
  projectionContract: AcceleratorWidgetProjectionContract;
  portalBuilderBlock: PortalBuilderBlock;
};

export type AcceleratorWidgetPlatformRegistryAudit = {
  schema: "accelerator.widget_platform_registry_audit";
  version: 1;
  entryCount: number;
  missingProjectionContracts: readonly PortfolioWidgetId[];
  missingPortalBuilderBlocks: readonly PortfolioWidgetId[];
  missingRequiredSurfaces: readonly PortfolioWidgetId[];
  sharedWidgetsWithoutAudienceFilters: readonly PortfolioWidgetId[];
};

export function listAcceleratorWidgetPlatformRegistry(): AcceleratorWidgetPlatformRegistryEntry[] {
  return listAcceleratorWidgetAppManifests().map((appManifest) => {
    const projectionContract = getAcceleratorWidgetProjectionContract(appManifest.id);
    const portalBuilderBlock = getPortalBuilderBlock(appManifest.id);
    if (!projectionContract || !portalBuilderBlock) {
      throw new Error(`Widget platform registry is incomplete for ${appManifest.id}.`);
    }
    return {
      widgetId: appManifest.id,
      appManifest,
      projectionContract,
      portalBuilderBlock,
    };
  });
}

export function getAcceleratorWidgetPlatformRegistryEntry(widgetId: PortfolioWidgetId) {
  const appManifest = getAcceleratorWidgetAppManifest(widgetId);
  const projectionContract = getAcceleratorWidgetProjectionContract(widgetId);
  const portalBuilderBlock = getPortalBuilderBlock(widgetId);
  if (!appManifest || !projectionContract || !portalBuilderBlock) return null;
  return {
    widgetId,
    appManifest,
    projectionContract,
    portalBuilderBlock,
  } satisfies AcceleratorWidgetPlatformRegistryEntry;
}

export function auditAcceleratorWidgetPlatformRegistry(): AcceleratorWidgetPlatformRegistryAudit {
  const projectionIds = new Set(listAcceleratorWidgetProjectionContracts().map((contract) => contract.widgetId));
  const blockIds = new Set(listPortalBuilderBlocks().map((block) => block.widgetId));
  const manifests = listAcceleratorWidgetAppManifests();
  const required = ["compact", "sidebar", "workspace"] as const;

  return {
    schema: "accelerator.widget_platform_registry_audit",
    version: 1,
    entryCount: manifests.length,
    missingProjectionContracts: manifests
      .filter((manifest) => !projectionIds.has(manifest.id))
      .map((manifest) => manifest.id),
    missingPortalBuilderBlocks: manifests
      .filter((manifest) => !blockIds.has(manifest.id))
      .map((manifest) => manifest.id),
    missingRequiredSurfaces: manifests
      .filter((manifest) => required.some((surface) => !manifest.surfaceContract.required.includes(surface)))
      .map((manifest) => manifest.id),
    sharedWidgetsWithoutAudienceFilters: manifests
      .filter((manifest) => manifest.syncPolicy.sharedAcrossPortals && !manifest.syncPolicy.supportsAudienceFilters)
      .map((manifest) => manifest.id),
  };
}

export function assertAcceleratorWidgetPlatformRegistry() {
  const audit = auditAcceleratorWidgetPlatformRegistry();
  const failures = [
    ["missing projection contracts", audit.missingProjectionContracts],
    ["missing portal-builder blocks", audit.missingPortalBuilderBlocks],
    ["missing required surfaces", audit.missingRequiredSurfaces],
    ["shared widgets without audience filters", audit.sharedWidgetsWithoutAudienceFilters],
  ].filter(([, widgetIds]) => (widgetIds as readonly string[]).length > 0);

  if (failures.length > 0) {
    throw new Error(failures
      .map(([label, widgetIds]) => `${label}: ${(widgetIds as readonly string[]).join(", ")}`)
      .join("; "));
  }

  return {
    audit,
    entries: listAcceleratorWidgetPlatformRegistry(),
  };
}
