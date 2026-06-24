"use client";

import { useMemo, type CSSProperties, type ReactNode } from "react";
import {
  brandingToCssVars,
  sanitizeBranding,
  type PortalBranding,
} from "./types";

type Props = {
  branding?: Partial<PortalBranding> | null;
  children: ReactNode;
  style?: CSSProperties;
};

// Wraps children in a div whose CSS custom properties carry the template's
// branding. The customer-facing portal reads these via var(--portal-accent),
// var(--portal-font-heading), etc. Missing values fall back to defaults.
export function TemplateBrandingProvider({ branding, children, style }: Props) {
  const resolved = useMemo(() => sanitizeBranding(branding), [branding]);
  const cssVars = useMemo(() => brandingToCssVars(resolved), [resolved]);

  return (
    <div
      style={{
        ...cssVars,
        ...style,
        fontFamily: "var(--portal-font-body)",
        color: "var(--portal-text)",
      } as CSSProperties}
      data-portal-branding={resolved.fonts.heading}
    >
      {children}
    </div>
  );
}
