import { resolveEnabledAcceleratorWorkspacePageKeys } from "@/lib/accelerator/workspace-pages";
import {
  resolveAcceleratorDocumentsFilterSystemFromConfig,
} from "./document-filter-capabilities";
import { resolveFounderPortalSurfaceContract } from "./founder-surface-contract";
import {
  normalizeAcceleratorShellPresetKey,
  normalizeAcceleratorThemePresetKey,
  normalizeAcceleratorWidgetSetKey,
} from "./compatibility-keys";
import type {
  AcceleratorTenantPreset,
  AcceleratorTenantProductTenantRow,
  AcceleratorWidgetSet,
  ResolvedAcceleratorTenantProductConfig,
} from "./schema";
import {
  humanizeAcceleratorTenantSlug,
  readAcceleratorTenantProductConfigRecord,
} from "./tenant-product-record";
import {
  buildProductPaths,
  resolveDefaultDirectoryAccessPolicy,
  resolveDefaultRouteStyle,
  resolveDefaultSecurityProfile,
} from "./tenant-product-config-helpers";
import { resolveAcceleratorWidgetSetComposition } from "./widget-composition";
import { getAcceleratorWidgetSet } from "./widget-sets";

export function buildResolvedAcceleratorTenantProductConfig(args: {
  tenant: AcceleratorTenantProductTenantRow;
  preset: AcceleratorTenantPreset;
  widgetSets?: readonly AcceleratorWidgetSet[] | null;
}): ResolvedAcceleratorTenantProductConfig {
  const { tenant, preset } = args;
  const tenantSlug = typeof tenant.slug === "string" && tenant.slug.trim().length > 0
    ? tenant.slug.trim()
    : typeof tenant.id === "string" && tenant.id.trim().length > 0
      ? tenant.id.trim()
      : "accelerator-tenant";
  const tenantName = typeof tenant.name === "string" && tenant.name.trim().length > 0
    ? tenant.name.trim()
    : null;
  const configRecord = readAcceleratorTenantProductConfigRecord(tenant);
  const enabledPages = resolveEnabledAcceleratorWorkspacePageKeys({
    presetEnabledPages: preset.enabledPages,
    enabledPagesOverride: configRecord?.overrides?.enabledPages ?? null,
    pageVisibilityOverrides: configRecord?.overrides?.pageVisibilityOverrides ?? null,
  });
  const shellPresetKey = normalizeAcceleratorShellPresetKey(
    configRecord?.overrides?.shellPresetKey ?? preset.shellPresetKey,
  ) ?? preset.shellPresetKey;
  const themePresetKey = normalizeAcceleratorThemePresetKey(
    configRecord?.overrides?.themePresetKey ?? preset.themePresetKey,
  ) ?? preset.themePresetKey;
  const workspaceStructureKey = configRecord?.overrides?.workspaceStructureKey ?? preset.workspaceStructureKey;
  const requestedWidgetSetKey = normalizeAcceleratorWidgetSetKey(
    configRecord?.overrides?.widgetSetKey ?? preset.widgetSetKey,
  ) ?? preset.widgetSetKey;
  const widgetComposition = configRecord?.overrides?.widgetComposition ?? null;
  const resolveBaseWidgetSet = (key: string) => (
    args.widgetSets?.find((widgetSet) => widgetSet.key === key)
    ?? getAcceleratorWidgetSet(key)
  );
  const baseWidgetSet = resolveBaseWidgetSet(requestedWidgetSetKey)
    ?? resolveBaseWidgetSet(preset.widgetSetKey);
  if (!baseWidgetSet) {
    throw new Error(`Accelerator widget set is not configured: ${requestedWidgetSetKey}`);
  }

  const widgetSetKey = baseWidgetSet.key;
  const resolvedWidgetSet = resolveAcceleratorWidgetSetComposition({
    widgetSet: baseWidgetSet,
    widgetComposition,
  });
  const documentsFilterCapabilityPresetKey = configRecord?.overrides?.documentsFilterCapabilityPresetKey
    ?? preset.documentsFilterCapabilityPresetKey;
  const documentsFilterSystem = configRecord?.overrides?.documentsFilterSystem
    ?? preset.documentsFilterSystem
    ?? resolveAcceleratorDocumentsFilterSystemFromConfig({
      documentsFilterCapabilityPresetKey,
      presetKey: preset.key,
      widgetSetKey,
      workspaceStructureKey,
    });
  const terminologyProfileKey = configRecord?.overrides?.terminologyProfileKey ?? preset.terminologyProfileKey;
  const intakeMappingProfileKey = configRecord?.overrides?.intakeMappingProfileKey ?? preset.intakeMappingProfileKey;
  const sourceMappingProfileKey = configRecord?.overrides?.sourceMappingProfileKey ?? preset.sourceMappingProfileKey;
  const notificationPresetKey = configRecord?.overrides?.notificationPresetKey ?? preset.notificationPresetKey;
  const notificationPurposeOverrides = configRecord?.overrides?.notificationPurposeOverrides ?? null;
  const publicRouteStyle = configRecord?.overrides?.publicRouteStyle ?? resolveDefaultRouteStyle();
  const securityProfile = configRecord?.overrides?.securityProfile
    ?? preset.securityProfile
    ?? resolveDefaultSecurityProfile();
  const directoryAccessPolicy = configRecord?.overrides?.directoryAccessPolicy
    ?? preset.directoryAccessPolicy
    ?? resolveDefaultDirectoryAccessPolicy();
  const shellRendererKey = resolveFounderPortalSurfaceContract({
    presetKey: preset.key,
    shellPresetKey,
    shellRendererKey: configRecord?.overrides?.shellRendererKey ?? null,
    workspaceStructureKey,
    widgetSetKey,
    directoryAccessPolicy,
  }).shellRendererKey;
  const brandName = configRecord?.overrides?.brandName
    ?? tenantName
    ?? humanizeAcceleratorTenantSlug(tenantSlug);
  const brandLogoSrc = configRecord?.overrides?.brandLogoSrc
    ?? preset.brandLogoSrc
    ?? null;
  const brandLogoAlt = configRecord?.overrides?.brandLogoAlt
    ?? preset.brandLogoAlt
    ?? (brandLogoSrc ? brandName : null);
  const defaultAiHighlightColor = configRecord?.overrides?.defaultAiHighlightColor
    ?? preset.defaultAiHighlightColor
    ?? null;

  return {
    tenantId: tenant.id,
    tenantSlug,
    tenantName,
    brandName,
    brandLogoSrc,
    brandLogoAlt,
    defaultAiHighlightColor,
    preset,
    presetKey: preset.key,
    enabledPages,
    shellPresetKey,
    shellRendererKey,
    themePresetKey,
    workspaceStructureKey,
    widgetSetKey,
    widgetComposition,
    resolvedWidgetSet,
    documentsFilterCapabilityPresetKey,
    documentsFilterSystem,
    terminologyProfileKey,
    intakeMappingProfileKey,
    sourceMappingProfileKey,
    notificationPresetKey,
    notificationPurposeOverrides,
    publicRouteStyle,
    securityProfile,
    directoryAccessPolicy,
    rbac: configRecord?.overrides?.rbac ?? preset.rbac ?? null,
    paths: buildProductPaths({
      tenantSlug,
      publicRouteStyle,
    }),
  };
}
