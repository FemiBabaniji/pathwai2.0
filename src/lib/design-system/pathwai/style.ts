import type { CSSProperties } from "react";
import { typographyReferenceTokens } from "../typography/tokens";

export type PathwaiButtonColorway = "accent" | "surface" | "dark" | "inverse";
export type PathwaiButtonSize = "compact" | "default" | "prominent";
export type PathwaiTagTone = "accent" | "success" | "warning" | "neutral";
export type PathwaiDensity = "comfortable" | "compact" | "table" | "mobile";
export type PathwaiFrameTone =
  | "canvas"
  | "surface"
  | "soft"
  | "muted"
  | "dark"
  | "accentSoft"
  | "successSoft"
  | "warningSoft";

type PathwaiColorway = {
  background: string;
  border: string;
  color: string;
};

type PathwaiColorwayOverrides = Partial<PathwaiColorway>;

type PathwaiButtonSizeToken = {
  gap: number;
  minHeight: number;
  paddingX: string;
  paddingY: string;
};

type PathwaiDensityToken = {
  gap: number;
  paddingX: number;
  paddingY: number;
  controlMinHeight: number;
};

export type PathwaiStyle = {
  palette: {
    canvas: string;
    canvasShade: string;
    surface: string;
    surfaceSoft: string;
    surfaceMuted: string;
    surfaceDark: string;
    text: string;
    textMuted: string;
    textSoft: string;
    border: string;
    borderStrong: string;
    lavender: string;
    lavenderSoft: string;
    plum: string;
    plumSoft: string;
    green: string;
    greenSoft: string;
    sage: string;
    sageSoft: string;
    amber: string;
    amberSoft: string;
  };
  font: {
    sans: string;
    display: string;
    mono: string;
    featureSans: string;
    featureMono: string;
  };
  radius: {
    tight: number;
    control: number;
    panel: number;
    card: number;
    badge: number;
    button: number;
  };
  border: {
    subtle: string;
    strong: string;
    inverse: string;
  };
  divider: {
    subtle: string;
    strong: string;
    accent: string;
    weight: number;
  };
  shadow: {
    hairlineInset: string;
    hairline: string;
    panel: string;
    mutedInset: string;
  };
  spacing: {
    xxs: number;
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
    xxl: number;
    xxxl: number;
    section: number;
    page: number;
  };
  layout: {
    pageMaxWidth: string;
    contentMaxWidth: string;
    railWidth: string;
    railWideWidth: string;
  };
  control: {
    inputMinHeight: number;
    buttonMinHeight: number;
    pillMinHeight: number;
    toolbarMinHeight: number;
  };
  density: Record<PathwaiDensity, PathwaiDensityToken>;
  button: {
    colorways: Record<PathwaiButtonColorway, PathwaiColorway>;
    sizes: Record<PathwaiButtonSize, PathwaiButtonSizeToken>;
  };
  tag: {
    paddingY: string;
    paddingX: string;
    gap: number;
    tones: Record<PathwaiTagTone, PathwaiColorway>;
  };
  kicker: {
    lineWidth: number;
    gap: number;
    lineColor: string;
  };
};

export type PathwaiStyleOverrides = Partial<{
  palette: Partial<PathwaiStyle["palette"]>;
  font: Partial<PathwaiStyle["font"]>;
  radius: Partial<PathwaiStyle["radius"]>;
  border: Partial<PathwaiStyle["border"]>;
  divider: Partial<PathwaiStyle["divider"]>;
  shadow: Partial<PathwaiStyle["shadow"]>;
  spacing: Partial<PathwaiStyle["spacing"]>;
  layout: Partial<PathwaiStyle["layout"]>;
  control: Partial<PathwaiStyle["control"]>;
  density: Partial<Record<PathwaiDensity, Partial<PathwaiDensityToken>>>;
  button: Partial<Omit<PathwaiStyle["button"], "colorways">> & {
    colorways?: Partial<Record<PathwaiButtonColorway, PathwaiColorwayOverrides>>;
  };
  tag: Partial<Omit<PathwaiStyle["tag"], "tones">> & {
    tones?: Partial<Record<PathwaiTagTone, PathwaiColorwayOverrides>>;
  };
  kicker: Partial<PathwaiStyle["kicker"]>;
}>;

const defaultPalette: PathwaiStyle["palette"] = {
  canvas: "#f7f2ec",
  canvasShade: "#f3ede6",
  surface: "#fdfaf6",
  surfaceSoft: "#fffdfa",
  surfaceMuted: "#f5efe8",
  surfaceDark: "#262124",
  text: "#161316",
  textMuted: "rgba(22, 19, 22, 0.66)",
  textSoft: "rgba(22, 19, 22, 0.46)",
  border: "rgba(22, 19, 22, 0.10)",
  borderStrong: "rgba(22, 19, 22, 0.16)",
  lavender: "#c8b2ff",
  lavenderSoft: "#eee5ff",
  plum: "#7967bb",
  plumSoft: "#f2edff",
  green: "#bde7bd",
  greenSoft: "#edf8ed",
  sage: "#567161",
  sageSoft: "#e9f1ec",
  amber: "#d9c6a5",
  amberSoft: "#f6f0e5",
};

const defaultFont: PathwaiStyle["font"] = {
  sans: typographyReferenceTokens.family.brandSans,
  display: typographyReferenceTokens.family.brandSans,
  mono: typographyReferenceTokens.family.brandMono,
  featureSans: typographyReferenceTokens.feature.brandSans,
  featureMono: typographyReferenceTokens.feature.brandMono,
};

const defaultRadius: PathwaiStyle["radius"] = {
  tight: 3,
  control: 4,
  panel: 6,
  card: 6,
  badge: 4,
  button: 4,
};

const defaultShadow: PathwaiStyle["shadow"] = {
  hairlineInset: "rgba(0, 0, 0, 0.075) 0px 0px 0px 0.5px inset",
  hairline: "rgba(0, 0, 0, 0.06) 0px 0px 0px 1px",
  panel: "rgba(0, 0, 0, 0.06) 0px 0px 0px 1px, rgba(0, 0, 0, 0.04) 0px 1px 2px 0px, rgba(0, 0, 0, 0.04) 0px 2px 4px 0px",
  mutedInset: "rgba(22, 19, 22, 0.06) 0px 0px 0px 0.5px inset",
};

const defaultSpacing: PathwaiStyle["spacing"] = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
  section: 56,
  page: 72,
};

const defaultLayout: PathwaiStyle["layout"] = {
  pageMaxWidth: "1200px",
  contentMaxWidth: "1040px",
  railWidth: "300px",
  railWideWidth: "340px",
};

const defaultControl: PathwaiStyle["control"] = {
  inputMinHeight: 48,
  buttonMinHeight: 44,
  pillMinHeight: 32,
  toolbarMinHeight: 40,
};

const defaultDensity: PathwaiStyle["density"] = {
  comfortable: {
    gap: 16,
    paddingX: 18,
    paddingY: 14,
    controlMinHeight: 44,
  },
  compact: {
    gap: 12,
    paddingX: 16,
    paddingY: 12,
    controlMinHeight: 40,
  },
  table: {
    gap: 8,
    paddingX: 12,
    paddingY: 10,
    controlMinHeight: 36,
  },
  mobile: {
    gap: 12,
    paddingX: 14,
    paddingY: 12,
    controlMinHeight: 44,
  },
};

const mergeColorways = <T extends string>(
  base: Record<T, PathwaiColorway>,
  overrides?: Partial<Record<T, PathwaiColorwayOverrides>>,
): Record<T, PathwaiColorway> => {
  if (!overrides) {
    return base;
  }

  const result = {} as Record<T, PathwaiColorway>;
  for (const name of Object.keys(base) as T[]) {
    const value = base[name];
    const override = (overrides[name] ?? {}) as PathwaiColorwayOverrides;
    result[name] = {
      ...value,
      ...override,
    };
  }

  return result;
};

const mergeDensity = (
  overrides?: Partial<Record<PathwaiDensity, Partial<PathwaiDensityToken>>>,
): PathwaiStyle["density"] => {
  if (!overrides) {
    return defaultDensity;
  }

  return {
    comfortable: {
      ...defaultDensity.comfortable,
      ...(overrides.comfortable ?? {}),
    },
    compact: {
      ...defaultDensity.compact,
      ...(overrides.compact ?? {}),
    },
    table: {
      ...defaultDensity.table,
      ...(overrides.table ?? {}),
    },
    mobile: {
      ...defaultDensity.mobile,
      ...(overrides.mobile ?? {}),
    },
  };
};

const toPx = (value: number) => `${value}px`;

const surfaceBackground = (tone: PathwaiFrameTone, style: PathwaiStyle) => {
  switch (tone) {
    case "canvas":
      return style.palette.canvas;
    case "soft":
      return style.palette.surfaceSoft;
    case "muted":
      return style.palette.surfaceMuted;
    case "dark":
      return style.palette.surfaceDark;
    case "accentSoft":
      return style.palette.plumSoft;
    case "successSoft":
      return style.palette.greenSoft;
    case "warningSoft":
      return style.palette.amberSoft;
    case "surface":
    default:
      return style.palette.surface;
  }
};

export function createPathwaiStyle(overrides: PathwaiStyleOverrides = {}): PathwaiStyle {
  const palette = {
    ...defaultPalette,
    ...(overrides.palette ?? {}),
  };
  const radiusOverrides = overrides.radius ?? {};

  const border = {
    subtle: palette.border,
    strong: palette.borderStrong,
    inverse: "rgba(255,252,248,0.22)",
    ...(overrides.border ?? {}),
  };

  const divider = {
    subtle: border.subtle,
    strong: border.strong,
    accent: palette.plum,
    weight: 1,
    ...(overrides.divider ?? {}),
  };

  const buttonColorways: Record<PathwaiButtonColorway, PathwaiColorway> = mergeColorways(
    {
      accent: {
        background: palette.lavender,
        border: palette.lavender,
        color: palette.text,
      },
      surface: {
        background: palette.surfaceSoft,
        border: border.subtle,
        color: palette.text,
      },
      dark: {
        background: palette.surfaceDark,
        border: palette.surfaceDark,
        color: palette.surfaceSoft,
      },
      inverse: {
        background: "transparent",
        border: border.inverse,
        color: palette.surfaceSoft,
      },
    },
    overrides.button?.colorways,
  );

  const buttonSizes: Record<PathwaiButtonSize, PathwaiButtonSizeToken> = {
    compact: {
      gap: 8,
      minHeight: 40,
      paddingX: "16px",
      paddingY: "12px",
    },
    default: {
      gap: 8,
      minHeight: 44,
      paddingX: "18px",
      paddingY: "14px",
    },
    prominent: {
      gap: 10,
      minHeight: 48,
      paddingX: "20px",
      paddingY: "15px",
    },
  };

  const tagTones: Record<PathwaiTagTone, PathwaiColorway> = mergeColorways(
    {
      accent: {
        background: palette.lavenderSoft,
        border: border.subtle,
        color: palette.text,
      },
      success: {
        background: palette.greenSoft,
        border: border.subtle,
        color: palette.text,
      },
      warning: {
        background: palette.amberSoft,
        border: border.subtle,
        color: palette.textMuted,
      },
      neutral: {
        background: palette.surfaceSoft,
        border: border.subtle,
        color: palette.textMuted,
      },
    },
    overrides.tag?.tones,
  );

  return {
    palette,
    font: {
      ...defaultFont,
      ...(overrides.font ?? {}),
    },
    radius: {
      tight: radiusOverrides.tight ?? defaultRadius.tight,
      control: radiusOverrides.control ?? defaultRadius.control,
      panel: radiusOverrides.panel ?? defaultRadius.panel,
      card: radiusOverrides.card ?? radiusOverrides.panel ?? defaultRadius.card,
      badge: radiusOverrides.badge ?? radiusOverrides.tight ?? defaultRadius.badge,
      button: radiusOverrides.button ?? radiusOverrides.control ?? defaultRadius.button,
    },
    border,
    divider,
    shadow: {
      ...defaultShadow,
      ...(overrides.shadow ?? {}),
    },
    spacing: {
      ...defaultSpacing,
      ...(overrides.spacing ?? {}),
    },
    layout: {
      ...defaultLayout,
      ...(overrides.layout ?? {}),
    },
    control: {
      ...defaultControl,
      ...(overrides.control ?? {}),
    },
    density: mergeDensity(overrides.density),
    button: {
      colorways: buttonColorways,
      sizes: {
        ...buttonSizes,
        ...(overrides.button?.sizes ?? {}),
      },
    },
    tag: {
      paddingY: "5px",
      paddingX: "8px",
      gap: 6,
      ...overrides.tag,
      tones: tagTones,
    },
    kicker: {
      lineWidth: 24,
      gap: 12,
      lineColor: palette.lavender,
      ...(overrides.kicker ?? {}),
    },
  };
}

export const pathwaiStyle = createPathwaiStyle();

export function getPathwaiCssVariables(style: PathwaiStyle = pathwaiStyle): CSSProperties {
  return {
    "--pathwai-color-canvas": style.palette.canvas,
    "--pathwai-color-canvas-shade": style.palette.canvasShade,
    "--pathwai-color-surface": style.palette.surface,
    "--pathwai-color-surface-soft": style.palette.surfaceSoft,
    "--pathwai-color-surface-muted": style.palette.surfaceMuted,
    "--pathwai-color-surface-dark": style.palette.surfaceDark,
    "--pathwai-color-text": style.palette.text,
    "--pathwai-color-text-muted": style.palette.textMuted,
    "--pathwai-color-text-soft": style.palette.textSoft,
    "--pathwai-color-border-subtle": style.divider.subtle,
    "--pathwai-color-border-strong": style.divider.strong,
    "--pathwai-color-accent": style.palette.plum,
    "--pathwai-color-accent-soft": style.palette.plumSoft,
    "--pathwai-font-sans": style.font.sans,
    "--pathwai-font-display": style.font.display,
    "--pathwai-font-mono": style.font.mono,
    "--pathwai-font-feature-sans": style.font.featureSans,
    "--pathwai-font-feature-mono": style.font.featureMono,
    "--pathwai-space-xxs": toPx(style.spacing.xxs),
    "--pathwai-space-xs": toPx(style.spacing.xs),
    "--pathwai-space-sm": toPx(style.spacing.sm),
    "--pathwai-space-md": toPx(style.spacing.md),
    "--pathwai-space-lg": toPx(style.spacing.lg),
    "--pathwai-space-xl": toPx(style.spacing.xl),
    "--pathwai-space-xxl": toPx(style.spacing.xxl),
    "--pathwai-space-xxxl": toPx(style.spacing.xxxl),
    "--pathwai-space-section": toPx(style.spacing.section),
    "--pathwai-space-page": toPx(style.spacing.page),
    "--pathwai-radius-control": toPx(style.radius.control),
    "--pathwai-radius-card": toPx(style.radius.card),
    "--pathwai-radius-panel": toPx(style.radius.panel),
    "--pathwai-radius-badge": toPx(style.radius.badge),
    "--pathwai-radius-button": toPx(style.radius.button),
    "--pathwai-divider-weight": toPx(style.divider.weight),
    "--pathwai-shadow-hairline-inset": style.shadow.hairlineInset,
    "--pathwai-shadow-hairline": style.shadow.hairline,
    "--pathwai-shadow-panel": style.shadow.panel,
    "--pathwai-shadow-muted-inset": style.shadow.mutedInset,
    "--pathwai-page-max-width": style.layout.pageMaxWidth,
    "--pathwai-content-max-width": style.layout.contentMaxWidth,
    "--pathwai-rail-width": style.layout.railWidth,
    "--pathwai-rail-width-wide": style.layout.railWideWidth,
    "--pathwai-control-height-input": toPx(style.control.inputMinHeight),
    "--pathwai-control-height-button": toPx(style.control.buttonMinHeight),
    "--pathwai-control-height-pill": toPx(style.control.pillMinHeight),
    "--pathwai-control-height-toolbar": toPx(style.control.toolbarMinHeight),
    "--pathwai-density-comfortable-gap": toPx(style.density.comfortable.gap),
    "--pathwai-density-compact-gap": toPx(style.density.compact.gap),
    "--pathwai-density-table-gap": toPx(style.density.table.gap),
    "--pathwai-density-mobile-gap": toPx(style.density.mobile.gap),
    "--color-eggshell": style.palette.canvas,
    "--color-powder": style.palette.canvasShade,
    "--color-chalk": style.divider.subtle,
    "--color-fog": style.palette.textSoft,
    "--color-gravel": style.palette.textMuted,
    "--color-slate": style.palette.textSoft,
    "--color-obsidian": style.palette.text,
    "--color-signal-blue": style.palette.plum,
    "--color-ember": style.palette.amber,
    "--font-waldenburg": style.font.display,
    "--font-waldenburgfh": style.font.sans,
    "--font-inter": style.font.sans,
    "--font-geist-mono": style.font.mono,
    "--spacing-4": toPx(style.spacing.xxs),
    "--spacing-8": toPx(style.spacing.xs),
    "--spacing-12": toPx(style.spacing.sm),
    "--spacing-16": toPx(style.spacing.md),
    "--spacing-20": toPx(style.spacing.lg),
    "--spacing-24": toPx(style.spacing.xl),
    "--spacing-32": toPx(style.spacing.xxl),
    "--spacing-40": toPx(style.spacing.xxxl),
    "--radius-cards": toPx(style.radius.card),
    "--radius-panels": toPx(style.radius.panel),
    "--radius-badges": toPx(style.radius.badge),
    "--radius-buttons": toPx(style.radius.button),
    "--shadow-subtle": style.shadow.hairlineInset,
    "--shadow-subtle-2": style.shadow.panel,
    "--shadow-subtle-6": style.shadow.mutedInset,
  } as CSSProperties;
}

export function getPathwaiFrameStyles(
  tone: PathwaiFrameTone = "surface",
  style: PathwaiStyle = pathwaiStyle,
): CSSProperties {
  return {
    background: surfaceBackground(tone, style),
    border: `1px solid ${tone === "dark" ? style.border.inverse : style.border.subtle}`,
    borderRadius: style.radius.panel,
    color: tone === "dark" ? style.palette.surfaceSoft : style.palette.text,
  };
}

export function getPathwaiButtonStyles(
  colorway: PathwaiButtonColorway = "accent",
  size: PathwaiButtonSize = "default",
  style: PathwaiStyle = pathwaiStyle,
): CSSProperties {
  const resolved = style.button.colorways[colorway];
  const sizing = style.button.sizes[size];

  return {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: sizing.gap,
    minHeight: sizing.minHeight,
    padding: `${sizing.paddingY} ${sizing.paddingX}`,
    borderRadius: style.radius.button,
    border: `1px solid ${resolved.border}`,
    background: resolved.background,
    color: resolved.color,
    textDecoration: "none",
    cursor: "pointer",
  };
}

export function getPathwaiTagStyles(
  tone: PathwaiTagTone = "accent",
  style: PathwaiStyle = pathwaiStyle,
): CSSProperties {
  const resolved = style.tag.tones[tone];

  return {
    display: "inline-flex",
    alignItems: "center",
    gap: style.tag.gap,
    padding: `${style.tag.paddingY} ${style.tag.paddingX}`,
    borderRadius: style.radius.badge,
    border: `1px solid ${resolved.border}`,
    background: resolved.background,
    color: resolved.color,
  };
}
