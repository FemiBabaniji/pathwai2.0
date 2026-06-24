// Portal branding — per-template theme tokens that drive the customer-facing
// portal's appearance. Tenants set defaults on tenants.settings.branding;
// templates override via portal_templates.branding.

export type FontKey =
  | "inter"
  | "dm-sans"
  | "merriweather"
  | "canela"
  | "system";

export type RadiusKey = "tight" | "normal" | "loose";
export type DensityKey = "tight" | "normal" | "loose";

export type PortalBrandingColors = {
  accent: string;
  surface: string;
  background: string;
  text: string;
};

export type PortalBranding = {
  logoUrl: string | null;
  customerLogoUrl: string | null;
  colors: PortalBrandingColors;
  fonts: { heading: FontKey; body: FontKey };
  radius: RadiusKey;
  density: DensityKey;
};

export const DEFAULT_PORTAL_BRANDING: PortalBranding = {
  logoUrl: null,
  customerLogoUrl: null,
  colors: {
    accent: "#2c2c2a",
    surface: "#ffffff",
    background: "#f5f4ef",
    text: "#2c2c2a",
  },
  fonts: { heading: "canela", body: "dm-sans" },
  radius: "normal",
  density: "normal",
};

export const BRANDING_ACCENT_SWATCHES = [
  "#2c2c2a",
  "#3a5a6b",
  "#7a5610",
  "#1f6d38",
  "#4c3a9f",
  "#9c3d3d",
];

export const BRANDING_SURFACE_SWATCHES = [
  "#ffffff",
  "#faf8f2",
  "#f5f4ef",
  "#efe6d8",
  "#1f1f23",
  "#2c2c2a",
];

export const BRANDING_BACKGROUND_SWATCHES = [
  "#ffffff",
  "#faf8f2",
  "#f5f4ef",
  "#efe6d8",
  "#e6dfd4",
  "#1f1f23",
];

export const BRANDING_TEXT_SWATCHES = [
  "#17171b",
  "#2c2c2a",
  "#3a3a36",
  "#5f5e5a",
  "#fafaf8",
  "#ffffff",
];

export const FONT_LABELS: Record<FontKey, { label: string; stack: string }> = {
  inter: {
    label: "Inter",
    stack: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },
  "dm-sans": {
    label: "DM Sans",
    stack: "'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },
  merriweather: {
    label: "Merriweather",
    stack: "Merriweather, Georgia, 'Times New Roman', serif",
  },
  canela: {
    label: "Canela",
    stack: "Canela, 'Playfair Display', Georgia, serif",
  },
  system: {
    label: "System",
    stack: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },
};

const RADIUS_VALUES: Record<RadiusKey, string> = {
  tight: "4px",
  normal: "10px",
  loose: "18px",
};

const DENSITY_SCALE: Record<DensityKey, number> = {
  tight: 0.85,
  normal: 1,
  loose: 1.15,
};

function asBrandingRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

export function mergeBranding(
  base: PortalBranding,
  value: unknown,
): PortalBranding {
  const obj = asBrandingRecord(value);
  if (!obj) {
    return base;
  }

  const colors = asBrandingRecord(obj.colors) ?? {};
  const fonts = asBrandingRecord(obj.fonts) ?? {};

  const pickColor = (key: keyof PortalBrandingColors) => {
    const candidate = colors[key];
    if (typeof candidate === "string" && /^#([0-9a-f]{3}){1,2}$/i.test(candidate)) {
      return candidate;
    }
    return base.colors[key];
  };

  const pickFont = (key: "heading" | "body"): FontKey => {
    const candidate = fonts[key];
    if (typeof candidate === "string" && candidate in FONT_LABELS) {
      return candidate as FontKey;
    }
    return base.fonts[key];
  };

  const pickRadius = (): RadiusKey => {
    if (obj.radius === "tight" || obj.radius === "normal" || obj.radius === "loose") {
      return obj.radius;
    }
    return base.radius;
  };

  const pickDensity = (): DensityKey => {
    if (obj.density === "tight" || obj.density === "normal" || obj.density === "loose") {
      return obj.density;
    }
    return base.density;
  };

  return {
    logoUrl: typeof obj.logoUrl === "string" && obj.logoUrl.trim() ? obj.logoUrl : base.logoUrl,
    customerLogoUrl: typeof obj.customerLogoUrl === "string" && obj.customerLogoUrl.trim() ? obj.customerLogoUrl : base.customerLogoUrl,
    colors: {
      accent: pickColor("accent"),
      surface: pickColor("surface"),
      background: pickColor("background"),
      text: pickColor("text"),
    },
    fonts: {
      heading: pickFont("heading"),
      body: pickFont("body"),
    },
    radius: pickRadius(),
    density: pickDensity(),
  };
}

export function sanitizeBranding(value: unknown): PortalBranding {
  return mergeBranding(DEFAULT_PORTAL_BRANDING, value);
}

export function resolveBranding(...values: unknown[]): PortalBranding {
  return values.reduce<PortalBranding>(
    (resolved, value) => mergeBranding(resolved, value),
    DEFAULT_PORTAL_BRANDING,
  );
}

export function readTenantBranding(settings: unknown): unknown {
  const tenantSettings = asBrandingRecord(settings);
  if (!tenantSettings) {
    return null;
  }

  const branding = tenantSettings.branding;
  return asBrandingRecord(branding) ?? null;
}

export function brandingToCssVars(branding: PortalBranding): Record<string, string> {
  return {
    "--portal-accent": branding.colors.accent,
    "--portal-surface": branding.colors.surface,
    "--portal-background": branding.colors.background,
    "--portal-text": branding.colors.text,
    "--portal-font-heading": FONT_LABELS[branding.fonts.heading].stack,
    "--portal-font-body": FONT_LABELS[branding.fonts.body].stack,
    "--portal-radius": RADIUS_VALUES[branding.radius],
    "--portal-density": String(DENSITY_SCALE[branding.density]),
  };
}
