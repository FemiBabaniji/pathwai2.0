import type { CSSProperties } from "react";
import { FileText, ImageIcon, Link2, Type, Video } from "lucide-react";

export const TOKENS = {
  "--color-eggshell": "#ffffff",
  "--color-powder": "#f4f4f1",
  "--color-chalk": "#e7e4dc",
  "--color-fog": "#b4b6c0",
  "--color-gravel": "#6f7485",
  "--color-slate": "#9ca1b1",
  "--color-obsidian": "#1f2533",
  "--color-ink": "#1f2937",
  "--color-navy-soft": "#edf1fb",
  "--color-navy": "#3f4f86",
  "--color-sage-soft": "#edf5f0",
  "--color-sage": "#2d7a54",
  "--color-amber-soft": "#f8f0de",
  "--color-amber": "#b68c2e",
  "--font-display": 'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  "--font-sans": 'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
} as CSSProperties;

export const LABEL_STYLE: CSSProperties = {
  color: "var(--color-gravel)",
  fontSize: 11,
  fontWeight: 600,
  letterSpacing: "0.14em",
  textTransform: "uppercase",
};

export const TITLE_STYLE: CSSProperties = {
  color: "var(--color-obsidian)",
  fontFamily: "var(--font-display)",
  fontSize: "clamp(2.1rem, 4vw, 3rem)",
  fontWeight: 600,
  letterSpacing: "-0.05em",
  lineHeight: 0.98,
};

export const SUMMARY_STYLE: CSSProperties = {
  color: "var(--color-gravel)",
  fontSize: 14,
  lineHeight: 1.9,
};

export const PANEL_STYLE: CSSProperties = {
  border: "1px solid var(--color-chalk)",
  background: "#ffffff",
  boxShadow: "0 18px 48px rgba(31,37,51,0.05)",
};

export const ACTION_BUTTON_STYLE: CSSProperties = {
  border: "1px solid var(--color-chalk)",
  background: "#ffffff",
  color: "var(--color-ink)",
};

export const SOFT_PILL_STYLE: CSSProperties = {
  background: "var(--color-powder)",
  color: "var(--color-gravel)",
};

export const BASIC_BLOCKS = [
  { label: "Text", icon: Type },
  { label: "PDF", icon: FileText },
  { label: "Video", icon: Video },
  { label: "Link", icon: Link2 },
  { label: "Image", icon: ImageIcon },
] as const;
