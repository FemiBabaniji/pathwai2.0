import type { AcceleratorDataPack, AcceleratorPresentation } from "@/lib/accelerator/packet/types";
import type { FounderPortalShellRendererCompatibilityKey } from "@/lib/accelerator/productization/founder-surface-contract";
import type {
  BfnPortfolioWidgetRenderEntry,
  PortfolioRenderModel,
} from "@/lib/accelerator/portfolio/render-model";
import type { PortfolioStoredState } from "@/lib/accelerator/portfolio/provenance";
import type { LoadedAcceleratorTemplate } from "@/lib/accelerator/repositories/template-repository.types";

export type AcceleratorPortalPageCanvasState = {
  shellRendererKey: FounderPortalShellRendererCompatibilityKey;
  runtimeFamily: "accelerator" | "immigration";
  bannerRoomName: string;
  directoryHref: string | null;
  tenantLabel: string | null;
  template: LoadedAcceleratorTemplate;
  dataPack: AcceleratorDataPack;
  presentation: AcceleratorPresentation;
  portfolioState: PortfolioStoredState | null;
  model: PortfolioRenderModel<BfnPortfolioWidgetRenderEntry> | null;
};

export type AcceleratorPortalPageEngagement = {
  id: string;
  slug: string;
  name: string;
  tenantSlug: string | null;
  latestChanges: string[];
  assistantAllowed: boolean;
  acceleratorCanvas: AcceleratorPortalPageCanvasState | null;
};
