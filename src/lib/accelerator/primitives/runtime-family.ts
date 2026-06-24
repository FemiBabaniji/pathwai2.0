export type AcceleratorRuntimeFamily = "accelerator" | "immigration";

export const DEFAULT_ACCELERATOR_RUNTIME_FAMILY: AcceleratorRuntimeFamily = "accelerator";

export function normalizeAcceleratorRuntimeFamily(value: string | null | undefined): AcceleratorRuntimeFamily {
  return value === "immigration" ? "immigration" : DEFAULT_ACCELERATOR_RUNTIME_FAMILY;
}

export function buildAcceleratorRuntimeFamilyResourceKey(args: {
  runtimeFamily?: AcceleratorRuntimeFamily | string | null;
  resourceId: string;
  tenantId: string;
  portalId?: string | null;
  resourceKey?: string | null;
}) {
  return [
    normalizeAcceleratorRuntimeFamily(args.runtimeFamily),
    args.resourceId,
    args.tenantId,
    args.portalId ?? "global",
    args.resourceKey ?? "default",
  ].join(":");
}

export function buildAcceleratorRuntimeFamilyCacheTag(args: {
  runtimeFamily?: AcceleratorRuntimeFamily | string | null;
  tag: string;
}) {
  return `${normalizeAcceleratorRuntimeFamily(args.runtimeFamily)}:${args.tag}`;
}

export function assertAcceleratorRuntimeFamilyRawAccess(args: {
  readerRuntimeFamily?: AcceleratorRuntimeFamily | string | null;
  resourceRuntimeFamily?: AcceleratorRuntimeFamily | string | null;
  exposesRawContent: boolean;
  allowCrossRuntimeRaw?: boolean | null;
}) {
  const reader = normalizeAcceleratorRuntimeFamily(args.readerRuntimeFamily);
  const resource = normalizeAcceleratorRuntimeFamily(args.resourceRuntimeFamily);
  if (!args.exposesRawContent || reader === resource || args.allowCrossRuntimeRaw) {
    return { allowed: true as const, readerRuntimeFamily: reader, resourceRuntimeFamily: resource };
  }

  return {
    allowed: false as const,
    readerRuntimeFamily: reader,
    resourceRuntimeFamily: resource,
    reason: "cross_runtime_raw_access_denied",
  };
}
