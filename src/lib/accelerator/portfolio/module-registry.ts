import {
  resolveAcceleratorWidgetSetInput,
  type AcceleratorWidgetSet,
  type AcceleratorWidgetSetKey,
} from "@/lib/accelerator/productization";
import { isAcceleratorPortfolioWidgetId } from "@/lib/accelerator/workspace-widget-schema";
import type { PortfolioWidgetId } from "./schema";
import {
  DEFAULT_WIDGET_SET_KEY,
  PORTFOLIO_WIDGET_MODULES,
  type PortfolioComposerWidgetId,
  type PortfolioMasonryShellColumn,
  type PortfolioMasonryShellFullWidthWidget,
  type PortfolioMasonryShellLayout,
  type PortfolioWidgetModuleDefinition,
} from "./module-registry-definitions";
export { PORTFOLIO_WIDGET_CATEGORY_LABELS } from "./module-registry-definitions";
export type {
  PortfolioComposerWidgetId,
  PortfolioMasonryShellColumn,
  PortfolioMasonryShellFullWidthWidget,
  PortfolioMasonryShellLayout,
  PortfolioWidgetModuleCategory,
  PortfolioWidgetModuleDefinition,
  PortfolioWidgetShellDesktopBand,
} from "./module-registry-definitions";

type PortfolioWidgetSetInput = AcceleratorWidgetSetKey | AcceleratorWidgetSet;
type PortfolioWidgetModuleId = keyof typeof PORTFOLIO_WIDGET_MODULES & PortfolioWidgetId;

function listPortfolioWidgetIdsForSet(
  widgetSet: PortfolioWidgetSetInput = DEFAULT_WIDGET_SET_KEY,
) {
  const resolvedWidgetSet = resolveAcceleratorWidgetSetInput(widgetSet);
  const widgetSetKey = typeof widgetSet === "string" ? widgetSet : widgetSet.key;
  const fallbackWidgetSet = resolveAcceleratorWidgetSetInput(DEFAULT_WIDGET_SET_KEY);
  const effectiveWidgetSet = resolvedWidgetSet ?? fallbackWidgetSet;

  if (!effectiveWidgetSet) {
    return Object.keys(PORTFOLIO_WIDGET_MODULES) as PortfolioWidgetId[];
  }

  if (!resolvedWidgetSet && widgetSetKey !== DEFAULT_WIDGET_SET_KEY) {
    return listPortfolioWidgetIdsForSet(DEFAULT_WIDGET_SET_KEY);
  }

  return effectiveWidgetSet.widgets
    .filter((widget) => isAcceleratorPortfolioWidgetId(widget.widgetId))
    .sort((left, right) => left.order - right.order || left.widgetId.localeCompare(right.widgetId))
    .map((widget) => widget.widgetId as PortfolioWidgetId);
}

export function getPortfolioWidgetModuleDefinition(widgetId: PortfolioWidgetId) {
  return PORTFOLIO_WIDGET_MODULES[widgetId as PortfolioWidgetModuleId];
}

export function listPortfolioWidgetModuleDefinitions(
  widgetSet: PortfolioWidgetSetInput = DEFAULT_WIDGET_SET_KEY,
) {
  return listPortfolioWidgetIdsForSet(widgetSet).map((widgetId) => getPortfolioWidgetModuleDefinition(widgetId));
}

export function listPortfolioComposerWidgetDefinitions(
  widgetSet: PortfolioWidgetSetInput = DEFAULT_WIDGET_SET_KEY,
) {
  return listPortfolioWidgetModuleDefinitions(widgetSet).filter((definition) => definition.composer.enabled) as Array<
    PortfolioWidgetModuleDefinition & {
      id: PortfolioComposerWidgetId;
      composer: {
        enabled: true;
        defaultColumn?: "left" | "right";
      };
    }
  >;
}

export function listPortfolioComposerWidgetIds(
  widgetSet: PortfolioWidgetSetInput = DEFAULT_WIDGET_SET_KEY,
) {
  return listPortfolioComposerWidgetDefinitions(widgetSet).map((definition) => definition.id);
}

export function isPortfolioComposerWidgetId(value: string | null | undefined): value is PortfolioComposerWidgetId {
  return Boolean(value)
    && listPortfolioComposerWidgetIds().includes(value as PortfolioComposerWidgetId);
}

export function readDefaultPortfolioComposerLayout(
  widgetSet: PortfolioWidgetSetInput = DEFAULT_WIDGET_SET_KEY,
) {
  const definitions = listPortfolioComposerWidgetDefinitions(widgetSet);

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

export function listPortfolioMobileWidgetIds(
  widgetSet: PortfolioWidgetSetInput = DEFAULT_WIDGET_SET_KEY,
  placedWidgetIds?: readonly PortfolioComposerWidgetId[],
) {
  const placed = placedWidgetIds ? new Set(placedWidgetIds) : null;

  return listPortfolioComposerWidgetDefinitions(widgetSet)
    .filter((definition) => definition.mobile.priority !== null)
    .filter((definition) => !placed || placed.has(definition.id))
    .sort((left, right) => {
      const leftPriority = left.mobile.priority ?? Number.MAX_SAFE_INTEGER;
      const rightPriority = right.mobile.priority ?? Number.MAX_SAFE_INTEGER;
      return leftPriority - rightPriority || left.name.localeCompare(right.name);
    })
    .map((definition) => definition.id);
}

export function isPortfolioHalfSpanMobileWidget(widgetId: PortfolioComposerWidgetId) {
  return getPortfolioWidgetModuleDefinition(widgetId).mobile.columnSpan === 1;
}

export function resolvePortfolioMasonryShellLayout(args: {
  leftColumnWidgetIds: readonly PortfolioComposerWidgetId[];
  rightColumnWidgetIds: readonly PortfolioComposerWidgetId[];
}) : PortfolioMasonryShellLayout {
  const fullWidth: PortfolioMasonryShellFullWidthWidget[] = [];

  const filterColumn = (
    widgetIds: readonly PortfolioComposerWidgetId[],
    ownerColumn: PortfolioMasonryShellColumn,
  ) => widgetIds.filter((widgetId) => {
    const widgetModule = getPortfolioWidgetModuleDefinition(widgetId);
    if (widgetModule.shell.desktopBand === "masonry_full_width") {
      fullWidth.push({
        ownerColumn,
        widgetId,
      });
      return false;
    }

    return widgetModule.shell.desktopBand === "masonry_column";
  });

  return {
    kind: "masonry",
    columns: {
      left: filterColumn(args.leftColumnWidgetIds, "left"),
      right: filterColumn(args.rightColumnWidgetIds, "right"),
    },
    fullWidth,
  };
}
