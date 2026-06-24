"use client";

import type { ReactNode } from "react";
import type { AcceleratorPortalPageEngagement } from "@/lib/accelerator/public-page-types";
import type { AcceleratorPortfolioWorkspaceRouteKey } from "@/lib/accelerator/portfolio";
import {
  resolveAcceleratorTenantPortalRegistration,
  resolveAcceleratorTenantPortalShellVariantKey,
  type AcceleratorTenantPortalRegistration,
  type AcceleratorTenantPortalShellVariantKey,
} from "@/lib/accelerator/productization/tenant-portal-registry";
import type { FounderPortalShellRendererCompatibilityKey } from "@/lib/accelerator/productization/founder-surface-contract";
import type { AcceleratorDataPack, AcceleratorPresentation } from "@/lib/accelerator/packet/types";
import type { PortfolioStoredState } from "@/lib/accelerator/portfolio/provenance-types";
import type { LoadedAcceleratorTemplate } from "@/lib/accelerator/repositories/template-repository.types";
import type { PortalControllerContext } from "@/lib/controller/types";
import { AcceleratorPortfolioRuntime } from "./AcceleratorPortfolioRuntime";
import { AcceleratorPortfolioShell } from "./AcceleratorPortfolioShell";
import { GenericStartupPortfolioShell } from "./GenericStartupPortfolioShell";

type AcceleratorFounderCanvasRendererArgs = {
  template: LoadedAcceleratorTemplate;
  dataPack: AcceleratorDataPack;
  presentation: AcceleratorPresentation;
  portfolioState?: PortfolioStoredState | null;
  controllerContext?: PortalControllerContext | null;
  latestChanges?: string[];
  onRefreshPortal?: (() => Promise<boolean>) | null;
};

type AcceleratorFounderPortalRendererArgs = {
  acceleratorCanvas: NonNullable<AcceleratorPortalPageEngagement["acceleratorCanvas"]>;
  controllerContext: PortalControllerContext;
  directoryHref?: string | null;
  embeddedDirectoryWorkspace?: ReactNode | null;
  initialPortalFocusView?: "profile" | AcceleratorPortfolioWorkspaceRouteKey;
  latestChanges?: string[];
  onRefreshPortal?: (() => Promise<boolean>) | null;
  profileHref?: string | null;
  tenantSlug?: string | null;
};

const ACCELERATOR_FOUNDER_CANVAS_RENDERERS: Partial<Record<
  AcceleratorTenantPortalShellVariantKey,
  (args: AcceleratorFounderCanvasRendererArgs) => ReactNode
>> = {
  accelerator_editorial: (args) => (
    <AcceleratorPortfolioShell
      template={args.template}
      dataPack={args.dataPack}
      presentation={args.presentation}
      portfolioState={args.portfolioState}
      controllerContext={args.controllerContext}
      latestChanges={args.latestChanges}
      onRefreshPortal={args.onRefreshPortal}
    />
  ),
  accelerator_shared: (args) => (
    <GenericStartupPortfolioShell
      template={args.template}
      dataPack={args.dataPack}
      presentation={args.presentation}
      portfolioState={args.portfolioState}
      controllerContext={args.controllerContext}
      latestChanges={args.latestChanges}
      onRefreshPortal={args.onRefreshPortal}
    />
  ),
};

const ACCELERATOR_FOUNDER_PORTAL_RENDERERS: Partial<Record<
  AcceleratorTenantPortalShellVariantKey,
  (args: AcceleratorFounderPortalRendererArgs) => ReactNode
>> = {
  accelerator_editorial: (args) => args.acceleratorCanvas.model ? (
    <AcceleratorPortfolioRuntime
      dataPack={args.acceleratorCanvas.dataPack}
      presentation={args.acceleratorCanvas.presentation}
      model={args.acceleratorCanvas.model}
      controllerContext={args.controllerContext}
      embeddedDirectoryWorkspace={args.embeddedDirectoryWorkspace}
      initialPortalFocusView={args.initialPortalFocusView}
      latestChanges={args.latestChanges}
      onRefreshPortal={args.onRefreshPortal}
      profileHref={args.profileHref}
      runtimeFamily={args.acceleratorCanvas.runtimeFamily}
      directoryHref={args.directoryHref ?? args.acceleratorCanvas.directoryHref}
      tenantSlug={args.tenantSlug ?? args.acceleratorCanvas.template.productConfig?.tenantSlug ?? null}
      tenantLabel={args.acceleratorCanvas.tenantLabel}
      resolvedWidgetSet={args.acceleratorCanvas.template.productConfig?.resolvedWidgetSet ?? null}
      themePresetKey={args.acceleratorCanvas.template.productConfig?.themePresetKey ?? null}
    />
  ) : null,
  accelerator_shared: (args) => (
    <GenericStartupPortfolioShell
      template={args.acceleratorCanvas.template}
      dataPack={args.acceleratorCanvas.dataPack}
      presentation={args.acceleratorCanvas.presentation}
      portfolioState={args.acceleratorCanvas.portfolioState}
      controllerContext={args.controllerContext}
      latestChanges={args.latestChanges}
      onRefreshPortal={args.onRefreshPortal}
    />
  ),
};

export function renderAcceleratorFounderCanvasByTenantPortalRegistration(
  registration: Pick<AcceleratorTenantPortalRegistration, "shellVariantKey">,
  args: AcceleratorFounderCanvasRendererArgs,
) {
  return ACCELERATOR_FOUNDER_CANVAS_RENDERERS[registration.shellVariantKey]?.(args) ?? null;
}

export function renderAcceleratorFounderPortalByTenantPortalRegistration(
  registration: Pick<AcceleratorTenantPortalRegistration, "shellVariantKey">,
  args: AcceleratorFounderPortalRendererArgs,
) {
  return ACCELERATOR_FOUNDER_PORTAL_RENDERERS[registration.shellVariantKey]?.(args) ?? null;
}

export function renderAcceleratorFounderCanvasByShellRendererKey(
  shellRendererKey: FounderPortalShellRendererCompatibilityKey,
  args: AcceleratorFounderCanvasRendererArgs,
) {
  return renderAcceleratorFounderCanvasByTenantPortalRegistration(
    {
      shellVariantKey: resolveAcceleratorTenantPortalShellVariantKey(shellRendererKey),
    },
    args,
  );
}

export function renderAcceleratorFounderPortalByShellRendererKey(
  shellRendererKey: FounderPortalShellRendererCompatibilityKey,
  args: AcceleratorFounderPortalRendererArgs,
) {
  return renderAcceleratorFounderPortalByTenantPortalRegistration(
    {
      shellVariantKey: resolveAcceleratorTenantPortalShellVariantKey(shellRendererKey),
    },
    args,
  );
}

export function renderAcceleratorFounderCanvasByProductConfig(
  productConfig: LoadedAcceleratorTemplate["productConfig"] | null | undefined,
  args: AcceleratorFounderCanvasRendererArgs,
) {
  return renderAcceleratorFounderCanvasByTenantPortalRegistration(
    resolveAcceleratorTenantPortalRegistration(productConfig ?? null),
    args,
  );
}

export function renderAcceleratorFounderPortalByProductConfig(
  productConfig: NonNullable<AcceleratorPortalPageEngagement["acceleratorCanvas"]>["template"]["productConfig"] | null | undefined,
  args: AcceleratorFounderPortalRendererArgs,
) {
  return renderAcceleratorFounderPortalByTenantPortalRegistration(
    resolveAcceleratorTenantPortalRegistration(productConfig ?? null),
    args,
  );
}
