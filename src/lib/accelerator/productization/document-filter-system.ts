import {
  resolveFounderPortalSurfaceContract,
  type FounderPortalSurfaceConfigInput,
} from "./founder-surface-contract";
import {
  DOCUMENT_FILTER_CAPABILITY_PRESETS,
  getAcceleratorDocumentFilterCapabilityPreset,
  getDefaultAcceleratorDocumentFilterDefinition,
  humanizeFilterId,
  isAcceleratorDocumentFilterCapabilityId,
  type AcceleratorDocumentFilterCapabilityId,
  type AcceleratorDocumentFilterDefinition,
  type AcceleratorDocumentsFilterCapabilityPresetKey,
  type AcceleratorDocumentsFilterSystem,
} from "./document-filter-types";

function hasOwn(value: Record<string, unknown>, key: string) {
  return Object.prototype.hasOwnProperty.call(value, key);
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readStringArray(value: unknown) {
  return Array.isArray(value)
    ? value.map((entry) => readString(entry)).filter((entry): entry is string => entry !== null)
    : [];
}

function uniqueStrings(values: ReadonlyArray<string>) {
  const seen = new Set<string>();
  return values.filter((value) => {
    const normalized = value.toLowerCase();
    if (seen.has(normalized)) {
      return false;
    }

    seen.add(normalized);
    return true;
  });
}

function normalizeLowercaseStrings(values: ReadonlyArray<string>) {
  return uniqueStrings(values.map((value) => value.toLowerCase()));
}

function readDefinitionStringArray(
  entry: Record<string, unknown>,
  key: keyof Pick<AcceleratorDocumentFilterDefinition, "indexTerms" | "previewKinds" | "documentClassifications" | "portalGroups" | "contentOrigins" | "extensions" | "kinds">,
  fallback: readonly string[] | undefined,
  normalize: (values: ReadonlyArray<string>) => readonly string[] = uniqueStrings,
) {
  if (!hasOwn(entry, key)) {
    return fallback ? Array.from(fallback) : [];
  }

  return normalize(readStringArray(entry[key]));
}

function readDefinitionCapabilityIds(
  entry: Record<string, unknown>,
  fallback: readonly AcceleratorDocumentFilterCapabilityId[] | undefined,
) {
  if (!hasOwn(entry, "matchAnyOfCapabilityIds")) {
    return fallback ? Array.from(fallback) : [];
  }

  return Array.from(normalizeAcceleratorDocumentFilterCapabilityIds(readStringArray(entry.matchAnyOfCapabilityIds)));
}

function resolveCapabilityPresetKeyFromConfig(config: {
  documentsFilterCapabilityPresetKey?: AcceleratorDocumentsFilterCapabilityPresetKey | null;
  presetKey?: string | null;
  shellPresetKey?: string | null;
  runtimeFamily?: "accelerator" | "immigration" | null;
  widgetSetKey?: string | null;
  workspaceStructureKey?: string | null;
} | null | undefined): AcceleratorDocumentsFilterCapabilityPresetKey {
  if (config?.documentsFilterCapabilityPresetKey) {
    return config.documentsFilterCapabilityPresetKey;
  }

  return resolveFounderPortalSurfaceContract(
    config as FounderPortalSurfaceConfigInput | null | undefined,
  ).documentsFilterCapabilityPresetKey;
}

export function normalizeAcceleratorDocumentFilterCapabilityIds(
  filterIds: ReadonlyArray<AcceleratorDocumentFilterCapabilityId | string | null | undefined>,
): readonly AcceleratorDocumentFilterCapabilityId[] {
  const normalized = filterIds.filter((value): value is AcceleratorDocumentFilterCapabilityId => (
    typeof value === "string" && isAcceleratorDocumentFilterCapabilityId(value)
  ));

  if (normalized.length === 0) {
    return DOCUMENT_FILTER_CAPABILITY_PRESETS.founder_portfolio_default_v1.enabledFilterIds;
  }

  return Array.from(new Set(normalized));
}

export function buildAcceleratorDocumentsFilterSystemFromPresetKey(
  key: AcceleratorDocumentsFilterCapabilityPresetKey | null | undefined,
): AcceleratorDocumentsFilterSystem {
  const preset = getAcceleratorDocumentFilterCapabilityPreset(key)
    ?? DOCUMENT_FILTER_CAPABILITY_PRESETS.founder_portfolio_default_v1;

  return {
    filters: preset.enabledFilterIds
      .map((id) => getDefaultAcceleratorDocumentFilterDefinition(id))
      .filter((definition): definition is AcceleratorDocumentFilterDefinition => definition !== null),
  };
}

export function normalizeAcceleratorDocumentsFilterSystem(
  value: unknown,
): AcceleratorDocumentsFilterSystem | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const filtersValue = (value as { filters?: unknown }).filters;
  if (!Array.isArray(filtersValue)) {
    return null;
  }

  const filters = filtersValue
    .map((rawEntry): AcceleratorDocumentFilterDefinition | null => {
      if (!rawEntry || typeof rawEntry !== "object" || Array.isArray(rawEntry)) {
        return null;
      }

      const entry = rawEntry as Record<string, unknown>;
      const id = readString(entry.id);
      if (!id) {
        return null;
      }

      const fallback = getDefaultAcceleratorDocumentFilterDefinition(id);
      const label = readString(entry.label) ?? fallback?.label ?? humanizeFilterId(id);
      const description = readString(entry.description) ?? fallback?.description ?? null;
      const indexTerms = readDefinitionStringArray(entry, "indexTerms", fallback?.indexTerms);
      const matchAll = hasOwn(entry, "matchAll") ? Boolean(entry.matchAll) : Boolean(fallback?.matchAll);
      const matchAnyOfCapabilityIds = readDefinitionCapabilityIds(entry, fallback?.matchAnyOfCapabilityIds);
      const previewKinds = readDefinitionStringArray(entry, "previewKinds", fallback?.previewKinds, normalizeLowercaseStrings);
      const documentClassifications = readDefinitionStringArray(entry, "documentClassifications", fallback?.documentClassifications, normalizeLowercaseStrings);
      const portalGroups = readDefinitionStringArray(entry, "portalGroups", fallback?.portalGroups, normalizeLowercaseStrings);
      const contentOrigins = readDefinitionStringArray(entry, "contentOrigins", fallback?.contentOrigins, normalizeLowercaseStrings);
      const extensions = readDefinitionStringArray(entry, "extensions", fallback?.extensions, normalizeLowercaseStrings);
      const kinds = readDefinitionStringArray(entry, "kinds", fallback?.kinds, normalizeLowercaseStrings);
      const hasRule = matchAll || matchAnyOfCapabilityIds.length > 0 || previewKinds.length > 0 || documentClassifications.length > 0 || portalGroups.length > 0 || contentOrigins.length > 0 || extensions.length > 0 || kinds.length > 0;

      return hasRule
        ? { id, label, description, indexTerms, matchAll, matchAnyOfCapabilityIds, previewKinds, documentClassifications, portalGroups, contentOrigins, extensions, kinds }
        : null;
    })
    .filter((entry): entry is AcceleratorDocumentFilterDefinition => entry !== null);

  return filters.length > 0 ? { filters } : null;
}

export function resolveAcceleratorDocumentFilterCapabilityIdsFromConfig(config: {
  documentsFilterCapabilityPresetKey?: AcceleratorDocumentsFilterCapabilityPresetKey | null;
  presetKey?: string | null;
  shellPresetKey?: string | null;
  runtimeFamily?: "accelerator" | "immigration" | null;
  widgetSetKey?: string | null;
  workspaceStructureKey?: string | null;
} | null | undefined): readonly AcceleratorDocumentFilterCapabilityId[] {
  const presetKey = resolveCapabilityPresetKeyFromConfig(config);
  return DOCUMENT_FILTER_CAPABILITY_PRESETS[presetKey].enabledFilterIds;
}

export function resolveAcceleratorDocumentsFilterSystemFromConfig(config: {
  documentsFilterCapabilityPresetKey?: AcceleratorDocumentsFilterCapabilityPresetKey | null;
  documentsFilterSystem?: AcceleratorDocumentsFilterSystem | null;
  presetKey?: string | null;
  shellPresetKey?: string | null;
  runtimeFamily?: "accelerator" | "immigration" | null;
  widgetSetKey?: string | null;
  workspaceStructureKey?: string | null;
} | null | undefined): AcceleratorDocumentsFilterSystem {
  const normalizedSystem = normalizeAcceleratorDocumentsFilterSystem(config?.documentsFilterSystem);
  if (normalizedSystem?.filters.length) {
    return normalizedSystem;
  }

  return buildAcceleratorDocumentsFilterSystemFromPresetKey(resolveCapabilityPresetKeyFromConfig(config));
}
