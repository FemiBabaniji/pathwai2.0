import type { ResolvedAcceleratorTenantProductConfig } from "@/lib/accelerator/productization";
import {
  resolveFounderPortalRuntimeFamily,
} from "@/lib/accelerator/productization";
import {
  parseAcceleratorPublishedSnapshot,
  type AcceleratorPublishedSnapshot,
} from "@/lib/accelerator/published-snapshot";
import { isNonArrayRecord } from "@/lib/shared/type-guards";

type AcceleratorPublishedSnapshotRuntimeFamily = AcceleratorPublishedSnapshot["runtimeFamily"];
type LegacyAcceleratorPublishedSnapshotCompatOptions = {
  fallbackProductConfig?: ResolvedAcceleratorTenantProductConfig | null;
};

function inferLegacyAcceleratorPublishedSnapshotRuntimeFamily(
  value: unknown,
  options?: LegacyAcceleratorPublishedSnapshotCompatOptions,
): AcceleratorPublishedSnapshotRuntimeFamily | null {
  if (!isNonArrayRecord(value) || value.vertical !== "accelerator") {
    return null;
  }

  if (value.runtimeFamily === "accelerator" || value.runtimeFamily === "immigration") {
    return value.runtimeFamily;
  }

  const template = isNonArrayRecord(value.template) ? value.template : null;
  const productConfig = isNonArrayRecord(template?.productConfig) ? template.productConfig : null;
  const presetKey = typeof productConfig?.presetKey === "string"
    ? productConfig.presetKey
    : options?.fallbackProductConfig?.presetKey ?? null;

  if (presetKey) {
    return resolveFounderPortalRuntimeFamily({
      presetKey: presetKey as ResolvedAcceleratorTenantProductConfig["presetKey"],
    });
  }

  const portalDataPack = isNonArrayRecord(value.portalDataPack)
    ? value.portalDataPack
    : value.acceleratorDataPack;

  if (template && isNonArrayRecord(portalDataPack) && isNonArrayRecord(value.acceleratorPresentation)) {
    return "accelerator";
  }

  return null;
}

function normalizeLegacyAcceleratorPublishedSnapshotContract(
  value: unknown,
  options?: LegacyAcceleratorPublishedSnapshotCompatOptions,
): unknown {
  if (!isNonArrayRecord(value)) {
    return value;
  }

  const runtimeFamily = inferLegacyAcceleratorPublishedSnapshotRuntimeFamily(value, options);
  if (!runtimeFamily) {
    return value;
  }

  return {
    ...value,
    runtimeFamily,
  };
}

export function applyLegacyAcceleratorPublishedSnapshotCompatibility(
  snapshot: AcceleratorPublishedSnapshot,
  options?: LegacyAcceleratorPublishedSnapshotCompatOptions,
): AcceleratorPublishedSnapshot {
  if (snapshot.template.productConfig) {
    return snapshot;
  }

  const productConfig = options?.fallbackProductConfig ?? null;
  if (!productConfig) {
    return snapshot;
  }

  return {
    ...snapshot,
    template: {
      ...snapshot.template,
      productConfig,
    },
  };
}

export function parseLegacyCompatibleAcceleratorPublishedSnapshot(
  value: unknown,
  options?: LegacyAcceleratorPublishedSnapshotCompatOptions,
): AcceleratorPublishedSnapshot | null {
  const normalizedValue = normalizeLegacyAcceleratorPublishedSnapshotContract(value, options);
  const parsed = parseAcceleratorPublishedSnapshot(normalizedValue);
  return parsed ? applyLegacyAcceleratorPublishedSnapshotCompatibility(parsed, options) : null;
}
