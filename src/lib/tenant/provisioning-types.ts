import type { AcceleratorTenantPresetKey } from "@/lib/accelerator/productization";
import {
  isAcceleratorTenantPresetKey,
  isImmigrationWorkspaceAcceleratorPresetKey,
  normalizeAcceleratorTenantPresetKey,
  readAcceleratorTenantProductConfigRecord,
} from "@/lib/accelerator/productization";
import {
  normalizeTenantVerticalPreset,
  type TenantVerticalPreset,
} from "@/lib/portal-vertical/types";

export const TENANT_PROVISIONING_TYPES = [
  "generic",
  "hospitality",
  "immigration",
  "accelerator",
  "immigration_workspace",
] as const;

export type TenantProvisioningType = (typeof TENANT_PROVISIONING_TYPES)[number];

export type TenantProvisioningIntent = {
  provisioningType: TenantProvisioningType;
  verticalPreset: TenantVerticalPreset;
  acceleratorProductPreset: AcceleratorTenantPresetKey | null;
};

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readRequestedAcceleratorProductPreset(value: unknown) {
  const presetKey = normalizeAcceleratorTenantPresetKey(readString(value));
  return isAcceleratorTenantPresetKey(presetKey) ? presetKey : null;
}

export function isTenantProvisioningType(value: unknown): value is TenantProvisioningType {
  return typeof value === "string" && TENANT_PROVISIONING_TYPES.includes(value as TenantProvisioningType);
}

export function normalizeTenantProvisioningType(value: unknown): TenantProvisioningType {
  if (isTenantProvisioningType(value)) {
    return value;
  }

  return isTenantProvisioningType(normalizeTenantVerticalPreset(value))
    ? normalizeTenantVerticalPreset(value)
    : "generic";
}

export function resolveTenantVerticalPresetForProvisioningType(
  provisioningType: TenantProvisioningType,
): TenantVerticalPreset {
  return provisioningType === "immigration_workspace" ? "immigration" : provisioningType;
}

export function usesAcceleratorProductizationForProvisioningType(
  provisioningType: TenantProvisioningType,
) {
  return provisioningType === "accelerator" || provisioningType === "immigration_workspace";
}

export function getTenantProvisioningTypeLabel(provisioningType: TenantProvisioningType) {
  return provisioningType === "generic"
    ? "Generic"
    : provisioningType === "hospitality"
      ? "Hospitality"
      : provisioningType === "immigration"
        ? "Immigration"
        : provisioningType === "accelerator"
          ? "Accelerator"
          : "Immigration Workspace";
}

export function resolveTenantProvisioningIntent(args: {
  provisioningType?: unknown;
  verticalPreset?: unknown;
  acceleratorProductPreset?: unknown;
}): TenantProvisioningIntent {
  const requestedProvisioningType = isTenantProvisioningType(args.provisioningType)
    ? args.provisioningType
    : null;
  const requestedAcceleratorProductPreset = readRequestedAcceleratorProductPreset(args.acceleratorProductPreset);
  const requestedImmigrationWorkspacePreset = isImmigrationWorkspaceAcceleratorPresetKey(requestedAcceleratorProductPreset);

  if (requestedProvisioningType === "immigration_workspace" || requestedImmigrationWorkspacePreset) {
    return {
      provisioningType: "immigration_workspace",
      verticalPreset: "immigration",
      acceleratorProductPreset: "immigration_workspace_accelerator_v1",
    };
  }

  if (requestedProvisioningType) {
    return {
      provisioningType: requestedProvisioningType,
      verticalPreset: resolveTenantVerticalPresetForProvisioningType(requestedProvisioningType),
      acceleratorProductPreset: usesAcceleratorProductizationForProvisioningType(requestedProvisioningType)
        ? requestedAcceleratorProductPreset
        : null,
    };
  }

  const verticalPreset = normalizeTenantVerticalPreset(args.verticalPreset);
  return {
    provisioningType: verticalPreset,
    verticalPreset,
    acceleratorProductPreset: verticalPreset === "accelerator"
      ? requestedAcceleratorProductPreset
      : null,
  };
}

export function resolveTenantProvisioningTypeFromTenant(args: {
  metadata?: unknown;
  settings?: unknown;
}) : TenantProvisioningType {
  const metadata = asRecord(args.metadata);
  const explicitProvisioningType = readString(metadata?.provisioningType);
  if (isTenantProvisioningType(explicitProvisioningType)) {
    return explicitProvisioningType;
  }

  const productConfig = readAcceleratorTenantProductConfigRecord({
    metadata: metadata ?? null,
    settings: asRecord(args.settings) ?? null,
  });
  if (isImmigrationWorkspaceAcceleratorPresetKey(productConfig?.presetKey ?? null)) {
    return "immigration_workspace";
  }

  return normalizeTenantProvisioningType(metadata?.vertical);
}

export function resolveTenantIdentityVerticalPreset(args: {
  metadata?: unknown;
  settings?: unknown;
}): TenantVerticalPreset {
  return resolveTenantVerticalPresetForProvisioningType(
    resolveTenantProvisioningTypeFromTenant(args),
  );
}

export function resolveTenantWorkspaceVerticalPreset(args: {
  metadata?: unknown;
  settings?: unknown;
}): TenantVerticalPreset {
  const provisioningType = resolveTenantProvisioningTypeFromTenant(args);
  return usesAcceleratorProductizationForProvisioningType(provisioningType)
    ? "accelerator"
    : resolveTenantVerticalPresetForProvisioningType(provisioningType);
}
