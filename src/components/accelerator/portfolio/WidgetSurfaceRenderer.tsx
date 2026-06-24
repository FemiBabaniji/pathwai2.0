import type { ReactNode } from "react";
import type { PortfolioSurface } from "@/lib/accelerator/portfolio/schema";
import type { BfnPortfolioWidgetRenderEntry } from "@/lib/accelerator/portfolio/render-model";
import type { PortalControllerContext } from "@/lib/controller/types";
import { renderPortfolioWidgetSurface } from "./widgets";

export function WidgetSurfaceRenderer({
  widget,
  surface,
  controllerContext,
  isPreviewSurface = false,
  actions,
}: {
  widget: BfnPortfolioWidgetRenderEntry;
  surface: PortfolioSurface;
  controllerContext?: PortalControllerContext | null;
  isPreviewSurface?: boolean;
  actions?: ReactNode;
}) {
  return renderPortfolioWidgetSurface({
    widget,
    surface,
    controllerContext,
    isPreviewSurface,
    actions,
  });
}
