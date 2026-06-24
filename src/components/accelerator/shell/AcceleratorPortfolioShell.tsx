"use client";

import type { AcceleratorDataPack, AcceleratorPresentation } from "@/lib/accelerator/packet/types";
import { resolveFounderDocumentUrls } from "@/lib/accelerator/founder-document-access";
import { buildFounderDirectoryHref } from "@/lib/accelerator/founder-workspace-links";
import { buildAcceleratorPortfolioRenderModel } from "@/lib/accelerator/portfolio/render-model";
import type { PortfolioStoredState } from "@/lib/accelerator/portfolio/provenance-types";
import { resolveFounderPortalSurfaceContract } from "@/lib/accelerator/productization/founder-surface-contract";
import { resolveAcceleratorWidgetSetComposition } from "@/lib/accelerator/productization/widget-composition";
import type { LoadedAcceleratorTemplate } from "@/lib/accelerator/repositories/template-repository.types";
import type { PortalControllerContext } from "@/lib/controller/types";
import { typographyReferenceTokens } from "@/lib/design-system/typography/tokens";
import type { FounderEditableWidgetId, FounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import { AcceleratorPortfolioDesign } from "./AcceleratorPortfolioDesign";
import { FounderPortalEditingProvider } from "./FounderPortalEditingContext";
import type { BfnComposerLayout } from "./bfn-composer-layout";

const PATHWAI_BODY_FONT = typographyReferenceTokens.family.brandSans;

function resolveControllerRuntimeFamily(controllerContext?: PortalControllerContext | null) {
  return controllerContext?.runtimeFamily === "immigration"
    ? "immigration"
    : controllerContext?.runtimeFamily === "accelerator"
      ? "accelerator"
      : null;
}

export function AcceleratorPortfolioShell({
  template,
  dataPack,
  presentation,
  portfolioState,
  controllerContext,
  latestChanges,
  onRefreshPortal,
  previewMode = false,
  composerMode = false,
  composerLayout,
  onComposerLayoutChange,
  demoEditing,
}: {
  template: LoadedAcceleratorTemplate;
  dataPack: AcceleratorDataPack;
  presentation: AcceleratorPresentation;
  portfolioState?: PortfolioStoredState | null;
  controllerContext?: PortalControllerContext | null;
  latestChanges?: string[];
  onRefreshPortal?: (() => Promise<boolean>) | null;
  previewMode?: boolean;
  composerMode?: boolean;
  composerLayout?: BfnComposerLayout;
  onComposerLayoutChange?: (layout: BfnComposerLayout) => void;
  demoEditing?: {
    profile: FounderProfileDraft;
    statusMessage?: string | null;
    saveWidget: (args: {
      widgetId: FounderEditableWidgetId;
      updates: Partial<FounderProfileDraft>;
      successMessage?: string;
    }) => Promise<FounderProfileDraft | null | void>;
  } | null;
}) {
  const founderSurface = resolveFounderPortalSurfaceContract(
    template.productConfig ?? { runtimeFamily: resolveControllerRuntimeFamily(controllerContext) },
  );
  const resolvedControllerContext = controllerContext
    ? { ...controllerContext, runtimeFamily: founderSurface.runtimeFamily }
    : null;
  const resolvedDataPack = resolveFounderDocumentUrls({
    dataPack,
    slug: resolvedControllerContext?.portalSlug ?? null,
    token: resolvedControllerContext?.token ?? null,
    invite: resolvedControllerContext?.invite ?? null,
    runtimeFamily: resolvedControllerContext?.runtimeFamily ?? null,
    productPresetKey: template.productConfig?.presetKey ?? null,
  });
  const model = buildAcceleratorPortfolioRenderModel({
    dataPack: resolvedDataPack,
    presentation,
    portfolioState,
    latestChanges: latestChanges ?? [],
    productConfig: template.productConfig ?? null,
  });
  const directoryHref = buildFounderDirectoryHref({
    runtimeFamily: founderSurface.runtimeFamily,
    portalSlug: resolvedControllerContext?.portalSlug ?? null,
    token: resolvedControllerContext?.token ?? null,
    invite: resolvedControllerContext?.invite ?? null,
    originPortalSlug: resolvedControllerContext?.originPortalSlug ?? null,
    directoryBasePath: template.productConfig?.paths.directory ?? "/directory",
  });
  const brandName = template.productConfig?.brandName ?? resolvedDataPack.branding.tenantName ?? null;
  const resolvedWidgetSet = template.productConfig
    ? template.productConfig.resolvedWidgetSet ?? resolveAcceleratorWidgetSetComposition({
        widgetSet: template.productConfig.widgetSetKey,
        widgetComposition: template.productConfig.widgetComposition ?? null,
      })
    : null;

  return (
    <FounderPortalEditingProvider
      slug={resolvedControllerContext?.portalSlug ?? null}
      token={resolvedControllerContext?.token ?? null}
      invite={resolvedControllerContext?.invite ?? null}
      runtimeFamily={founderSurface.runtimeFamily}
      latestChanges={latestChanges ?? []}
      onRefreshPortal={onRefreshPortal ?? null}
      demoSession={demoEditing ?? null}
    >
      <AcceleratorPortfolioDesign
        dataPack={resolvedDataPack}
        model={model}
        presentation={presentation}
        bodyFont={PATHWAI_BODY_FONT}
        directoryHref={directoryHref}
        tenantSlug={template.productConfig?.tenantSlug ?? resolvedControllerContext?.tenantSlug ?? null}
        tenantLabel={brandName}
        brandName={brandName}
        brandLogoAlt={template.productConfig?.brandLogoAlt ?? brandName}
        brandLogoSrc={resolvedDataPack.branding.logoUrl ?? template.productConfig?.brandLogoSrc ?? null}
        controllerContext={resolvedControllerContext}
        previewMode={previewMode}
        composerMode={composerMode}
        composerLayout={composerLayout}
        onComposerLayoutChange={onComposerLayoutChange}
        resolvedWidgetSet={resolvedWidgetSet}
        themePresetKey={template.productConfig?.themePresetKey ?? null}
      />
    </FounderPortalEditingProvider>
  );
}
