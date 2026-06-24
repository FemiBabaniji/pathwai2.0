import type { AcceleratorDataPack, AcceleratorPresentation } from "@/lib/accelerator/packet/types";
import type { PortfolioStoredState } from "@/lib/accelerator/portfolio/provenance-types";
import { resolveAcceleratorTenantPortalRegistration } from "@/lib/accelerator/productization/tenant-portal-registry";
import type { LoadedAcceleratorTemplate } from "@/lib/accelerator/repositories/template-repository.types";
import type { PortalControllerContext } from "@/lib/controller/types";
import { renderAcceleratorFounderCanvasByTenantPortalRegistration } from "@/components/accelerator/shell/accelerator-founder-renderers";

export function StartupPortfolioCanvas({
  template,
  dataPack,
  presentation,
  portfolioState,
  controllerContext,
  latestChanges,
  onRefreshPortal,
}: {
  template: LoadedAcceleratorTemplate;
  dataPack: AcceleratorDataPack;
  presentation: AcceleratorPresentation;
  portfolioState?: PortfolioStoredState | null;
  controllerContext?: PortalControllerContext | null;
  latestChanges?: string[];
  onRefreshPortal?: (() => Promise<boolean>) | null;
}) {
  const controllerRuntimeFamily = controllerContext?.runtimeFamily === "immigration"
    ? "immigration"
    : controllerContext?.runtimeFamily === "accelerator"
      ? "accelerator"
      : null;
  const tenantPortalRegistration = resolveAcceleratorTenantPortalRegistration(
    template.productConfig ?? {
      runtimeFamily: controllerRuntimeFamily,
    },
  );

  const renderedShell = renderAcceleratorFounderCanvasByTenantPortalRegistration(
    tenantPortalRegistration,
    {
      template,
      dataPack,
      presentation,
      portfolioState,
      controllerContext,
      latestChanges,
      onRefreshPortal,
    },
  );

  if (renderedShell) {
    return renderedShell;
  }

  if (tenantPortalRegistration.shellVariantKey === "immigration_workspace") {
    throw new Error("StartupPortfolioCanvas cannot render immigration workspace founder surfaces.");
  }

  throw new Error(`Unsupported founder shell renderer: ${tenantPortalRegistration.compatibilityShellRendererKey}`);
}
