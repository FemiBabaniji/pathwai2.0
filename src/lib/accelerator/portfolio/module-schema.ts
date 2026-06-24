import type { PortfolioWidgetId } from "./schema";
import { getAcceleratorPortfolioModuleContract } from "./module-contract";
import {
  ACCELERATOR_PORTFOLIO_MODULE_LIBRARY_KEY,
  DEFAULT_ACCELERATOR_PORTAL_WIDGET_SET_KEY,
  type AcceleratorPortfolioModuleLibraryKey,
} from "./module-library";
import {
  getPortfolioWidgetSystemRegistration,
  listPortfolioWidgetSystemRegistrations,
  type PortfolioWidgetSystemRegistration,
} from "./widget-system";
import {
  getAcceleratorPortfolioModuleBehavior,
  type AcceleratorPortfolioWidgetOpenBehavior,
  type AcceleratorPortfolioWorkspaceRouteKey,
} from "./module-behavior";
import {
  resolveAcceleratorWidgetSetInput,
  type AcceleratorWidgetSet,
  type AcceleratorWidgetSetKey,
} from "@/lib/accelerator/productization";

export type AcceleratorPortfolioModuleSchema = PortfolioWidgetSystemRegistration & {
  behavior: {
    openBehavior: AcceleratorPortfolioWidgetOpenBehavior;
    openInteraction: string | null;
    supportsExpandedSurface: boolean;
    workspaceRoute: AcceleratorPortfolioWorkspaceRouteKey | null;
  };
  contract: ReturnType<typeof getAcceleratorPortfolioModuleContract>;
  library: {
    moduleLibraryKey: AcceleratorPortfolioModuleLibraryKey;
    widgetSetKey: AcceleratorWidgetSetKey;
  };
};

type PortfolioWidgetSetInput = AcceleratorWidgetSetKey | AcceleratorWidgetSet;

function buildAcceleratorPortfolioModuleSchema(
  widgetId: PortfolioWidgetId,
  widgetSet: PortfolioWidgetSetInput,
): AcceleratorPortfolioModuleSchema {
  const resolvedWidgetSet = resolveAcceleratorWidgetSetInput(widgetSet)
    ?? resolveAcceleratorWidgetSetInput(DEFAULT_ACCELERATOR_PORTAL_WIDGET_SET_KEY);
  const widgetSetKey = resolvedWidgetSet?.key ?? DEFAULT_ACCELERATOR_PORTAL_WIDGET_SET_KEY;

  return {
    ...getPortfolioWidgetSystemRegistration(widgetId),
    behavior: getAcceleratorPortfolioModuleBehavior(widgetId),
    contract: getAcceleratorPortfolioModuleContract(widgetId, resolvedWidgetSet ?? widgetSetKey),
    library: {
      moduleLibraryKey: ACCELERATOR_PORTFOLIO_MODULE_LIBRARY_KEY,
      widgetSetKey,
    },
  };
}

export function getAcceleratorPortfolioModuleSchema(
  widgetId: PortfolioWidgetId,
  widgetSet: PortfolioWidgetSetInput = DEFAULT_ACCELERATOR_PORTAL_WIDGET_SET_KEY,
) {
  return buildAcceleratorPortfolioModuleSchema(widgetId, widgetSet);
}

export function listAcceleratorPortfolioModuleSchemas(
  widgetSet: PortfolioWidgetSetInput = DEFAULT_ACCELERATOR_PORTAL_WIDGET_SET_KEY,
) {
  const resolvedWidgetSet = resolveAcceleratorWidgetSetInput(widgetSet)
    ?? resolveAcceleratorWidgetSetInput(DEFAULT_ACCELERATOR_PORTAL_WIDGET_SET_KEY);
  const widgetSetInput = resolvedWidgetSet ?? widgetSet;

  return listPortfolioWidgetSystemRegistrations(widgetSetInput).map((registration) => (
    buildAcceleratorPortfolioModuleSchema(registration.id, widgetSetInput)
  ));
}

export function supportsAcceleratorPortfolioExpandedSurface(widgetId: PortfolioWidgetId) {
  return getAcceleratorPortfolioModuleSchema(widgetId).behavior.supportsExpandedSurface;
}

export function resolveAcceleratorPortfolioWorkspaceRoute(
  widgetId: PortfolioWidgetId,
) {
  return getAcceleratorPortfolioModuleSchema(widgetId).behavior.workspaceRoute;
}
