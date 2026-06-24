import {
  createPortalDesignSystemCompatibilityAliases,
  createPortalDesignSystemCssVariables,
  type PortalDesignSystemTokens,
} from "./index";

const bfnFounderPortalVariables = {
  "color-eggshell": "#ffffff",
  "color-powder": "#f7f7f5",
  "color-chalk": "#e1e4ea",
  "color-fog": "#c9ced8",
  "color-gravel": "#666b75",
  "color-slate": "#8b9099",
  "color-cinder": "#57534a",
  "color-obsidian": "#000000",
  "color-signal-blue": "#0447ff",
  "color-ember": "#ff4704",
  "color-voice-spectrum": "#3d75d8",
  "gradient-voice-spectrum": "conic-gradient(from 180deg, rgb(61, 117, 216) 11.5931deg, rgb(42, 104, 210) 26.317deg, rgb(117, 190, 229) 32.3924deg, rgb(82, 208, 233) 38.9146deg, rgb(33, 89, 186) 75.3508deg, rgb(58, 116, 218) 85.0388deg, rgb(108, 215, 236) 94.5293deg, rgb(90, 185, 241) 122.11deg, rgb(51, 161, 229) 129.967deg, rgb(31, 95, 207) 136.719deg, rgb(44, 84, 202) 144.313deg, rgb(58, 158, 207) 175.985deg, rgb(49, 103, 197) 183.869deg, rgb(173, 232, 243) 201.635deg, rgb(216, 241, 245) 224.865deg, rgb(165, 219, 230) 239.729deg, rgb(43, 157, 214) 268.165deg, rgb(174, 224, 233) 286.211deg, rgb(32, 186, 208) 329.654deg, rgb(30, 83, 176) 343.551deg, rgb(47, 64, 210) 359.255deg)",
  "font-waldenburg": "\"SF Pro Display\", Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif",
  "font-waldenburgfh": "\"SF Pro Text\", Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif",
  "font-inter": "\"SF Pro Text\", Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif",
  "font-geist-mono": "\"Geist Mono\", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  "text-caption": "10px",
  "leading-caption": "1.2",
  "text-body": "14px",
  "leading-body": "1.43",
  "text-body-lg": "16px",
  "leading-body-lg": "1.5",
  "text-subheading": "18px",
  "leading-subheading": "1.44",
  "text-heading-sm": "20px",
  "leading-heading-sm": "1.4",
  "text-heading": "32px",
  "leading-heading": "1.17",
  "tracking-heading": "-0.64px",
  "text-heading-lg": "36px",
  "leading-heading-lg": "1.13",
  "tracking-heading-lg": "-0.72px",
  "text-display": "48px",
  "leading-display": "1.08",
  "tracking-display": "-0.96px",
  "font-weight-light": "300",
  "font-weight-regular": "400",
  "font-weight-medium": "500",
  "font-weight-bold": "700",
  "spacing-unit": "4px",
  "spacing-4": "4px",
  "spacing-8": "8px",
  "spacing-12": "12px",
  "spacing-16": "16px",
  "spacing-20": "20px",
  "spacing-24": "24px",
  "spacing-28": "28px",
  "spacing-32": "32px",
  "spacing-36": "36px",
  "spacing-40": "40px",
  "spacing-48": "48px",
  "spacing-56": "56px",
  "spacing-64": "64px",
  "spacing-72": "72px",
  "spacing-96": "96px",
  "spacing-160": "160px",
  "page-max-width": "1240px",
  "radius-md": "4px",
  "radius-lg": "8px",
  "radius-xl": "12px",
  "radius-2xl": "16px",
  "radius-2xl-2": "22px",
  "radius-3xl": "28px",
  "radius-3xl-2": "30px",
  "radius-full": "9999px",
  "radius-tags": "9999px",
  "radius-cards": "22px",
  "radius-badges": "14px",
  "radius-inputs": "4px",
  "radius-modals": "24px",
  "radius-panels": "20px",
  "radius-buttons": "9999px",
  "shadow-subtle": "rgba(0, 0, 0, 0.06) 0px 0px 0px 1px inset",
  "shadow-subtle-2": "rgba(0, 0, 0, 0.06) 0px 0px 0px 1px",
  "shadow-subtle-3": "rgba(0, 0, 0, 0.08) 0px 0px 0px 1px inset",
  "shadow-subtle-4": "rgba(0, 0, 0, 0.08) 0px 0px 0px 1px",
  "shadow-subtle-5": "rgba(0, 0, 0, 0.08) 0px 0px 0px 1px inset",
  "shadow-subtle-6": "rgba(0, 0, 0, 0.04) 0px 0px 0px 1px inset",
  "shadow-subtle-7": "rgba(0, 0, 0, 0.06) 0px 0px 0px 1px",
  "shadow-subtle-8": "rgba(255, 255, 255, 0.5) 0px 0px 0px 1px inset",
  "shadow-subtle-9": "rgba(0, 0, 0, 0.08) 0px 0px 0px 1px",
  "surface-page-ground": "#f7f9fc",
  "surface-powder-surface": "#f7f7f5",
  "surface-card-white": "#ffffff",
  "surface-obsidian": "#000000",
} as const;

const bfnPortalCompatibilityAliases = createPortalDesignSystemCompatibilityAliases(
  Object.keys(bfnFounderPortalVariables),
);

export const bfnFounderPortalSurfaceClasses = {
  page: "bg-[var(--surface-page-ground)]",
  cardShell: "rounded-[22px] bg-[var(--surface-card-white)]",
} as const;

export const bfnFounderPortalSurfaceRadius = {
  pageShell: "rounded-[28px]",
  card: "rounded-[22px]",
  innerCard: "rounded-[16px]",
  buttons: "rounded-full",
  avatar: "rounded-[18px]",
  pills: "rounded-full",
} as const;

export const bfnFounderPortalSurfacePadding = {
  largeCard: "p-6",
  mediumCard: "p-5",
  compactCard: "p-4",
  innerBlock: "p-4",
} as const;

export const bfnFounderPortalSurfaceValues = {
  radius: {
    pageShell: 28,
    card: 22,
    innerCard: 16,
    buttons: 999,
    avatar: 18,
    pills: 999,
  },
  padding: {
    largeCard: 24,
    mediumCard: 20,
    compactCard: 16,
    innerBlock: 16,
  },
  cardShell: {
    border: "transparent",
    background: "#FFFFFF",
    shadow: "0 18px 44px rgba(15, 23, 42, 0.045)",
  },
} as const;

export const bfnFounderPortalDesignSystem = {
  id: "bfn-founder-portal",
  label: "BFN Founder Portal",
  namespace: "portal",
  variables: bfnFounderPortalVariables,
  compatibilityAliases: bfnPortalCompatibilityAliases,
  surfaceValues: bfnFounderPortalSurfaceValues,
} satisfies PortalDesignSystemTokens;

const bfnIncubatorPortalVariables = {
  ...bfnFounderPortalVariables,
  bg: "#faf9f5",
  "bg-card": "#ffffff",
  "bg-soft": "#f4f3ee",
  "bg-pill": "#ececdf",
  "bg-hover": "#f4f3ee",
  "bg-row-hover": "#f7f6f1",
  "ink-900": "#1a1a1a",
  "ink-700": "#3a3a39",
  "ink-500": "#6b6a64",
  "ink-400": "#8c8b84",
  "ink-300": "#b8b7af",
  "ink-200": "#d8d7cd",
  "ink-100": "#e8e7df",
  accent: "#5547ff",
  "accent-hover": "#4439e8",
  "accent-soft": "#ecebff",
  divider: "#e8e7df",
  "divider-strong": "#d8d7cd",
  success: "#15a44e",
  "font-sans": "\"Inter\", -apple-system, BlinkMacSystemFont, sans-serif",
  "font-serif": "\"Instrument Serif\", Georgia, serif",
  "font-mono": "\"JetBrains Mono\", ui-monospace, monospace",
  "font-inter": "\"Inter\", -apple-system, BlinkMacSystemFont, sans-serif",
  "font-geist-mono": "\"JetBrains Mono\", ui-monospace, monospace",
  "radius-sm": "6px",
  "radius-md": "10px",
  "radius-lg": "14px",
  "radius-xl": "14px",
  "radius-pill": "9999px",
  "radius-cards": "14px",
  "radius-badges": "10px",
  "radius-inputs": "6px",
  "radius-modals": "14px",
  "radius-panels": "14px",
  "shadow-subtle": "rgba(20, 20, 20, 0.04) 0px 1px 0px, rgba(20, 20, 20, 0.02) 0px 1px 2px",
  "shadow-subtle-2": "rgba(20, 20, 20, 0.04) 0px 1px 0px, rgba(20, 20, 20, 0.02) 0px 1px 2px",
  "surface-page-ground": "#faf9f5",
  "surface-powder-surface": "#f4f3ee",
  "surface-card-white": "#ffffff",
  "surface-obsidian": "#1a1a1a",
} as const;

const bfnIncubatorPortalCompatibilityAliases = createPortalDesignSystemCompatibilityAliases(
  Object.keys(bfnIncubatorPortalVariables),
);

export const bfnIncubatorPortalDesignSystem = {
  id: "bfn-incubator-portal",
  label: "BFN Incubator Portal",
  namespace: "portal",
  variables: bfnIncubatorPortalVariables,
  compatibilityAliases: bfnIncubatorPortalCompatibilityAliases,
  surfaceValues: {
    radius: {
      pageShell: 14,
      card: 14,
      innerCard: 10,
      buttons: 999,
      avatar: 10,
      pills: 999,
    },
    padding: bfnFounderPortalSurfaceValues.padding,
    cardShell: {
      border: "#e8e7df",
      background: "#ffffff",
      shadow: "0 1px 0 rgba(20, 20, 20, 0.04), 0 1px 2px rgba(20, 20, 20, 0.02)",
    },
  },
} satisfies PortalDesignSystemTokens;

export const bfnFounderPortalCssVariables = createPortalDesignSystemCssVariables(
  bfnFounderPortalDesignSystem,
);

export const bfnIncubatorPortalCssVariables = createPortalDesignSystemCssVariables(
  bfnIncubatorPortalDesignSystem,
);

export const bfnIncubatorPortalSurfaceValues = bfnIncubatorPortalDesignSystem.surfaceValues;
