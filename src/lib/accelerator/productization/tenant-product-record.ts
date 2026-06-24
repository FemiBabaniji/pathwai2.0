import {
  normalizeAcceleratorDocumentsFilterSystem,
} from "./document-filter-capabilities";
import {
  canonicalizeAcceleratorTenantProductContainer,
  normalizeAcceleratorTenantProductConfigRecord,
} from "./compatibility-keys";
import { normalizeFounderPortalShellRendererKey } from "./shell-renderer-keys";
import {
  normalizeAcceleratorWorkspacePageKeys,
} from "@/lib/accelerator/workspace-pages";
import type {
  AcceleratorTenantProductConfigRecord,
  AcceleratorTenantProductOverrideRecord,
  AcceleratorTenantProductTenantRow,
} from "./schema";
import {
  mergeAcceleratorTenantWidgetCompositionRecords,
  readAcceleratorTenantWidgetCompositionRecord,
} from "./widget-composition";
import {
  asRecord,
  mergeNotificationPurposeOverrides,
  mergePageVisibilityOverrides,
  readNotificationPurposeOverrides,
  readPageVisibilityOverrides,
  readRbacRecord,
  readString,
} from "./tenant-product-record-helpers";

function mergeOverrides(
  base: AcceleratorTenantProductOverrideRecord | null,
  override: AcceleratorTenantProductOverrideRecord | null,
): AcceleratorTenantProductOverrideRecord | null {
  const merged = {
    enabledPages: override?.enabledPages ?? base?.enabledPages ?? null,
    pageVisibilityOverrides: mergePageVisibilityOverrides(
      base?.pageVisibilityOverrides ?? null,
      override?.pageVisibilityOverrides ?? null,
    ),
    shellPresetKey: override?.shellPresetKey ?? base?.shellPresetKey ?? null,
    shellRendererKey: override?.shellRendererKey ?? base?.shellRendererKey ?? null,
    themePresetKey: override?.themePresetKey ?? base?.themePresetKey ?? null,
    workspaceStructureKey: override?.workspaceStructureKey ?? base?.workspaceStructureKey ?? null,
    widgetSetKey: override?.widgetSetKey ?? base?.widgetSetKey ?? null,
    widgetComposition: mergeAcceleratorTenantWidgetCompositionRecords(
      base?.widgetComposition ?? null,
      override?.widgetComposition ?? null,
    ),
    documentsFilterCapabilityPresetKey: override?.documentsFilterCapabilityPresetKey ?? base?.documentsFilterCapabilityPresetKey ?? null,
    documentsFilterSystem: override?.documentsFilterSystem ?? base?.documentsFilterSystem ?? null,
    terminologyProfileKey: override?.terminologyProfileKey ?? base?.terminologyProfileKey ?? null,
    intakeMappingProfileKey: override?.intakeMappingProfileKey ?? base?.intakeMappingProfileKey ?? null,
    sourceMappingProfileKey: override?.sourceMappingProfileKey ?? base?.sourceMappingProfileKey ?? null,
    notificationPresetKey: override?.notificationPresetKey ?? base?.notificationPresetKey ?? null,
    notificationPurposeOverrides: mergeNotificationPurposeOverrides(
      base?.notificationPurposeOverrides ?? null,
      override?.notificationPurposeOverrides ?? null,
    ),
    publicRouteStyle: override?.publicRouteStyle ?? base?.publicRouteStyle ?? null,
    securityProfile: override?.securityProfile ?? base?.securityProfile ?? null,
    directoryAccessPolicy: override?.directoryAccessPolicy ?? base?.directoryAccessPolicy ?? null,
    brandName: override?.brandName ?? base?.brandName ?? null,
    brandLogoSrc: override?.brandLogoSrc ?? base?.brandLogoSrc ?? null,
    brandLogoAlt: override?.brandLogoAlt ?? base?.brandLogoAlt ?? null,
    defaultAiHighlightColor: override?.defaultAiHighlightColor ?? base?.defaultAiHighlightColor ?? null,
    rbac: override?.rbac ?? base?.rbac ?? null,
  } satisfies AcceleratorTenantProductOverrideRecord;

  return Object.values(merged).some((value) => value !== null) ? merged : null;
}

function readOverrideRecord(value: unknown): AcceleratorTenantProductOverrideRecord | null {
  const overrides = asRecord(value);
  if (!overrides) {
    return null;
  }

  return {
    enabledPages: normalizeAcceleratorWorkspacePageKeys(overrides.enabledPages),
    pageVisibilityOverrides: readPageVisibilityOverrides(overrides.pageVisibilityOverrides),
    shellPresetKey: readString(overrides.shellPresetKey) as AcceleratorTenantProductOverrideRecord["shellPresetKey"],
    shellRendererKey: normalizeFounderPortalShellRendererKey(readString(overrides.shellRendererKey)),
    themePresetKey: readString(overrides.themePresetKey) as AcceleratorTenantProductOverrideRecord["themePresetKey"],
    workspaceStructureKey: readString(overrides.workspaceStructureKey) as AcceleratorTenantProductOverrideRecord["workspaceStructureKey"],
    widgetSetKey: readString(overrides.widgetSetKey) as AcceleratorTenantProductOverrideRecord["widgetSetKey"],
    widgetComposition: readAcceleratorTenantWidgetCompositionRecord(overrides.widgetComposition),
    documentsFilterCapabilityPresetKey: readString(overrides.documentsFilterCapabilityPresetKey) as AcceleratorTenantProductOverrideRecord["documentsFilterCapabilityPresetKey"],
    documentsFilterSystem: normalizeAcceleratorDocumentsFilterSystem(overrides.documentsFilterSystem),
    terminologyProfileKey: readString(overrides.terminologyProfileKey) as AcceleratorTenantProductOverrideRecord["terminologyProfileKey"],
    intakeMappingProfileKey: readString(overrides.intakeMappingProfileKey) as AcceleratorTenantProductOverrideRecord["intakeMappingProfileKey"],
    sourceMappingProfileKey: readString(overrides.sourceMappingProfileKey) as AcceleratorTenantProductOverrideRecord["sourceMappingProfileKey"],
    notificationPresetKey: readString(overrides.notificationPresetKey) as AcceleratorTenantProductOverrideRecord["notificationPresetKey"],
    notificationPurposeOverrides: readNotificationPurposeOverrides(overrides.notificationPurposeOverrides),
    publicRouteStyle: readString(overrides.publicRouteStyle) as AcceleratorTenantProductOverrideRecord["publicRouteStyle"],
    securityProfile: readString(overrides.securityProfile) as AcceleratorTenantProductOverrideRecord["securityProfile"],
    directoryAccessPolicy: readString(overrides.directoryAccessPolicy) as AcceleratorTenantProductOverrideRecord["directoryAccessPolicy"],
    brandName: readString(overrides.brandName),
    brandLogoSrc: readString(overrides.brandLogoSrc),
    brandLogoAlt: readString(overrides.brandLogoAlt),
    defaultAiHighlightColor: readString(overrides.defaultAiHighlightColor),
    rbac: readRbacRecord(overrides.rbac),
  };
}

function readAcceleratorTenantProductConfigRecordFromValue(value: unknown) {
  const canonicalizedValue = canonicalizeAcceleratorTenantProductContainer(value).value;
  const container = asRecord(canonicalizedValue);
  const accelerator = container ? asRecord(container.accelerator) : null;
  const product = accelerator ? asRecord(accelerator.product) : null;
  if (!product) {
    return null;
  }

  return normalizeAcceleratorTenantProductConfigRecord({
    presetKey: readString(product.presetKey) as AcceleratorTenantProductConfigRecord["presetKey"],
    overrides: readOverrideRecord(product.overrides),
  } satisfies AcceleratorTenantProductConfigRecord);
}

export function humanizeAcceleratorTenantSlug(slug: string) {
  return slug
    .split(/[-_]+/g)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function readAcceleratorTenantProductConfigRecord(
  tenant: Pick<AcceleratorTenantProductTenantRow, "metadata" | "settings">,
): AcceleratorTenantProductConfigRecord | null {
  const metadataRecord = readAcceleratorTenantProductConfigRecordFromValue(tenant.metadata);
  const settingsRecord = readAcceleratorTenantProductConfigRecordFromValue(tenant.settings);

  if (!metadataRecord && !settingsRecord) {
    return null;
  }

  return {
    presetKey: settingsRecord?.presetKey ?? metadataRecord?.presetKey ?? null,
    overrides: mergeOverrides(metadataRecord?.overrides ?? null, settingsRecord?.overrides ?? null),
  };
}
