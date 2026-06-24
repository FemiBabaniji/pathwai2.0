import type { CSSProperties, ReactNode } from "react";

export const BFN_SETTINGS_TOKENS = {
  "--color-bfn-bg": "#FBFBFA",
  "--color-bfn-surface": "#FFFFFF",
  "--color-bfn-surface-alt": "#F6F5F2",
  "--color-bfn-surface-hover": "#F1F0EC",
  "--color-bfn-ink": "#1B1B18",
  "--color-bfn-ink-2": "#46443E",
  "--color-bfn-ink-3": "#87857C",
  "--color-bfn-ink-4": "#B6B3A8",
  "--color-bfn-line": "rgba(27, 27, 24, 0.08)",
  "--color-bfn-line-2": "rgba(27, 27, 24, 0.14)",
  "--color-bfn-line-3": "rgba(27, 27, 24, 0.22)",
  "--color-bfn-accent": "#2F5DD7",
  "--color-bfn-accent-soft": "#ECF0FB",
  "--color-bfn-ok": "#1F7A4D",
  "--color-bfn-ok-soft": "#EAF5EE",
  "--color-bfn-warn": "#B07300",
  "--color-bfn-warn-soft": "#FBF3DF",
  "--font-bfn-sans": 'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
} as CSSProperties;

export type SettingsDrawerView = {
  body: ReactNode;
  footer?: ReactNode;
  section: string;
  source?: ReactNode;
  title: string;
  tools?: ReactNode;
  toolsRight?: ReactNode;
};
