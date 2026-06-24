import type { AcceleratorWidgetSet } from "@/lib/accelerator/productization";
import { resolveAcceleratorWidgetSetInput } from "@/lib/accelerator/productization";
import {
  getPortfolioWidgetModuleDefinition,
  type PortfolioComposerWidgetId,
  type PortfolioWidgetModuleDefinition,
} from "./module-registry";
import { isAcceleratorPortfolioWidgetId } from "@/lib/accelerator/workspace-widget-schema";

type PortfolioWidgetSetInput = string | AcceleratorWidgetSet | null | undefined;

function listWidgetDefinitions(widgetSet: PortfolioWidgetSetInput) {
  const resolvedWidgetSet = resolveAcceleratorWidgetSetInput(widgetSet);
  if (!resolvedWidgetSet) {
    return [] as PortfolioWidgetModuleDefinition[];
  }

  return resolvedWidgetSet.widgets
    .filter((widget) => isAcceleratorPortfolioWidgetId(widget.widgetId))
    .sort((left, right) => left.order - right.order || left.widgetId.localeCompare(right.widgetId))
    .map((widget) => getPortfolioWidgetModuleDefinition(widget.widgetId));
}

function listComposerDefinitions(widgetSet: PortfolioWidgetSetInput) {
  return listWidgetDefinitions(widgetSet).filter((definition) => definition.composer.enabled) as Array<
    PortfolioWidgetModuleDefinition & {
      id: PortfolioComposerWidgetId;
      composer: {
        enabled: true;
        defaultColumn?: "left" | "right";
      };
    }
  >;
}

export function listRuntimePortfolioComposerWidgetIds(
  widgetSet: PortfolioWidgetSetInput,
) {
  return listComposerDefinitions(widgetSet).map((definition) => definition.id);
}

export function readRuntimePortfolioComposerLayout(
  widgetSet: PortfolioWidgetSetInput,
) {
  const definitions = listComposerDefinitions(widgetSet);

  return {
    left: definitions
      .filter((definition) => definition.composer.startsPlaced !== false)
      .filter((definition) => definition.composer.defaultColumn !== "right")
      .map((definition) => definition.id),
    right: definitions
      .filter((definition) => definition.composer.startsPlaced !== false)
      .filter((definition) => definition.composer.defaultColumn === "right")
      .map((definition) => definition.id),
  } as const;
}

export function listRuntimePortfolioMobileWidgetIds(
  widgetSet: PortfolioWidgetSetInput,
  placedWidgetIds?: readonly PortfolioComposerWidgetId[],
) {
  const placed = placedWidgetIds ? new Set(placedWidgetIds) : null;

  return listComposerDefinitions(widgetSet)
    .filter((definition) => definition.mobile.priority !== null)
    .filter((definition) => !placed || placed.has(definition.id))
    .sort((left, right) => {
      const leftPriority = left.mobile.priority ?? Number.MAX_SAFE_INTEGER;
      const rightPriority = right.mobile.priority ?? Number.MAX_SAFE_INTEGER;
      return leftPriority - rightPriority || left.name.localeCompare(right.name);
    })
    .map((definition) => definition.id);
}
