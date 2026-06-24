import type {
  PortfolioWidgetId,
  PortfolioRenderModel,
  PortfolioSurface,
} from "@/lib/accelerator/portfolio/schema";
import type { BfnPortfolioWidgetRenderEntry } from "@/lib/accelerator/portfolio/render-model";
import {
  getAcceleratorWidgetProjectionContract,
  listAcceleratorWidgetProjectionContracts,
} from "@/lib/accelerator/portfolio/widget-projection-contracts";
import type {
  AcceleratorDataPack,
  AcceleratorPresentation,
} from "@/lib/accelerator/packet/types";
import { contactWidget } from "./contact";
import { documentsWidget } from "./documents";
import { founderIdentityWidget } from "./founder-identity";
import { founderSnapshotWidget } from "./founder-snapshot";
import { introVideoWidget } from "./intro-video";
import { latestActivityWidget } from "./latest-activity";
import { metricStripWidget } from "./metric-strip";
import { openToWidget } from "./open-to";
import { programGoalsWidget } from "./program-goals";
import type {
  WidgetRendererComponent,
  WidgetComponentRegistry,
  WidgetRegistrySurface,
  WidgetRendererProps,
  WidgetWorkspaceRendererComponent,
} from "./types";
import { ventureSummaryWidget } from "./venture-summary";
import { ventureWebsiteWidget } from "./venture-website";

export type {
  WidgetComponentRegistry,
  WidgetRegistryEntry,
  WidgetRegistrySurface,
  WidgetRendererProps,
  WidgetWorkspaceRendererProps,
} from "./types";

// UI-only widget registry. Keep visual surfaces and workspace pages here so
// design passes can stay inside `src/components` without touching data wiring.
export const ACCELERATOR_PORTFOLIO_WIDGET_UI_REGISTRY: WidgetComponentRegistry = {
  founder_identity: founderIdentityWidget,
  metric_strip: metricStripWidget,
  founder_snapshot: founderSnapshotWidget,
  venture_summary: ventureSummaryWidget,
  program_goals: programGoalsWidget,
  open_to: openToWidget,
  latest_activity: latestActivityWidget,
  contact: contactWidget,
  venture_website: ventureWebsiteWidget,
  documents: documentsWidget,
  intro_video: introVideoWidget,
};

// Compatibility alias while downstream imports are migrated off BFN naming.
export const BFN_PORTFOLIO_WIDGET_UI_REGISTRY = ACCELERATOR_PORTFOLIO_WIDGET_UI_REGISTRY;

export function getPortfolioWidgetUiRegistration(
  widgetId: BfnPortfolioWidgetRenderEntry["id"],
) {
  return ACCELERATOR_PORTFOLIO_WIDGET_UI_REGISTRY[widgetId];
}

export function getPortfolioWidgetSurfaceComponent(
  widgetId: BfnPortfolioWidgetRenderEntry["id"],
  surface: WidgetRegistrySurface,
) {
  return getPortfolioWidgetUiRegistration(widgetId).surfaces[surface];
}

export function getPortfolioWidgetWorkspaceComponent(
  widgetId: BfnPortfolioWidgetRenderEntry["id"],
) {
  return getPortfolioWidgetUiRegistration(widgetId).workspace ?? null;
}

export function hasPortfolioWidgetWorkspace(
  widgetId: BfnPortfolioWidgetRenderEntry["id"],
) {
  return getPortfolioWidgetWorkspaceComponent(widgetId) !== null;
}

export function getPortfolioWidgetDataProjection(
  widgetId: BfnPortfolioWidgetRenderEntry["id"],
) {
  return getAcceleratorWidgetProjectionContract(widgetId as PortfolioWidgetId);
}

export function listPortfolioWidgetUiProjectionBindings() {
  return Object.values(ACCELERATOR_PORTFOLIO_WIDGET_UI_REGISTRY).map((entry) => ({
    widgetId: entry.id,
    hasWorkspace: Boolean(entry.workspace),
    surfaces: Object.keys(entry.surfaces),
    projection: getPortfolioWidgetDataProjection(entry.id),
  }));
}

export function auditPortfolioWidgetUiProjectionBindings() {
  const uiIds = new Set(Object.keys(ACCELERATOR_PORTFOLIO_WIDGET_UI_REGISTRY));
  const projectionIds = new Set(listAcceleratorWidgetProjectionContracts().map((contract) => contract.widgetId));
  const missingProjectionForUi = [...uiIds].filter((widgetId) => !projectionIds.has(widgetId as PortfolioWidgetId));
  const missingUiForProjection = [...projectionIds].filter((widgetId) => !uiIds.has(widgetId));

  return {
    valid: missingProjectionForUi.length === 0 && missingUiForProjection.length === 0,
    uiCount: uiIds.size,
    projectionCount: projectionIds.size,
    missingProjectionForUi,
    missingUiForProjection,
  };
}

export function renderPortfolioWidgetSurface({
  widget,
  surface,
  actions,
  controllerContext,
  isPreviewSurface = false,
}: WidgetRendererProps & {
  surface: PortfolioSurface;
}) {
  const SurfaceComponent = getPortfolioWidgetSurfaceComponent(
    widget.id,
    surface,
  ) as WidgetRendererComponent;

  return (
    <SurfaceComponent
      widget={widget}
      actions={actions}
      controllerContext={controllerContext}
      isPreviewSurface={isPreviewSurface}
    />
  );
}

export function renderPortfolioWidgetWorkspace(args: {
  widget: BfnPortfolioWidgetRenderEntry;
  model: PortfolioRenderModel<BfnPortfolioWidgetRenderEntry>;
  dataPack: AcceleratorDataPack;
  presentation: AcceleratorPresentation;
  controllerContext?: WidgetRendererProps["controllerContext"];
  onBack?: (() => void) | null;
}) {
  const WorkspaceComponent = getPortfolioWidgetWorkspaceComponent(
    args.widget.id,
  ) as WidgetWorkspaceRendererComponent | null;

  if (!WorkspaceComponent) {
    return null;
  }

  return (
    <WorkspaceComponent
      widget={args.widget}
      model={args.model}
      dataPack={args.dataPack}
      presentation={args.presentation}
      controllerContext={args.controllerContext}
      onBack={args.onBack}
    />
  );
}
