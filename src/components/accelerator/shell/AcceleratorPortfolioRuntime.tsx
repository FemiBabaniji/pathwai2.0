"use client";

import type { ReactNode } from "react";
import type { AcceleratorDataPack, AcceleratorPresentation } from "@/lib/accelerator/packet/types";
import type {
  AcceleratorThemePresetKey,
  AcceleratorWidgetSet,
} from "@/lib/accelerator/productization";
import type {
  AcceleratorPortfolioWorkspaceRouteKey,
  BfnPortfolioWidgetRenderEntry,
  PortfolioRenderModel,
} from "@/lib/accelerator/portfolio";
import type { PortalControllerContext } from "@/lib/controller/types";
import { typographyReferenceTokens } from "@/lib/design-system/typography/tokens";
import { AcceleratorPortfolioDesign } from "./AcceleratorPortfolioDesign";
import { FounderPortalEditingProvider } from "./FounderPortalEditingContext";

const PATHWAI_BODY_FONT = typographyReferenceTokens.family.brandSans;

export function AcceleratorPortfolioRuntime({
  dataPack,
  presentation,
  model,
  controllerContext,
  latestChanges,
  onRefreshPortal,
  profileHref,
  runtimeFamily,
  directoryHref,
  embeddedDirectoryWorkspace,
  initialPortalFocusView = "profile",
  tenantSlug,
  tenantLabel,
  themePresetKey,
  resolvedWidgetSet,
}: {
  dataPack: AcceleratorDataPack;
  presentation: AcceleratorPresentation;
  model: PortfolioRenderModel<BfnPortfolioWidgetRenderEntry>;
  controllerContext?: PortalControllerContext | null;
  latestChanges?: string[];
  onRefreshPortal?: (() => Promise<boolean>) | null;
  profileHref?: string | null;
  runtimeFamily: "accelerator" | "immigration";
  directoryHref?: string | null;
  embeddedDirectoryWorkspace?: ReactNode | null;
  initialPortalFocusView?: "profile" | AcceleratorPortfolioWorkspaceRouteKey;
  tenantSlug?: string | null;
  tenantLabel?: string | null;
  themePresetKey?: AcceleratorThemePresetKey | null;
  resolvedWidgetSet?: AcceleratorWidgetSet | null;
}) {
  const resolvedControllerContext = controllerContext
    ? { ...controllerContext, runtimeFamily }
    : null;
  const brandName = tenantLabel ?? dataPack.branding.tenantName ?? null;

  return (
    <FounderPortalEditingProvider
      slug={resolvedControllerContext?.portalSlug ?? null}
      token={resolvedControllerContext?.token ?? null}
      invite={resolvedControllerContext?.invite ?? null}
      runtimeFamily={runtimeFamily}
      latestChanges={latestChanges ?? []}
      onRefreshPortal={onRefreshPortal ?? null}
    >
      <AcceleratorPortfolioDesign
        dataPack={dataPack}
        model={model}
        presentation={presentation}
        bodyFont={PATHWAI_BODY_FONT}
        profileHref={profileHref ?? undefined}
        directoryHref={directoryHref ?? undefined}
        directoryWorkspaceContent={embeddedDirectoryWorkspace}
        initialPortalFocusView={initialPortalFocusView}
        tenantSlug={tenantSlug ?? resolvedControllerContext?.tenantSlug ?? null}
        tenantLabel={brandName}
        brandName={brandName}
        brandLogoAlt={brandName}
        brandLogoSrc={dataPack.branding.logoUrl}
        controllerContext={resolvedControllerContext}
        resolvedWidgetSet={resolvedWidgetSet}
        themePresetKey={themePresetKey ?? null}
      />
    </FounderPortalEditingProvider>
  );
}
