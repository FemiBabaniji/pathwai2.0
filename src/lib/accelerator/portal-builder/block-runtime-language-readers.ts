import type { PortalBlockDataMappingMode, PortalBlockRuntimeKind } from "./block-runtime-language";

export function readMappingMode(value: unknown): PortalBlockDataMappingMode | undefined {
  return value === "ai_enriched" || value === "direct" ? value : undefined;
}

export function readRuntimeKind(value: unknown): PortalBlockRuntimeKind | undefined {
  return value === "action_workflow" || value === "descriptive_read_model" ? value : undefined;
}

export function readStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && item.length > 0)
    : [];
}
