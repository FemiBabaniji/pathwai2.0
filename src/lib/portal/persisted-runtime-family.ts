import { isNonArrayRecord } from "@/lib/shared/type-guards";
import type { PortalRuntimeFamily } from "./runtime-family";

export function isPortalRuntimeFamily(value: unknown): value is PortalRuntimeFamily {
  return value === "hospitality" || value === "accelerator" || value === "immigration";
}

export function isAcceleratorFamilyRuntimeFamily(
  value: PortalRuntimeFamily | null | undefined,
): value is Extract<PortalRuntimeFamily, "accelerator" | "immigration"> {
  return value === "accelerator" || value === "immigration";
}

export function readExplicitPersistedPortalStateRuntimeFamily(value: unknown): PortalRuntimeFamily | null {
  if (!isNonArrayRecord(value)) {
    return null;
  }

  return isPortalRuntimeFamily(value.runtimeFamily) ? value.runtimeFamily : null;
}

export function readPersistedPortalStatePublishedAt(value: unknown): string | null {
  if (!isNonArrayRecord(value)) {
    return null;
  }

  return typeof value.publishedAt === "string" && value.publishedAt.trim().length > 0
    ? value.publishedAt.trim()
    : null;
}

export function readPersistedPortalStateRuntimeFamily(value: unknown): PortalRuntimeFamily | null {
  return readExplicitPersistedPortalStateRuntimeFamily(value);
}
