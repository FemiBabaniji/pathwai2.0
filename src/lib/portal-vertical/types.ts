export const TENANT_VERTICAL_PRESETS = [
  "generic",
  "hospitality",
  "immigration",
  "accelerator",
] as const;

export const PORTAL_VERTICALS = [
  "hospitality",
  "accelerator",
  "immigration",
] as const;

export type TenantVerticalPreset = (typeof TENANT_VERTICAL_PRESETS)[number];
export type PortalVertical = (typeof PORTAL_VERTICALS)[number];

export function isTenantVerticalPreset(value: unknown): value is TenantVerticalPreset {
  return typeof value === "string" && TENANT_VERTICAL_PRESETS.includes(value as TenantVerticalPreset);
}

export function isPortalVertical(value: unknown): value is PortalVertical {
  return typeof value === "string" && PORTAL_VERTICALS.includes(value as PortalVertical);
}

export function normalizeTenantVerticalPreset(value: unknown): TenantVerticalPreset {
  return isTenantVerticalPreset(value) ? value : "generic";
}

export function parsePortalVertical(value: unknown, path = "vertical"): PortalVertical {
  if (!isPortalVertical(value)) {
    throw new Error(`Unknown portal vertical at ${path}`);
  }

  return value;
}
