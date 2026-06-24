import { buildRuntimeCacheKey, readThroughRuntimeCache } from "@/lib/server/runtime-cache";
import {
  isMissingSupabaseRelationError,
  warnSupabaseMissingRelation,
} from "@/lib/accelerator/schema-fallback";
import { normalizeAcceleratorWorkspacePageKeys } from "@/lib/accelerator/workspace-pages";
import { normalizeAcceleratorDocumentsFilterSystem } from "./document-filter-capabilities";
import type {
  AcceleratorProductizationDbClient,
  AcceleratorTenantPreset,
} from "./schema";
import { ACCELERATOR_TENANT_PRESETS } from "./tenant-presets";

const TENANT_PRESET_REGISTRY_TTL_MS = 15 * 1000;
const TENANT_PRESET_REGISTRY_TABLE = "accelerator_tenant_preset_registry";

type AcceleratorTenantPresetRegistryRow = {
  key?: unknown;
  name?: unknown;
  enabled_pages?: unknown;
  theme_preset_key?: unknown;
  shell_preset_key?: unknown;
  workspace_structure_key?: unknown;
  widget_set_key?: unknown;
  documents_filter_capability_preset_key?: unknown;
  documents_filter_system?: unknown;
  terminology_profile_key?: unknown;
  intake_mapping_profile_key?: unknown;
  source_mapping_profile_key?: unknown;
  notification_preset_key?: unknown;
  capability_preset_key?: unknown;
  security_profile?: unknown;
  directory_access_policy?: unknown;
  description?: unknown;
  brand_logo_src?: unknown;
  brand_logo_alt?: unknown;
  default_ai_highlight_color?: unknown;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function getDefaultPresetList() {
  return Object.values(ACCELERATOR_TENANT_PRESETS);
}

const TENANT_PRESET_REGISTRY_BASE_FIELDS = [
  "key",
  "name",
  "enabled_pages",
  "theme_preset_key",
  "shell_preset_key",
  "workspace_structure_key",
  "widget_set_key",
  "documents_filter_capability_preset_key",
  "documents_filter_system",
  "terminology_profile_key",
  "intake_mapping_profile_key",
  "source_mapping_profile_key",
  "notification_preset_key",
  "capability_preset_key",
  "security_profile",
  "directory_access_policy",
  "description",
] as const;

const TENANT_PRESET_REGISTRY_BRANDING_FIELDS = [
  "brand_logo_src",
  "brand_logo_alt",
  "default_ai_highlight_color",
] as const;

function isMissingPresetRegistryBrandingColumnError(error: unknown) {
  const message = error && typeof error === "object" && "message" in error && typeof error.message === "string"
    ? error.message
    : "";

  return TENANT_PRESET_REGISTRY_BRANDING_FIELDS.some((column) => (
    message.includes(`column ${TENANT_PRESET_REGISTRY_TABLE}.${column} does not exist`)
    || message.includes(`Could not find the '${column}' column of '${TENANT_PRESET_REGISTRY_TABLE}'`)
    || message.includes(`Could not find the '${column}' column of 'public.${TENANT_PRESET_REGISTRY_TABLE}'`)
  ));
}

function normalizeAcceleratorTenantPresetRegistryRow(
  row: AcceleratorTenantPresetRegistryRow,
): AcceleratorTenantPreset | null {
  const key = readString(row.key);
  const name = readString(row.name);
  const enabledPages = normalizeAcceleratorWorkspacePageKeys(row.enabled_pages);
  const themePresetKey = readString(row.theme_preset_key);
  const shellPresetKey = readString(row.shell_preset_key);
  const workspaceStructureKey = readString(row.workspace_structure_key);
  const widgetSetKey = readString(row.widget_set_key);
  const documentsFilterCapabilityPresetKey = readString(row.documents_filter_capability_preset_key);
  const terminologyProfileKey = readString(row.terminology_profile_key);
  const intakeMappingProfileKey = readString(row.intake_mapping_profile_key);
  const sourceMappingProfileKey = readString(row.source_mapping_profile_key);
  const notificationPresetKey = readString(row.notification_preset_key);
  const capabilityPresetKey = readString(row.capability_preset_key);
  const securityProfile = readString(row.security_profile);
  const directoryAccessPolicy = readString(row.directory_access_policy);
  const description = readString(row.description);
  const brandLogoSrc = readString(row.brand_logo_src);
  const brandLogoAlt = readString(row.brand_logo_alt);
  const defaultAiHighlightColor = readString(row.default_ai_highlight_color);

  if (
    !key
    || !name
    || !enabledPages
    || !themePresetKey
    || !shellPresetKey
    || !workspaceStructureKey
    || !widgetSetKey
    || !documentsFilterCapabilityPresetKey
    || !terminologyProfileKey
    || !intakeMappingProfileKey
    || !sourceMappingProfileKey
    || !notificationPresetKey
    || !capabilityPresetKey
    || !securityProfile
    || !directoryAccessPolicy
    || !description
  ) {
    return null;
  }

  return {
    key,
    name,
    enabledPages,
    themePresetKey,
    shellPresetKey,
    workspaceStructureKey,
    widgetSetKey,
    documentsFilterCapabilityPresetKey,
    documentsFilterSystem: normalizeAcceleratorDocumentsFilterSystem(row.documents_filter_system),
    terminologyProfileKey,
    intakeMappingProfileKey,
    sourceMappingProfileKey,
    notificationPresetKey,
    capabilityPresetKey,
    securityProfile,
    directoryAccessPolicy,
    description,
    brandLogoSrc,
    brandLogoAlt,
    defaultAiHighlightColor,
  } as AcceleratorTenantPreset;
}

async function selectAcceleratorTenantPresetRegistryRows(args: {
  db: AcceleratorProductizationDbClient;
  includeBrandingFields: boolean;
}) {
  const fields = args.includeBrandingFields
    ? [...TENANT_PRESET_REGISTRY_BASE_FIELDS, ...TENANT_PRESET_REGISTRY_BRANDING_FIELDS]
    : [...TENANT_PRESET_REGISTRY_BASE_FIELDS];

  return args.db
    .from(TENANT_PRESET_REGISTRY_TABLE)
    .select(fields.join(", "))
    .eq("is_active", true)
    .order("key", { ascending: true });
}

export async function listAcceleratorTenantPresetsFromDb(args: {
  db: AcceleratorProductizationDbClient;
}): Promise<readonly AcceleratorTenantPreset[]> {
  return readThroughRuntimeCache(
    buildRuntimeCacheKey(["accelerator-tenant-preset-registry"]),
    TENANT_PRESET_REGISTRY_TTL_MS,
    async () => {
      let { data, error } = await selectAcceleratorTenantPresetRegistryRows({
        db: args.db,
        includeBrandingFields: true,
      });

      if (error && isMissingPresetRegistryBrandingColumnError(error)) {
        const legacyWarning = typeof error === "object" && error && "message" in error && typeof error.message === "string"
          ? error.message
          : error;
        console.warn(
          `[accelerator] Missing branding columns on "${TENANT_PRESET_REGISTRY_TABLE}". Falling back to legacy preset rows without branding defaults.`,
          legacyWarning,
        );
        ({ data, error } = await selectAcceleratorTenantPresetRegistryRows({
          db: args.db,
          includeBrandingFields: false,
        }));
      }

      if (error) {
        if (isMissingSupabaseRelationError(error, TENANT_PRESET_REGISTRY_TABLE)) {
          warnSupabaseMissingRelation({
            error,
            table: TENANT_PRESET_REGISTRY_TABLE,
            fallback: "built-in accelerator tenant presets",
          });
        } else {
          console.error("[accelerator-productization] preset registry load error:", error);
        }

        return getDefaultPresetList();
      }

      if (!Array.isArray(data) || data.length === 0) {
        return getDefaultPresetList();
      }

      const presets = data
        .map((row) => normalizeAcceleratorTenantPresetRegistryRow(row as AcceleratorTenantPresetRegistryRow))
        .filter((row): row is AcceleratorTenantPreset => row !== null);

      return presets.length > 0 ? presets : getDefaultPresetList();
    },
  );
}

export async function loadAcceleratorTenantPresetFromDb(args: {
  db: AcceleratorProductizationDbClient;
  key: string | null | undefined;
}): Promise<AcceleratorTenantPreset | null> {
  const key = readString(args.key);
  if (!key) {
    return null;
  }

  const presets = await listAcceleratorTenantPresetsFromDb({
    db: args.db,
  });

  return presets.find((preset) => preset.key === key) ?? null;
}
