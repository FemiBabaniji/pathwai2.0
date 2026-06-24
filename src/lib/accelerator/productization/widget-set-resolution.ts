import type {
  AcceleratorTenantWidgetCompositionRecord,
  AcceleratorTenantWidgetOverrideRecord,
  AcceleratorWidgetSet,
  AcceleratorWidgetSetEntry,
  AcceleratorWidgetSetKey,
} from "./schema";

function mergeWidgetOverride(
  base: AcceleratorTenantWidgetOverrideRecord | null,
  override: AcceleratorTenantWidgetOverrideRecord | null,
) {
  if (!base) {
    return override;
  }

  if (!override) {
    return base;
  }

  return {
    widgetId: override.widgetId,
    enabled: override.enabled ?? base.enabled ?? null,
    slot: override.slot ?? base.slot ?? null,
    order: override.order ?? base.order ?? null,
    isRequired: override.isRequired ?? base.isRequired ?? null,
    defaultVisibility: override.defaultVisibility ?? base.defaultVisibility ?? null,
    columnSpan: override.columnSpan ?? base.columnSpan ?? null,
  } satisfies AcceleratorTenantWidgetOverrideRecord;
}

function buildOverrideMap(
  widgets: readonly AcceleratorTenantWidgetOverrideRecord[],
) {
  return widgets.reduce<Map<string, AcceleratorTenantWidgetOverrideRecord>>((map, entry) => {
    map.set(entry.widgetId, mergeWidgetOverride(map.get(entry.widgetId) ?? null, entry)!);
    return map;
  }, new Map());
}

function applyWidgetOverride(
  entry: AcceleratorWidgetSetEntry,
  override: AcceleratorTenantWidgetOverrideRecord | null,
): AcceleratorWidgetSetEntry | null {
  if (override?.enabled === false) {
    return null;
  }

  return {
    widgetId: entry.widgetId,
    slot: override?.slot ?? entry.slot,
    order: override?.order ?? entry.order,
    isRequired: override?.isRequired ?? entry.isRequired,
    defaultVisibility: override?.defaultVisibility ?? entry.defaultVisibility,
    columnSpan: override?.columnSpan ?? entry.columnSpan,
  } satisfies AcceleratorWidgetSetEntry;
}

function sortWidgets(widgets: readonly AcceleratorWidgetSetEntry[]) {
  return [...widgets].sort((left, right) => (
    left.order - right.order || left.widgetId.localeCompare(right.widgetId)
  ));
}

export function composeAcceleratorWidgetSet(args: {
  baseWidgetSet: AcceleratorWidgetSet;
  key?: AcceleratorWidgetSetKey;
  name?: string;
  layoutId?: string;
  widgetComposition?: AcceleratorTenantWidgetCompositionRecord | null;
}) {
  const overrides = buildOverrideMap(args.widgetComposition?.widgets ?? []);
  const widgets = sortWidgets(
    args.baseWidgetSet.widgets
      .map((entry) => applyWidgetOverride(entry, overrides.get(entry.widgetId) ?? null))
      .filter((entry): entry is AcceleratorWidgetSetEntry => Boolean(entry)),
  );

  return {
    key: args.key ?? args.baseWidgetSet.key,
    name: args.name ?? args.baseWidgetSet.name,
    layoutId: args.layoutId ?? args.baseWidgetSet.layoutId,
    widgets,
  } satisfies AcceleratorWidgetSet;
}
