"use client";

import type { ComponentProps } from "react";
import type { AcceleratorThemePresetKey } from "@/lib/accelerator/productization";
import { AcceleratorPortalSkinProvider } from "./accelerator-portal-skin";
import { AcceleratorEditorialPortfolioDesign } from "./AcceleratorEditorialPortfolioDesign";

// Tenant-neutral entry point for the current accelerator portfolio skin.
export function AcceleratorPortfolioDesign(
  props: ComponentProps<typeof AcceleratorEditorialPortfolioDesign> & {
    brandName?: string | null;
    brandLogoAlt?: string | null;
    brandLogoSrc?: string | null;
    themePresetKey?: AcceleratorThemePresetKey | null;
  },
) {
  const {
    brandName = null,
    brandLogoAlt = null,
    brandLogoSrc = null,
    themePresetKey = null,
    ...designProps
  } = props;

  return (
    <AcceleratorPortalSkinProvider
      brandName={brandName}
      brandLogoAlt={brandLogoAlt}
      brandLogoSrc={brandLogoSrc}
      themePresetKey={themePresetKey}
    >
      <AcceleratorEditorialPortfolioDesign {...designProps} />
    </AcceleratorPortalSkinProvider>
  );
}
