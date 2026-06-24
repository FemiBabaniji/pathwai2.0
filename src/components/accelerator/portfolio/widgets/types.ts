import type { ComponentType, ReactNode } from "react";
import type {
  PortfolioRenderModel,
  PortfolioSurface,
} from "@/lib/accelerator/portfolio/schema";
import type { BfnPortfolioWidgetRenderEntry } from "@/lib/accelerator/portfolio/render-model";
import type {
  AcceleratorDataPack,
  AcceleratorPresentation,
} from "@/lib/accelerator/packet/types";
import type { PortalControllerContext } from "@/lib/controller/types";

export type BfnPortfolioWidgetId = BfnPortfolioWidgetRenderEntry["id"];
export type WidgetRegistrySurface = PortfolioSurface | "mobile";

export type WidgetRendererProps = {
  widget: BfnPortfolioWidgetRenderEntry;
  actions?: ReactNode;
  controllerContext?: PortalControllerContext | null;
  isPreviewSurface?: boolean;
};

// Widgets are registered heterogeneously and narrowed back to typed surfaces when rendered.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type WidgetRendererComponent = ComponentType<any>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type WidgetWorkspaceRendererComponent = ComponentType<any>;

export type WidgetSurfaceRegistry = Record<
  WidgetRegistrySurface,
  WidgetRendererComponent
>;

export type WidgetWorkspaceRendererProps = {
  widget: BfnPortfolioWidgetRenderEntry;
  model: PortfolioRenderModel<BfnPortfolioWidgetRenderEntry>;
  dataPack: AcceleratorDataPack;
  presentation: AcceleratorPresentation;
  controllerContext?: PortalControllerContext | null;
  onBack?: (() => void) | null;
};

export type WidgetRegistryEntry<
  Id extends BfnPortfolioWidgetId = BfnPortfolioWidgetId,
> = {
  id: Id;
  surfaces: WidgetSurfaceRegistry;
  workspace?: WidgetWorkspaceRendererComponent;
  workspaceMeta?: {
    label: string;
    summary: string;
  };
};

export type WidgetComponentRegistry = {
  [K in BfnPortfolioWidgetId]: WidgetRegistryEntry<K>;
};
