type AcceleratorAiHighlightContext = {
  configuredColor?: unknown;
  defaultColor?: unknown;
};

export type AcceleratorAiHighlightTokens = {
  accent: string;
  accentBorder: string;
  accentSoft: string;
  accentText: string;
};

export const DEFAULT_ACCELERATOR_AI_HIGHLIGHT = "#5B3FCC";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function expandShortHex(value: string) {
  const normalized = value.toUpperCase();
  if (/^#[0-9A-F]{6}$/.test(normalized)) {
    return normalized;
  }
  if (!/^#[0-9A-F]{3}$/.test(normalized)) {
    return null;
  }

  return `#${normalized.slice(1).split("").map((segment) => `${segment}${segment}`).join("")}`;
}

function hexToRgb(value: string) {
  return {
    red: Number.parseInt(value.slice(1, 3), 16),
    green: Number.parseInt(value.slice(3, 5), 16),
    blue: Number.parseInt(value.slice(5, 7), 16),
  };
}

function toHex(channel: number) {
  return Math.round(Math.max(0, Math.min(255, channel))).toString(16).padStart(2, "0").toUpperCase();
}

function mixHexColors(left: string, right: string, rightWeight: number) {
  const safeRightWeight = Math.max(0, Math.min(1, rightWeight));
  const leftWeight = 1 - safeRightWeight;
  const leftRgb = hexToRgb(left);
  const rightRgb = hexToRgb(right);

  return `#${toHex((leftRgb.red * leftWeight) + (rightRgb.red * safeRightWeight))}${toHex((leftRgb.green * leftWeight) + (rightRgb.green * safeRightWeight))}${toHex((leftRgb.blue * leftWeight) + (rightRgb.blue * safeRightWeight))}`;
}

function srgbToLinear(channel: number) {
  const normalized = channel / 255;
  return normalized <= 0.04045
    ? normalized / 12.92
    : Math.pow((normalized + 0.055) / 1.055, 2.4);
}

function relativeLuminance(value: string) {
  const { red, green, blue } = hexToRgb(value);
  return (0.2126 * srgbToLinear(red))
    + (0.7152 * srgbToLinear(green))
    + (0.0722 * srgbToLinear(blue));
}

function contrastRatio(left: string, right: string) {
  const leftLuminance = relativeLuminance(left);
  const rightLuminance = relativeLuminance(right);
  const lighter = Math.max(leftLuminance, rightLuminance);
  const darker = Math.min(leftLuminance, rightLuminance);
  return (lighter + 0.05) / (darker + 0.05);
}

export function normalizeAcceleratorAiHighlightColor(value: unknown) {
  const normalized = readString(value);
  if (!normalized) return null;
  return expandShortHex(normalized.startsWith("#") ? normalized : `#${normalized}`);
}

export function resolveAcceleratorTenantAiHighlightColor(args: AcceleratorAiHighlightContext) {
  const configuredColor = normalizeAcceleratorAiHighlightColor(args.configuredColor);
  if (configuredColor) {
    return configuredColor;
  }

  const defaultColor = normalizeAcceleratorAiHighlightColor(args.defaultColor);
  if (defaultColor) {
    return defaultColor;
  }

  return null;
}

export function resolveAcceleratorAiHighlightTokens(args: AcceleratorAiHighlightContext & {
  fallbackAccent?: string | null;
}): AcceleratorAiHighlightTokens {
  const accent = resolveAcceleratorTenantAiHighlightColor(args)
    ?? normalizeAcceleratorAiHighlightColor(args.fallbackAccent)
    ?? DEFAULT_ACCELERATOR_AI_HIGHLIGHT;
  const whiteContrast = contrastRatio(accent, "#FFFFFF");
  const inkContrast = contrastRatio(accent, "#0A1331");

  return {
    accent,
    accentBorder: mixHexColors(accent, "#FFFFFF", 0.82),
    accentSoft: mixHexColors(accent, "#FFFFFF", 0.9),
    accentText: whiteContrast >= inkContrast ? "#FFFFFF" : "#0A1331",
  };
}

export function buildAcceleratorAiHighlightCssVariables(tokens: AcceleratorAiHighlightTokens) {
  return {
    "--color-ai-highlight-accent": tokens.accent,
    "--color-ai-highlight-border": tokens.accentBorder,
    "--color-ai-highlight-soft": tokens.accentSoft,
    "--color-ai-highlight-text": tokens.accentText,
  } as const;
}
