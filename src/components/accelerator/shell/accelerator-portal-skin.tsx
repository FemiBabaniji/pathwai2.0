"use client";

import {
  createContext,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import { normalizeAcceleratorThemePresetKey } from "@/lib/accelerator/productization/compatibility-keys";
import type { AcceleratorThemePresetKey } from "@/lib/accelerator/productization/schema";
import {
  bfnIncubatorPortalDesignSystem,
  bfnIncubatorPathwaiStyle,
  bfnIncubatorPortalCssVariables,
  bfnIncubatorPortalSurfaceValues,
} from "@/lib/design-system/pathwai/bfn";
import type {
  PortalDesignSystemCssVariables,
  PortalDesignSystemSurfaceValues,
  PortalDesignSystemTokens,
} from "@/lib/design-system/portal";
import type { PathwaiStyle } from "@/lib/design-system/pathwai/style";

export type AcceleratorPortalSkin = {
  themePresetKey: AcceleratorThemePresetKey;
  portalDesignSystem: PortalDesignSystemTokens;
  theme: PathwaiStyle;
  portalCssVariables: PortalDesignSystemCssVariables;
  portalSurfaceValues: PortalDesignSystemSurfaceValues;
  /**
   * Backward-compatible aliases for existing founder portal widgets.
   * New portal systems should read the neutral portal* fields above.
   */
  founderPortalCssVariables: PortalDesignSystemCssVariables;
  founderPortalSurfaceValues: PortalDesignSystemSurfaceValues;
  brandName: string;
  brandLogoSrc: string | null;
  brandLogoAlt: string;
};

type AcceleratorPortalSkinBase = Omit<
  AcceleratorPortalSkin,
  "brandLogoAlt" | "brandLogoSrc" | "brandName" | "founderPortalCssVariables" | "founderPortalSurfaceValues"
>;

function createAcceleratorPortalSkinBase(
  base: AcceleratorPortalSkinBase,
): Omit<AcceleratorPortalSkin, "brandLogoAlt" | "brandLogoSrc" | "brandName"> {
  return {
    ...base,
    founderPortalCssVariables: base.portalCssVariables,
    founderPortalSurfaceValues: base.portalSurfaceValues,
  };
}

const BASE_ACCELERATOR_PORTAL_SKINS: Record<
  AcceleratorThemePresetKey,
  Omit<AcceleratorPortalSkin, "brandLogoAlt" | "brandLogoSrc" | "brandName">
> = {
  // Compatibility mapping: the accelerator founder shell uses the BFN
  // incubator portal skin while older BFN primitives stay separately exported.
  accelerator_editorial: createAcceleratorPortalSkinBase({
    themePresetKey: "accelerator_editorial",
    portalDesignSystem: bfnIncubatorPortalDesignSystem,
    theme: bfnIncubatorPathwaiStyle,
    portalCssVariables: bfnIncubatorPortalCssVariables,
    portalSurfaceValues: bfnIncubatorPortalSurfaceValues,
  }),
  generic_founder_portfolio: createAcceleratorPortalSkinBase({
    themePresetKey: "generic_founder_portfolio",
    portalDesignSystem: bfnIncubatorPortalDesignSystem,
    theme: bfnIncubatorPathwaiStyle,
    portalCssVariables: bfnIncubatorPortalCssVariables,
    portalSurfaceValues: bfnIncubatorPortalSurfaceValues,
  }),
};

function defaultBrandName(themePresetKey: AcceleratorThemePresetKey) {
  return themePresetKey === "generic_founder_portfolio" ? "Accelerator" : "Accelerator";
}

export function resolveAcceleratorPortalSkin(
  themePresetKey: string | null | undefined,
  overrides?: {
    brandName?: string | null;
    brandLogoAlt?: string | null;
    brandLogoSrc?: string | null;
  },
): AcceleratorPortalSkin {
  const resolvedThemePresetKey = normalizeAcceleratorThemePresetKey(themePresetKey) ?? "accelerator_editorial";
  const base = BASE_ACCELERATOR_PORTAL_SKINS[resolvedThemePresetKey]
    ?? BASE_ACCELERATOR_PORTAL_SKINS.accelerator_editorial;
  const brandName = overrides?.brandName?.trim() || defaultBrandName(base.themePresetKey);

  return {
    ...base,
    brandName,
    brandLogoSrc: overrides?.brandLogoSrc?.trim() || null,
    brandLogoAlt: overrides?.brandLogoAlt?.trim() || brandName,
  };
}

const AcceleratorPortalSkinContext = createContext<AcceleratorPortalSkin | null>(null);

export function AcceleratorPortalSkinProvider({
  brandName,
  brandLogoAlt,
  brandLogoSrc,
  children,
  themePresetKey,
}: {
  brandName?: string | null;
  brandLogoAlt?: string | null;
  brandLogoSrc?: string | null;
  children: ReactNode;
  themePresetKey?: AcceleratorThemePresetKey | null;
}) {
  const value = useMemo(
    () => resolveAcceleratorPortalSkin(themePresetKey, {
      brandName,
      brandLogoAlt,
      brandLogoSrc,
    }),
    [brandName, brandLogoAlt, brandLogoSrc, themePresetKey],
  );

  return (
    <AcceleratorPortalSkinContext.Provider value={value}>
      {children}
    </AcceleratorPortalSkinContext.Provider>
  );
}

export function useAcceleratorPortalSkin() {
  return useContext(AcceleratorPortalSkinContext)
    ?? resolveAcceleratorPortalSkin("accelerator_editorial");
}
