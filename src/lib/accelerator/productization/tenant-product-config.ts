import type {
  AcceleratorTenantProductTenantRow,
  ResolvedAcceleratorTenantProductConfig,
} from "./schema";
import { getAcceleratorTenantPreset } from "./tenant-presets";
import { readAcceleratorTenantProductConfigRecord } from "./tenant-product-record";
import { resolveDefaultPresetKey } from "./tenant-product-config-helpers";
import { resolveAcceleratorWidgetSetComposition } from "./widget-composition";
import { buildResolvedAcceleratorTenantProductConfig } from "./tenant-product-config-build";

export function isDefaultHostAcceleratorProductConfig(
  config: Pick<ResolvedAcceleratorTenantProductConfig, "publicRouteStyle"> | null | undefined,
) {
  return config?.publicRouteStyle === "default_host";
}

export function allowsUnauthenticatedHostStyleAcceleratorAccess(
  config: Pick<ResolvedAcceleratorTenantProductConfig, "presetKey" | "publicRouteStyle"> | null | undefined,
) {
  if (config?.publicRouteStyle !== "default_host") {
    return false;
  }

  return config.presetKey !== "bfn_networking";
}

export function resolveAcceleratorTenantProductConfig(
  tenant: AcceleratorTenantProductTenantRow,
): ResolvedAcceleratorTenantProductConfig {
  const preset = getAcceleratorTenantPreset(
    readAcceleratorTenantProductConfigRecord(tenant)?.presetKey ?? resolveDefaultPresetKey(),
  ) ?? getAcceleratorTenantPreset(resolveDefaultPresetKey());

  if (!preset) {
    throw new Error("Accelerator tenant preset registry is not configured");
  }

  return buildResolvedAcceleratorTenantProductConfig({
    tenant,
    preset,
  });
}

export function resolveAcceleratorWorkspaceStructureFromConfig(
  config: ResolvedAcceleratorTenantProductConfig,
) {
  return config.workspaceStructureKey;
}

export function resolveAcceleratorWidgetSetFromConfig(
  config: ResolvedAcceleratorTenantProductConfig,
) {
  return config.resolvedWidgetSet ?? resolveAcceleratorWidgetSetComposition({
    widgetSet: config.widgetSetKey,
    widgetComposition: config.widgetComposition ?? null,
  });
}
